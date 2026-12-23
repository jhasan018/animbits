"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export type CanvasItem = {
  src: string;
  alt: string;
  /** Title shown on hover and read by screen readers. */
  title?: string;
  href?: string;
};

type DragCanvasProps = {
  items: CanvasItem[];
  className?: string;
  style?: CSSProperties;
  /** Tile width in px. */
  tileWidth?: number;
  /** Tile aspect ratio, e.g. "4 / 5". */
  aspect?: string;
  /** Space between tiles, in px. */
  gap?: number;
  /** Shift every other column down by half a tile, for a looser, staggered grid. */
  stagger?: boolean;
  /** Shrink the grid a little while dragging. */
  zoomOnDrag?: boolean;
  /** Move the grid with the mouse wheel or trackpad while the cursor is over it. */
  wheel?: boolean;
  /** Called when a tile is clicked (not dragged). Return false to keep the link's default behavior. */
  onSelect?: (item: CanvasItem, index: number) => void | boolean;
  /** Accessible name. */
  label?: string;
};

/**
 * An endless grid of pictures you drag in any direction, with momentum. It wraps around,
 * so it never runs out. Click a tile (without dragging) to open it; tabbing to a tile glides it into view.
 */
export default function DragCanvas({
  items,
  className = "",
  style,
  tileWidth = 260,
  aspect = "4 / 5",
  gap = 28,
  stagger = true,
  zoomOnDrag = true,
  wheel = false,
  onSelect,
  label = "Project grid",
}: DragCanvasProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const key = items.map((i) => i.src).join("|");

  useEffect(() => {
    const root = rootRef.current;
    const plane = planeRef.current;
    if (!root || !plane || !items.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [aw, ah] = aspect.split("/").map((v) => parseFloat(v));
    const tileH = tileWidth * ((ah || 5) / (aw || 4));
    const cw = tileWidth + gap, ch = tileH + gap;

    let cols = 0, rows = 0, worldW = 0, worldH = 0;
    let tiles: { el: HTMLAnchorElement; c: number; r: number }[] = [];

    // Enough cells to cover the screen plus a margin, so wrapping never shows a gap.
    const build = () => {
      const W = root.clientWidth, H = root.clientHeight;
      cols = Math.max(2, Math.ceil(W / cw) + 2);
      rows = Math.max(2, Math.ceil(H / ch) + 2);
      if (stagger && cols % 2) cols++;
      worldW = cols * cw;
      worldH = rows * ch;
      plane.replaceChildren();
      tiles = [];
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          // Spread the items so neighbours differ.
          const idx = (c * 7 + r * 3 + ((c * r) % 5)) % items.length;
          const it = items[idx];
          const a = document.createElement("a");
          a.className = "ab-dc-tile";
          a.href = it.href ?? "#";
          a.dataset.idx = String(idx);
          a.setAttribute("aria-label", it.title ? `${it.title}` : it.alt);
          a.draggable = false;
          a.style.width = `${tileWidth}px`;
          a.style.height = `${tileH}px`;
          const img = document.createElement("img");
          img.src = it.src;
          img.alt = "";
          img.draggable = false;
          img.decoding = "async";
          a.appendChild(img);
          if (it.title) {
            const t = document.createElement("span");
            t.textContent = it.title;
            a.appendChild(t);
          }
          // Only the first copy of each item is reachable by Tab, so keyboards don't loop forever.
          if (tiles.some((x) => x.el.dataset.idx === String(idx))) a.tabIndex = -1;
          plane.appendChild(a);
          tiles.push({ el: a, c, r });
        }
      }
    };

    let ox = 0, oy = 0, vx = 0, vy = 0, scale = 1, targetScale = 1;
    let raf = 0, running = false;
    const mod = (n: number, m: number) => ((n % m) + m) % m;
    const paint = () => {
      const W = root.clientWidth, H = root.clientHeight;
      for (const t of tiles) {
        const sy = stagger && t.c % 2 ? ch / 2 : 0;
        const x = mod(t.c * cw + ox, worldW) - cw;
        const y = mod(t.r * ch + oy + sy, worldH) - ch;
        t.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
      plane.style.transform = `scale(${scale.toFixed(4)})`;
      plane.style.transformOrigin = `${W / 2}px ${H / 2}px`;
    };

    let dragging = false;
    const loop = () => {
      if (!dragging) {
        ox += vx;
        oy += vy;
        vx *= 0.93;
        vy *= 0.93;
      }
      scale += (targetScale - scale) * 0.15;
      paint();
      if (dragging || Math.abs(vx) + Math.abs(vy) > 0.05 || Math.abs(targetScale - scale) > 0.001) raf = requestAnimationFrame(loop);
      else running = false;
    };
    const kick = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    let px = 0, py = 0, moved = 0, pid = -1, lt = 0;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      pid = e.pointerId;
      px = e.clientX;
      py = e.clientY;
      moved = 0;
      vx = vy = 0;
      lt = performance.now();
      kick();
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return;
      const dx = e.clientX - px, dy = e.clientY - py;
      px = e.clientX;
      py = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      // Capture only once it's clearly a drag, so a plain click still reaches the tile's link.
      if (moved > 8 && !root.hasPointerCapture(pid)) {
        root.setPointerCapture(pid);
        root.dataset.dragging = "";
      }
      ox += dx / scale;
      oy += dy / scale;
      const now = performance.now();
      const k = 16 / Math.max(8, now - lt);
      vx = vx * 0.5 + dx * k * 0.5;
      vy = vy * 0.5 + dy * k * 0.5;
      lt = now;
      if (zoomOnDrag && !reduced && moved > 8) targetScale = 0.92;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false;
      if (root.hasPointerCapture(pid)) root.releasePointerCapture(pid);
      delete root.dataset.dragging;
      targetScale = 1;
      if (reduced || performance.now() - lt > 90) vx = vy = 0;
      kick();
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>(".ab-dc-tile");
      if (!a) return;
      if (moved > 8) {
        e.preventDefault();
        return;
      }
      const idx = Number(a.dataset.idx);
      const keep = selectRef.current?.(items[idx], idx);
      if (selectRef.current && keep !== false) e.preventDefault();
      else if (!items[idx].href) e.preventDefault();
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      ox -= e.deltaX;
      oy -= e.deltaY;
      kick();
    };
    // Keyboard: glide the focused tile to the middle.
    const onFocus = (e: FocusEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>(".ab-dc-tile");
      if (!a) return;
      root.scrollLeft = root.scrollTop = 0;
      const r = a.getBoundingClientRect(), R = root.getBoundingClientRect();
      const dx = R.left + R.width / 2 - (r.left + r.width / 2);
      const dy = R.top + R.height / 2 - (r.top + r.height / 2);
      if (reduced) {
        ox += dx;
        oy += dy;
        paint();
      } else {
        vx = dx * 0.07;
        vy = dy * 0.07;
        kick();
      }
    };

    build();
    ox = -cw / 2;
    oy = -ch / 2;
    paint();
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("click", onClick);
    root.addEventListener("focusin", onFocus);
    if (wheel) root.addEventListener("wheel", onWheel, { passive: false });
    let lastW = root.clientWidth, lastH = root.clientHeight;
    const ro = new ResizeObserver(() => {
      if (Math.abs(root.clientWidth - lastW) < 40 && Math.abs(root.clientHeight - lastH) < 40) return paint();
      lastW = root.clientWidth;
      lastH = root.clientHeight;
      build();
      paint();
    });
    ro.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("click", onClick);
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("wheel", onWheel);
      plane.replaceChildren();
    };
  }, [key, tileWidth, aspect, gap, stagger, zoomOnDrag, wheel]);

  return (
    <div
      ref={rootRef}
      className={className}
      data-ab-dc=""
      role="region"
      aria-label={label}
      style={{ position: "relative", overflow: "hidden", touchAction: "none", cursor: "grab", userSelect: "none", height: 600, ...style }}
    >
      <style href="animbits-drag-canvas" precedence="animbits">
        {`[data-ab-dc][data-dragging]{cursor:grabbing}
[data-ab-dc] .ab-dc-plane{position:absolute;inset:0;will-change:transform}
[data-ab-dc] .ab-dc-tile{position:absolute;left:0;top:0;display:block;overflow:hidden;border-radius:8px;background:#1a1a1a;color:#fff;text-decoration:none;will-change:transform;-webkit-user-drag:none}
[data-ab-dc] .ab-dc-tile img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s cubic-bezier(.22,1,.36,1),filter .4s;pointer-events:none}
[data-ab-dc] .ab-dc-tile span{position:absolute;left:10px;bottom:10px;font-size:13px;font-weight:700;padding:5px 9px;border-radius:99px;background:rgba(0,0,0,.6);opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s}
[data-ab-dc]:not([data-dragging]) .ab-dc-tile:hover img,[data-ab-dc] .ab-dc-tile:focus-visible img{transform:scale(1.06)}
[data-ab-dc]:not([data-dragging]) .ab-dc-tile:hover span,[data-ab-dc] .ab-dc-tile:focus-visible span{opacity:1;transform:none}
[data-ab-dc] .ab-dc-tile:focus-visible{outline:3px solid #f2b705;outline-offset:3px}
@media (prefers-reduced-motion:reduce){[data-ab-dc] .ab-dc-tile img,[data-ab-dc] .ab-dc-tile span{transition:none}}`}
      </style>
      <div ref={planeRef} className="ab-dc-plane" />
    </div>
  );
}
