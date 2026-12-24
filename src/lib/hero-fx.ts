import { EASE, EASE_OUT, finished, piece, type Effect, type FxCtx } from "./hero";

const pct = (n: number) => `${n}%`;
const layer = (c: FxCtx, cls = "") => {
  const d = c.temp(document.createElement("div"));
  d.className = `ab-hero-fx ${cls}`;
  c.stage.appendChild(d);
  return d;
};
const hide = (el: HTMLElement) => (el.style.opacity = "0");

/** A slanted mask sweeps across, led by a thin light band; the new image settles from a zoom. */
export const maskFx: Effect = {
  name: "mask",
  duration: 1300,
  run: (c) => {
    const d = c.dir, D = c.duration;
    const poly = (a: number, b: number) =>
      d > 0 ? `polygon(${pct(a)} 0%, 100% 0%, 100% 100%, ${pct(b)} 100%)` : `polygon(0% 0%, ${pct(a)} 0%, ${pct(b)} 100%, 0% 100%)`;
    const k = d > 0 ? [poly(112, 128), poly(-28, -12)] : [poly(-12, -28), poly(128, 112)];
    const band = c.temp(document.createElement("div"));
    Object.assign(band.style, { position: "absolute", inset: "0", zIndex: "1", background: "rgba(255,255,255,.92)" });
    c.stage.insertBefore(band, c.to);
    return finished([
      c.track(band.animate([{ clipPath: k[0] }, { clipPath: k[1] }], { duration: D * 0.9, easing: EASE })),
      c.track(c.to.animate([{ clipPath: k[0] }, { clipPath: k[1] }], { duration: D * 0.9, delay: D * 0.1, easing: EASE, fill: "backwards" })),
      c.track(c.toImg.animate([{ transform: `translateX(${8 * d}%) scale(1.25)` }, { transform: "none" }], { duration: D * 1.15, easing: EASE_OUT })),
      c.track(c.fromImg.animate([{ transform: "none", filter: "brightness(1)" }, { transform: `translateX(${-10 * d}%) scale(1.08)`, filter: "brightness(.45)" }], { duration: D, easing: EASE })),
    ]);
  },
};

/** The new image opens as a circle from where you clicked or swiped. */
export const circleFx: Effect = {
  name: "circle",
  duration: 1250,
  run: (c) => {
    const { x, y } = c.origin, D = c.duration;
    const at = `at ${pct(x * 100)} ${pct(y * 100)}`;
    const ring = layer(c);
    Object.assign(ring.style, { zIndex: "3" });
    ring.innerHTML = "";
    const r = document.createElement("div");
    Object.assign(r.style, { position: "absolute", left: pct(x * 100), top: pct(y * 100), width: "10px", height: "10px", margin: "-5px 0 0 -5px", borderRadius: "50%", border: "1.5px solid rgba(255,255,255,.85)" });
    ring.appendChild(r);
    const far = Math.hypot(Math.max(x, 1 - x) * c.stage.clientWidth, Math.max(y, 1 - y) * c.stage.clientHeight) * 2.1;
    return finished([
      c.track(c.to.animate([{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${far / 2 + 20}px ${at})` }], { duration: D, easing: EASE })),
      c.track(r.animate([{ transform: "scale(0)", opacity: 1 }, { transform: `scale(${far / 10})`, opacity: 0 }], { duration: D * 0.95, easing: EASE })),
      c.track(c.toImg.animate([{ transform: "scale(1.3)" }, { transform: "none" }], { duration: D * 1.1, easing: EASE_OUT })),
      c.track(c.fromImg.animate([{ transform: "none", filter: "brightness(1)" }, { transform: "scale(1.12)", filter: "brightness(.4)" }], { duration: D, easing: EASE })),
    ]);
  },
};

/** The hero turns like a cube, pulling back a little mid-turn. */
export const cubeFx: Effect = {
  name: "cube",
  duration: 1400,
  css: `[data-ab-hero=cube] .ab-hero-stage{perspective:2200px;perspective-origin:50% 50%}`,
  run: (c) => {
    const W = c.stage.clientWidth, d = c.dir, D = c.duration;
    const o = `50% 50% ${-W / 2}px`;
    c.from.style.transformOrigin = o;
    c.to.style.transformOrigin = o;
    return finished([
      c.track(c.from.animate([{ transform: "rotateY(0deg)", filter: "brightness(1)" }, { transform: `rotateY(${-90 * d}deg)`, filter: "brightness(.35)" }], { duration: D, easing: EASE })),
      c.track(c.to.animate([{ transform: `rotateY(${90 * d}deg)`, filter: "brightness(.35)" }, { transform: "rotateY(0deg)", filter: "brightness(1)" }], { duration: D, easing: EASE })),
      c.track(c.stage.animate([{ transform: "scale(1)" }, { transform: "scale(.8)", offset: 0.5 }, { transform: "scale(1)" }], { duration: D, easing: "cubic-bezier(.45,0,.55,1)" })),
    ]);
  },
};

/** Vertical panels flip over one after another, revealing the new image on their backs. */
export const flipFx: Effect = {
  name: "flip",
  duration: 1500,
  run: (c) => {
    const W = c.stage.clientWidth, H = c.stage.clientHeight, D = c.duration, d = c.dir;
    const N = W < 700 ? 5 : 8;
    const fx = layer(c);
    fx.style.perspective = "1800px";
    hide(c.to);
    const anims: Animation[] = [];
    for (let i = 0; i < N; i++) {
      const x0 = Math.round((W * i) / N), x1 = Math.round((W * (i + 1)) / N);
      const col = document.createElement("div");
      Object.assign(col.style, { position: "absolute", left: `${x0}px`, top: "0", width: `${x1 - x0}px`, height: `${H}px`, transformStyle: "preserve-3d" });
      const front = piece(c.fromImg, W, H, x0, 0, x1 - x0, H, c.fromScale);
      const back = piece(c.toImg, W, H, x0, 0, x1 - x0, H);
      [front, back].forEach((f) => Object.assign(f.style, { left: "0", backfaceVisibility: "hidden" }));
      (front.firstChild as HTMLElement).style.left = `${-x0}px`;
      (back.firstChild as HTMLElement).style.left = `${-x0}px`;
      back.style.transform = "rotateY(180deg)";
      col.append(front, back);
      fx.appendChild(col);
      const order = d > 0 ? i : N - 1 - i;
      anims.push(
        c.track(
          col.animate(
            [
              { transform: "rotateY(0deg) translateZ(0)" },
              { transform: `rotateY(${90 * d}deg) translateZ(-${W * 0.08}px)`, offset: 0.5 },
              { transform: `rotateY(${180 * d}deg) translateZ(0)` },
            ],
            { duration: D * 0.62, delay: order * ((D * 0.38) / N), easing: "cubic-bezier(.65,0,.35,1)", fill: "both" },
          ),
        ),
      );
      anims.push(c.track(front.animate([{ filter: "brightness(1)" }, { filter: "brightness(.4)" }], { duration: D * 0.31, delay: order * ((D * 0.38) / N), fill: "both" })));
    }
    return finished(anims);
  },
};

/** Vertical blinds open across the screen, each sliding its slice of the new image into place. */
export const blindsFx: Effect = {
  name: "blinds",
  duration: 1300,
  run: (c) => {
    const W = c.stage.clientWidth, H = c.stage.clientHeight, D = c.duration, d = c.dir;
    const N = W < 700 ? 6 : 12;
    const fx = layer(c);
    hide(c.to);
    const anims: Animation[] = [];
    for (let i = 0; i < N; i++) {
      const x0 = Math.round((W * i) / N), x1 = Math.round((W * (i + 1)) / N);
      const p = piece(c.toImg, W, H, x0, 0, x1 - x0 + 1, H);
      fx.appendChild(p);
      const order = d > 0 ? i : N - 1 - i;
      const delay = order * ((D * 0.45) / N);
      const from = d > 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)";
      anims.push(c.track(p.animate([{ clipPath: from }, { clipPath: "inset(0 0 0 0)" }], { duration: D * 0.55, delay, easing: EASE, fill: "both" })));
      anims.push(c.track((p.firstChild as HTMLElement).animate([{ transform: `translateX(${60 * d}px) scale(1.1)` }, { transform: "none" }], { duration: D * 0.8, delay, easing: EASE_OUT, fill: "both" })));
    }
    anims.push(c.track(c.fromImg.animate([{ transform: "none", filter: "brightness(1)" }, { transform: "scale(1.06)", filter: "brightness(.5)" }], { duration: D, easing: EASE })));
    return finished(anims);
  },
};

/** The new image builds up from tiles that pop in outward from where you clicked. */
export const tilesFx: Effect = {
  name: "tiles",
  duration: 1400,
  run: (c) => {
    const W = c.stage.clientWidth, H = c.stage.clientHeight, D = c.duration;
    const cols = W < 700 ? 5 : 9, rows = Math.max(3, Math.round((cols * H) / W));
    const fx = layer(c);
    hide(c.to);
    const anims: Animation[] = [];
    const ox = c.origin.x * cols, oy = c.origin.y * rows;
    const maxD = Math.hypot(Math.max(ox, cols - ox), Math.max(oy, rows - oy));
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const x0 = Math.round((W * k) / cols), x1 = Math.round((W * (k + 1)) / cols);
        const y0 = Math.round((H * r) / rows), y1 = Math.round((H * (r + 1)) / rows);
        const p = piece(c.toImg, W, H, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
        fx.appendChild(p);
        const dist = Math.hypot(k + 0.5 - ox, r + 0.5 - oy) / maxD;
        anims.push(
          c.track(
            p.animate(
              [
                { transform: "scale(0) rotate(-12deg)", opacity: 0, borderRadius: "40%" },
                { transform: "scale(1.04) rotate(0deg)", opacity: 1, borderRadius: "6%", offset: 0.75 },
                { transform: "scale(1) rotate(0deg)", opacity: 1, borderRadius: "0%" },
              ],
              { duration: D * 0.5, delay: dist * D * 0.5, easing: EASE_OUT, fill: "both" },
            ),
          ),
        );
      }
    anims.push(c.track(c.fromImg.animate([{ filter: "brightness(1)" }, { filter: "brightness(.3)" }], { duration: D * 0.7, easing: "ease" })));
    return finished(anims);
  },
};

/** The old image opens like a pair of doors onto the new one. */
export const doorsFx: Effect = {
  name: "doors",
  duration: 1450,
  run: (c) => {
    const W = c.stage.clientWidth, H = c.stage.clientHeight, D = c.duration;
    const fx = layer(c);
    fx.style.perspective = "1600px";
    const half = Math.round(W / 2);
    const left = piece(c.fromImg, W, H, 0, 0, half, H, c.fromScale);
    const right = piece(c.fromImg, W, H, half, 0, W - half, H, c.fromScale);
    left.style.transformOrigin = "0% 50%";
    right.style.transformOrigin = "100% 50%";
    [left, right].forEach((p) => (p.style.boxShadow = "0 0 60px rgba(0,0,0,.6)"));
    fx.append(left, right);
    hide(c.from);
    return finished([
      c.track(left.animate([{ transform: "rotateY(0deg) translateX(0)" }, { transform: "rotateY(72deg) translateX(-10%)", filter: "brightness(.35)" }], { duration: D, easing: EASE, fill: "both" })),
      c.track(right.animate([{ transform: "rotateY(0deg) translateX(0)" }, { transform: "rotateY(-72deg) translateX(10%)", filter: "brightness(.35)" }], { duration: D, easing: EASE, fill: "both" })),
      c.track(left.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D * 0.25, delay: D * 0.75, fill: "both" })),
      c.track(right.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D * 0.25, delay: D * 0.75, fill: "both" })),
      c.track(c.toImg.animate([{ transform: "scale(1.35)", filter: "brightness(.6)" }, { transform: "none", filter: "brightness(1)" }], { duration: D * 1.1, easing: EASE_OUT })),
    ]);
  },
};

/** Slides push across while each image moves at half speed inside its frame. */
export const parallaxFx: Effect = {
  name: "parallax",
  duration: 1250,
  run: (c) => {
    const d = c.dir, D = c.duration;
    c.to.style.boxShadow = `${-30 * d}px 0 60px rgba(0,0,0,.45)`;
    return finished([
      c.track(c.from.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-100 * d}%)` }], { duration: D, easing: EASE })),
      c.track(c.fromImg.animate([{ transform: "translateX(0) scale(1)" }, { transform: `translateX(${60 * d}%) scale(1.1)` }], { duration: D, easing: EASE })),
      c.track(c.to.animate([{ transform: `translateX(${100 * d}%)` }, { transform: "translateX(0)" }], { duration: D, easing: EASE })),
      c.track(c.toImg.animate([{ transform: `translateX(${-60 * d}%) scale(1.15)` }, { transform: "translateX(0) scale(1)" }], { duration: D, easing: EASE })),
    ]);
  },
};

/** Like a stack of cards: the current one lifts toward you and away, the next rises from behind. */
export const stackFx: Effect = {
  name: "stack",
  duration: 1350,
  css: `[data-ab-hero=stack] .ab-hero-stage{perspective:1400px;perspective-origin:50% 40%}`,
  run: (c) => {
    const d = c.dir, D = c.duration;
    c.to.style.borderRadius = "0";
    const leave =
      d > 0
        ? [{ transform: "translate3d(0,0,0) rotateX(0deg)", opacity: 1, borderRadius: "0px" }, { transform: "translate3d(0,-14%,420px) rotateX(14deg)", opacity: 0, borderRadius: "28px" }]
        : [{ transform: "translate3d(0,0,0)", opacity: 1, borderRadius: "0px" }, { transform: "translate3d(0,12%,-900px)", opacity: 0, borderRadius: "28px" }];
    const enter =
      d > 0
        ? [{ transform: "translate3d(0,10%,-900px)", filter: "brightness(.4)", borderRadius: "28px" }, { transform: "translate3d(0,0,0)", filter: "brightness(1)", borderRadius: "0px" }]
        : [{ transform: "translate3d(0,-14%,420px) rotateX(14deg)", opacity: 0, borderRadius: "28px" }, { transform: "translate3d(0,0,0)", opacity: 1, borderRadius: "0px" }];
    if (d > 0) {
      c.from.style.zIndex = "3";
    }
    return finished([
      c.track(c.from.animate(leave, { duration: D * 0.85, easing: "cubic-bezier(.55,0,.25,1)", fill: "both" })),
      c.track(c.to.animate(enter, { duration: D, easing: EASE, fill: "both" })),
    ]);
  },
};

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D a;uniform sampler2D b;uniform float t;uniform vec2 sa;uniform vec2 sb;uniform float dir;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){float s=0.,m=.5;for(int i=0;i<5;i++){s+=m*n(q);q*=2.03;m*=.5;}return s;}
vec2 cv(vec2 u,vec2 s){return (u-.5)*s+.5;}
void main(){
  float f=fbm(v*3.2+t*.6);
  float edge=(dir>0.?v.x:1.-v.x)*.55+f*.45;
  float m=smoothstep(t*1.3-.25,t*1.3,edge);
  vec2 off=vec2((f-.5)*.35*dir,(f-.5)*.15);
  vec2 ua=cv(v+off*t,sa),ub=cv(v-off*(1.-t),sb);
  float s=.012*sin(t*3.1416);
  vec4 ca=vec4(texture2D(a,ua+vec2(s,0)).r,texture2D(a,ua).g,texture2D(a,ua-vec2(s,0)).b,1.);
  vec4 cb=vec4(texture2D(b,ub-vec2(s,0)).r,texture2D(b,ub).g,texture2D(b,ub+vec2(s,0)).b,1.);
  gl_FragColor=mix(cb,ca,m);
}`;

/** A liquid, noise-driven dissolve with a light colour split, drawn with WebGL. Falls back to a crossfade. */
export const liquidFx: Effect = {
  name: "liquid",
  duration: 1600,
  run: (c) => {
    const W = c.stage.clientWidth, H = c.stage.clientHeight, D = c.duration;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cv = c.temp(document.createElement("canvas"));
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    Object.assign(cv.style, { position: "absolute", inset: "0", width: "100%", height: "100%", zIndex: "3" });
    const gl = cv.getContext("webgl", { premultipliedAlpha: false });
    const fallback = () => finished([c.track(c.to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 }))]);
    if (!gl || !c.fromImg.complete || !c.toImg.complete) return fallback();
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!;
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return fallback();
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = (img: HTMLImageElement, unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      } catch {
        return null; // cross-origin image without CORS
      }
      // object-fit: cover, as a UV scale
      const ia = img.naturalWidth / img.naturalHeight, ca = W / H;
      return ia > ca ? [ca / ia, 1] : [1, ia / ca];
    };
    const sa = tex(c.fromImg, 0), sb = tex(c.toImg, 1);
    if (!sa || !sb) return fallback();
    gl.uniform1i(gl.getUniformLocation(pr, "a"), 0);
    gl.uniform1i(gl.getUniformLocation(pr, "b"), 1);
    gl.uniform2f(gl.getUniformLocation(pr, "sa"), sa[0] / c.fromScale, sa[1] / c.fromScale); // match the old slide's zoom
    gl.uniform2f(gl.getUniformLocation(pr, "sb"), sb[0], sb[1]);
    gl.uniform1f(gl.getUniformLocation(pr, "dir"), c.dir);
    const ut = gl.getUniformLocation(pr, "t");
    gl.viewport(0, 0, cv.width, cv.height);
    c.stage.appendChild(cv);
    const t0 = performance.now();
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    return new Promise<void>((res) => {
      // A dummy animation so the engine can cut this short.
      const handle = c.track(cv.animate([{ opacity: 1 }, { opacity: 1 }], { duration: D }));
      const frame = (now: number) => {
        const k = Math.min(1, (now - t0) / D);
        gl.uniform1f(ut, ease(k));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (k < 1 && handle.playState !== "idle") requestAnimationFrame(frame);
        else {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
          res();
        }
      };
      requestAnimationFrame(frame);
    });
  },
};
