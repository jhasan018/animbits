"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";

type PropertyCardProps = {
  /** Photos. Moving the pointer across the image flips through them; on phones, swipe. */
  images: { src: string; alt: string }[];
  title: ReactNode;
  price: string;
  /** e.g. "/month" for rentals. */
  priceNote?: string;
  address?: ReactNode;
  /** Beds, baths and size, shown with icons. */
  beds?: number;
  baths?: number;
  area?: string;
  /** Small labels on the photo, e.g. ["New", "Ready to move"]. */
  badges?: string[];
  href?: string;
  /** Saved state (controlled) and its change handler; leave out to manage it inside. */
  saved?: boolean;
  onSave?: (saved: boolean) => void;
  accent?: string;
  labels?: { save?: string; saved?: string; beds?: string; baths?: string; photo?: (i: number, n: number) => string };
  className?: string;
  style?: CSSProperties;
};

const Icon = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/**
 * A listing card: move across the photo to flip through it (swipe on phones), save it with a heart that pops,
 * and see the price, address, beds, baths and size. The card lifts on hover.
 */
export default function PropertyCard({
  images,
  title,
  price,
  priceNote,
  address,
  beds,
  baths,
  area,
  badges = [],
  href,
  saved,
  onSave,
  accent = "#ef4444",
  labels = {},
  className = "",
  style,
}: PropertyCardProps) {
  const L = { save: "Save", saved: "Saved", beds: "beds", baths: "baths", photo: (i: number, n: number) => `Photo ${i} of ${n}`, ...labels };
  const [i, setI] = useState(0);
  const [own, setOwn] = useState(false);
  const [pop, setPop] = useState(0);
  const on = saved ?? own;
  const scroller = useRef<HTMLDivElement>(null);
  const n = images.length;

  const toggle = () => {
    const v = !on;
    if (saved == null) setOwn(v);
    onSave?.(v);
    if (v) setPop((k) => k + 1);
  };

  return (
    <article className={className} data-ab-pc="" style={{ ["--ab-pc-accent" as string]: accent, ...style }}>
      <style href="animbits-property-card" precedence="animbits">
        {`[data-ab-pc]{position:relative;border-radius:18px;overflow:hidden;background:rgba(127,127,127,.06);border:1px solid rgba(127,127,127,.18);transition:transform .45s cubic-bezier(.22,1,.36,1),box-shadow .45s cubic-bezier(.22,1,.36,1)}
[data-ab-pc]:hover{transform:translateY(-6px);box-shadow:0 22px 50px rgba(0,0,0,.28)}
[data-ab-pc] .ab-pc-media{position:relative;aspect-ratio:4/3;overflow:hidden}
[data-ab-pc] .ab-pc-track{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
[data-ab-pc] .ab-pc-track::-webkit-scrollbar{display:none}
[data-ab-pc] .ab-pc-track img{flex:none;width:100%;height:100%;object-fit:cover;scroll-snap-align:start;transition:transform .8s cubic-bezier(.22,1,.36,1)}
[data-ab-pc]:hover .ab-pc-track img{transform:scale(1.04)}
[data-ab-pc] .ab-pc-zones{position:absolute;inset:0;display:flex}
[data-ab-pc] .ab-pc-zones span{flex:1}
@media (hover:none){[data-ab-pc] .ab-pc-zones{display:none}}
[data-ab-pc] .ab-pc-dots{position:absolute;left:0;right:0;bottom:10px;display:flex;justify-content:center;gap:5px;pointer-events:none}
[data-ab-pc] .ab-pc-dots i{width:6px;height:6px;border-radius:6px;background:rgba(255,255,255,.55);transition:width .3s,background .3s}
[data-ab-pc] .ab-pc-dots i[data-on]{width:18px;background:#fff}
[data-ab-pc] .ab-pc-badges{position:absolute;left:12px;top:12px;display:flex;gap:6px;pointer-events:none}
[data-ab-pc] .ab-pc-badges span{font-size:12px;font-weight:700;padding:5px 10px;border-radius:99px;background:rgba(255,255,255,.92);color:#111}
[data-ab-pc] .ab-pc-save{all:unset;position:absolute;right:12px;top:12px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.38);backdrop-filter:blur(8px);color:#fff;cursor:pointer;z-index:2;transition:transform .2s}
[data-ab-pc] .ab-pc-save:active{transform:scale(.88)}
[data-ab-pc] .ab-pc-save:focus-visible{outline:2px solid #fff;outline-offset:2px}
[data-ab-pc] .ab-pc-save svg{width:20px;height:20px;transition:fill .2s,stroke .2s}
[data-ab-pc] .ab-pc-save[aria-pressed=true] svg{fill:var(--ab-pc-accent);stroke:var(--ab-pc-accent)}
[data-ab-pc] .ab-pc-save[data-pop] svg{animation:ab-pc-pop .5s cubic-bezier(.34,1.56,.64,1)}
[data-ab-pc] .ab-pc-save[data-pop]::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid var(--ab-pc-accent);animation:ab-pc-ring .6s ease-out forwards}
@keyframes ab-pc-pop{30%{transform:scale(1.35)}}
@keyframes ab-pc-ring{from{transform:scale(.6);opacity:1}to{transform:scale(1.6);opacity:0}}
[data-ab-pc] .ab-pc-body{padding:16px 18px 18px;display:grid;gap:6px}
[data-ab-pc] .ab-pc-price{font-size:22px;font-weight:800;letter-spacing:-.01em}
[data-ab-pc] .ab-pc-price small{font-size:13px;font-weight:500;opacity:.7;margin-left:3px}
[data-ab-pc] .ab-pc-title{font-size:16px;font-weight:600;margin:0}
[data-ab-pc] .ab-pc-title a{color:inherit;text-decoration:none}
[data-ab-pc] .ab-pc-title a::after{content:"";position:absolute;inset:0;z-index:1}
[data-ab-pc] .ab-pc-title a:focus-visible{outline:none}
[data-ab-pc]:has(.ab-pc-title a:focus-visible){outline:2px solid currentColor;outline-offset:3px}
[data-ab-pc] .ab-pc-addr{font-size:14px;opacity:.7}
[data-ab-pc] .ab-pc-specs{display:flex;flex-wrap:wrap;gap:14px;margin-top:6px;padding-top:12px;border-top:1px solid rgba(127,127,127,.2);font-size:14px}
[data-ab-pc] .ab-pc-specs span{display:inline-flex;gap:6px;align-items:center;opacity:.85}
@media (prefers-reduced-motion:reduce){[data-ab-pc],[data-ab-pc] .ab-pc-track img{transition:none}[data-ab-pc]:hover{transform:none}[data-ab-pc] .ab-pc-save[data-pop] svg,[data-ab-pc] .ab-pc-save[data-pop]::after{animation:none}}`}
      </style>
      <div className="ab-pc-media">
        <div
          ref={scroller}
          className="ab-pc-track"
          onScroll={(e) => {
            const el = e.currentTarget;
            setI(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {images.map((im, k) => (
            <img key={k} src={im.src} alt={im.alt} loading={k ? "lazy" : undefined} draggable={false} aria-label={L.photo(k + 1, n)} />
          ))}
        </div>
        {n > 1 ? (
          <div className="ab-pc-zones" aria-hidden="true" onPointerLeave={() => scroller.current?.scrollTo({ left: 0 }) || setI(0)}>
            {images.map((_, k) => (
              <span
                key={k}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  const el = scroller.current;
                  if (el) el.scrollTo({ left: k * el.clientWidth });
                  setI(k);
                }}
              />
            ))}
          </div>
        ) : null}
        {n > 1 ? (
          <div className="ab-pc-dots" aria-hidden="true">
            {images.map((_, k) => (
              <i key={k} data-on={k === i ? "" : undefined} />
            ))}
          </div>
        ) : null}
        {badges.length ? (
          <div className="ab-pc-badges">
            {badges.map((b) => (
              <span key={b}>{b}</span>
            ))}
          </div>
        ) : null}
        <button type="button" className="ab-pc-save" aria-pressed={on} aria-label={on ? L.saved : L.save} onClick={toggle} data-pop={pop && on ? "" : undefined} key={`s${pop}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 20s-7.5-4.6-9.2-9.3C1.7 7.4 3.9 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.1 0 5.3 2.9 4.2 6.2C19.5 15.4 12 20 12 20z" />
          </svg>
        </button>
      </div>
      <div className="ab-pc-body">
        <div className="ab-pc-price">
          {price}
          {priceNote ? <small>{priceNote}</small> : null}
        </div>
        <h3 className="ab-pc-title">{href ? <a href={href}>{title}</a> : title}</h3>
        {address ? <div className="ab-pc-addr">{address}</div> : null}
        {beds != null || baths != null || area ? (
          <div className="ab-pc-specs">
            {beds != null ? (
              <span>
                <Icon d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 14h18M7 9V6h10v3" />
                {beds} {L.beds}
              </span>
            ) : null}
            {baths != null ? (
              <span>
                <Icon d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3zM6 12V5a2 2 0 0 1 4 0" />
                {baths} {L.baths}
              </span>
            ) : null}
            {area ? (
              <span>
                <Icon d="M4 4h16v16H4zM4 9h5V4" />
                {area}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
