"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BRAND, DISHES, INGREDIENTS, NAV, SCATTER } from "../../config";
import { addToOrder, orderCount, useOrder } from "./order";

/**
 * The menu, on the table.
 *
 * A round table seen from directly above. Eight plates sit on a ring
 * near its edge. Turn the table (drag, swipe, arrow keys, the arrows or
 * the ticks) and the plate that arrives at the front is the current
 * dish: it grows, its name comes up, and the cloth and floor take its
 * colours. Click it and the camera moves in while its ingredients
 * scatter round the plate.
 *
 * How it is put together
 *   world  — a zero-size box moved and scaled as one: this is the camera.
 *   table  — a 2000 × 2000 disc inside it, rotated as one. The plates
 *            are its children, so they turn with it for free; a plate
 *            photographed from above looks right at any angle.
 *
 * Everything is measured in "table units" (the disc is 2000 across, a
 * plate 460). `pos` is which dish is at the front (fractional while
 * turning) and eases toward `target`. The frame loop writes transforms
 * directly; React only re-renders when the current dish changes.
 */

const BASE = "https://smartduke.studio/demo/tavola";
const N = DISHES.length;
const STEP = 360 / N;          // degrees between plates
const TABLE = 2000;            // table diameter, in table units
const RING = 700;              // plates sit this far from the middle
const PLATE = 460;             // plate diameter
const GROW = 0.25;             // the plate at the front is this much bigger
const AUTOPLAY_MS = 5200;
const IDLE_BEFORE_AUTOPLAY_MS = 8000;
const INTRO_MS = 2600;

const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rad = (d: number) => (d * Math.PI) / 180;
const money = (n: number) => `${BRAND.currency}${n.toLocaleString("en-US")}`;
const two = (n: number) => String(n).padStart(2, "0");

/** Where the ingredient cut-outs land round the plate in the detail view: [angle°, distance in plate-widths, size in plate-widths, tilt°]. */
const BURST: [number, number, number, number][] = [
  [-152, 0.69, 0.27, -18],
  [-62, 0.71, 0.24, 14],
  [24, 0.7, 0.25, 32],
  [126, 0.68, 0.23, -8],
];

type View = { cx: number; cy: number; s: number };

/**
 * Where the camera should be. Given the screen size, returns the table
 * centre (cx, cy) and scale for each of the three views, plus `alpha`:
 * the direction, seen from the table's middle, in which the front plate
 * sits. On a wide screen the table is pushed down and to the right so
 * the left of the screen is floor for the text; on a phone it sits
 * below, with the front plate near the top.
 */
function views(W: number, H: number) {
  const phone = W < 760;
  const alpha = phone ? -101 : -122;
  const at = (fx: number, fy: number, plate: number): View & { fx: number; fy: number; plate: number } => {
    const s = plate / (PLATE * (1 + GROW));
    return { cx: fx - RING * s * Math.cos(rad(alpha)), cy: fy - RING * s * Math.sin(rad(alpha)), s, fx, fy, plate };
  };
  const browse = phone ? at(W * 0.5, H * 0.4, Math.min(W * 0.8, H * 0.4)) : at(W * 0.585, H * 0.53, Math.min(H * 0.54, W * 0.34));
  const detail = phone ? at(W * 0.5, H * 0.265, Math.min(W * 0.58, H * 0.26)) : at(W * 0.645, H * 0.52, Math.min(H * 0.62, W * 0.37));
  const overview: View = { cx: W / 2, cy: H / 2, s: (Math.min(W, H) * 0.9) / TABLE };
  return { phone, alpha, browse, detail, overview };
}

export function Table() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const plates = useRef<(HTMLButtonElement | null)[]>([]);
  const shadows = useRef<(HTMLSpanElement | null)[]>([]);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const rail = useRef({ pos: 0, target: 0, dragging: false, lastTouch: 0, started: 0, open: false, cam: null as View | null });

  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState(-1);
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const order = orderCount(useOrder());
  const [added, setAdded] = useState(false);
  const activeRef = useRef(0);

  const goTo = useCallback((target: number) => { rail.current.target = target; rail.current.lastTouch = performance.now(); }, []);
  const step = useCallback((by: number) => goTo(Math.round(rail.current.target) + by), [goTo]);
  const goToDish = useCallback((i: number) => {
    const here = Math.round(rail.current.target);
    let d = mod(i - here, N);
    if (d > N / 2) d -= N;
    goTo(here + d);
  }, [goTo]);

  /* ── the frame loop ─────────────────────────────────────────────── */
  useEffect(() => {
    const el = stage.current, host = root.current, w = world.current, t = table.current;
    if (!el || !host || !w || !t) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = rail.current;
    r.started = performance.now();
    r.lastTouch = r.started;
    let raf = 0, lastAuto = r.started, seen = true;
    let W = el.clientWidth, H = el.clientHeight, v = views(W, H);

    // On phones the 2000-unit table is drawn at half size in the DOM (CSS zoom) and the camera scale is doubled to match.
    // The result looks identical, but each layer is a quarter of the pixels, which keeps it under the GPU's
    // texture limit (about 4096px): above it, iOS and Android drop tiles and show blank patches while turning.
    let Z = 1;
    let measured = false;
    const measure = () => {
      const nw = el.clientWidth, nh = el.clientHeight;
      // a phone's address bar sliding in and out nudges the height by under ~140px: not a real resize
      if (measured && nw === W && Math.abs(nh - H) < 140) return;
      measured = true;
      W = nw; H = nh; v = views(W, H);
      host.classList.toggle("is-phone", v.phone);
      const zoomed = v.phone && typeof CSS !== "undefined" && CSS.supports("zoom", "0.5");
      // a data attribute, not a class: React rewrites className whenever a dish opens or closes, which would wipe a class added here
      if (zoomed) host.dataset.zoomed = "1"; else delete host.dataset.zoomed;
      Z = zoomed ? 0.5 : 1;
      // where the front plate is on screen, for the ingredients that scatter round it (changes only on resize)
      host.style.setProperty("--fx", `${v.detail.fx.toFixed(1)}px`);
      host.style.setProperty("--fy", `${v.detail.fy.toFixed(1)}px`);
      host.style.setProperty("--pd", `${v.detail.plate.toFixed(1)}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(el);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!seen || !W) return;

      if (!reduce && !r.dragging && !r.open && !document.hidden && now - r.lastTouch > IDLE_BEFORE_AUTOPLAY_MS && now - lastAuto > AUTOPLAY_MS) {
        r.target = Math.round(r.target) + 1;
        lastAuto = now;
      }
      r.pos = reduce ? r.target : r.pos + (r.target - r.pos) * (r.dragging ? 0.35 : 0.075);
      if (Math.abs(r.target - r.pos) < 0.0003) r.pos = r.target;

      const current = mod(Math.round(r.target), N);
      if (current !== activeRef.current) {
        setPrevious(activeRef.current);
        activeRef.current = current;
        setActive(current);
      }

      // the camera: the whole table at first, then in to the front plate, and closer still for a dish's details
      const goal = r.open ? v.detail : v.browse;
      const intro = reduce ? 1 : clamp((now - r.started - 250) / INTRO_MS, 0, 1);
      const ease = intro < 1 ? 1 - Math.pow(1 - intro, 4) : 1;
      if (!r.cam || reduce) r.cam = { ...goal };
      const k = intro < 1 ? 1 : 0.085;
      const want: View = intro < 1
        ? { cx: v.overview.cx + (goal.cx - v.overview.cx) * ease, cy: v.overview.cy + (goal.cy - v.overview.cy) * ease, s: v.overview.s * Math.pow(goal.s / v.overview.s, ease) }
        : goal;
      r.cam.cx += (want.cx - r.cam.cx) * k;
      r.cam.cy += (want.cy - r.cam.cy) * k;
      r.cam.s += (want.s - r.cam.s) * k;
      w.style.transform = `translate3d(${r.cam.cx.toFixed(2)}px, ${r.cam.cy.toFixed(2)}px, 0) scale(${(r.cam.s / Z).toFixed(5)})`;

      // the table turns so that dish `pos` sits in direction alpha; it also spins in during the intro
      const theta = v.alpha - r.pos * STEP - (1 - ease) * 150;
      t.style.transform = `rotate(${theta.toFixed(3)}deg)`;

      for (let i = 0; i < N; i++) {
        const node = plates.current[i];
        if (!node) continue;
        let d = mod(i - r.pos + N / 2, N) - N / 2;
        if (Object.is(d, -0)) d = 0;
        const near = clamp(1 - Math.abs(d), 0, 1);
        const smooth = near * near * (3 - 2 * near);
        // each plate is turned so that it is upright when it reaches the front
        const own = i * STEP - v.alpha;
        node.style.transform = `translate(-50%, -50%) rotate(${own.toFixed(2)}deg) scale(${(1 + GROW * smooth).toFixed(4)})`;
        node.style.zIndex = String(10 + Math.round(smooth * 10));
        // its shadow is un-turned, so the light always comes from the same side of the screen
        const sh = shadows.current[i];
        if (sh) sh.style.transform = `rotate(${(-(theta + own)).toFixed(2)}deg) translate(${10 + 8 * smooth}px, ${16 + 14 * smooth}px)`;
        node.tabIndex = near > 0.5 ? 0 : -1;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  /* ── turning the table by hand ──────────────────────────────────── */
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const r = rail.current;
    let startX = 0, startY = 0, startTarget = 0, moved = 0, lastP = 0, lastT = 0, speed = 0, id = -1, locked: "turn" | "scroll" | null = null;
    let tx = 1, ty = 0, perStep = 200;

    const down = (e: PointerEvent) => {
      if (r.open) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      id = e.pointerId; startX = e.clientX; startY = e.clientY; lastT = e.timeStamp; lastP = 0;
      startTarget = r.target; moved = 0; speed = 0; locked = null;
      // a drag turns the table by how far the pointer travels along the rim at the front plate
      const v = views(el.clientWidth, el.clientHeight);
      tx = -Math.sin(rad(v.alpha)); ty = Math.cos(rad(v.alpha));
      perStep = RING * v.browse.s * rad(STEP);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!locked) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        // on touch, a mostly vertical move is the page scrolling, not the table turning
        locked = e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx) * 1.2 ? "scroll" : "turn";
        if (locked === "turn") { r.dragging = true; el.setPointerCapture(id); el.classList.add("is-dragging"); }
      }
      if (locked !== "turn") return;
      const along = dx * tx + dy * ty;
      moved = Math.abs(along);
      const dt = Math.max(1, e.timeStamp - lastT);
      speed = 0.7 * speed + 0.3 * ((along - lastP) / dt);
      lastP = along; lastT = e.timeStamp;
      r.target = startTarget - along / perStep;
      r.lastTouch = performance.now();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      if (!r.dragging) return;
      r.dragging = false;
      el.classList.remove("is-dragging");
      const fling = clamp((-speed * 220) / perStep, -1.5, 1.5);
      r.target = Math.round(r.target + fling);
      r.lastTouch = performance.now();
      if (moved > 6) el.dataset.dragged = "1";
      setTimeout(() => { delete el.dataset.dragged; }, 0);
    };
    let wheelAcc = 0, wheelTimer = 0;
    const wheel = (e: WheelEvent) => {
      if (r.open || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      wheelAcc += e.deltaX;
      r.lastTouch = performance.now();
      if (Math.abs(wheelAcc) > 60) { r.target = Math.round(r.target) + Math.sign(wheelAcc); wheelAcc = 0; }
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => { wheelAcc = 0; }, 180);
    };
    const key = (e: KeyboardEvent) => {
      if (r.open) return;
      if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("keydown", key);
      window.clearTimeout(wheelTimer);
    };
  }, [step]);

  /* ── the dish's details ─────────────────────────────────────────── */
  const hadFocus = useRef(false);
  useEffect(() => {
    rail.current.open = open;
    rail.current.lastTouch = performance.now();
    if (!open) { if (hadFocus.current) stage.current?.focus({ preventScroll: true }); return; }
    hadFocus.current = true;
    const t = window.setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 400);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => { window.clearTimeout(t); window.removeEventListener("keydown", esc); };
  }, [open]);

  // a different dish starts again at one portion
  useEffect(() => { setQty(1); }, [active]);

  const dish = DISHES[active];
  const addDish = () => {
    addToOrder(`d${active}`, qty);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <section
      ref={root}
      className={`tavola${open ? " is-open" : ""}`}
      style={{ ["--linen" as string]: dish.linen, ["--floor" as string]: dish.floor, ["--accent" as string]: dish.accent }}
      aria-roledescription="carousel"
      aria-label={`${BRAND.name} menu`}
    >
      {/* the table */}
      <div
        className="tv-stage" ref={stage} tabIndex={0} aria-label="The table — drag to turn it, or use the arrow keys"
        onClick={(e) => { if (open && (e.target as HTMLElement).closest(".tv-plate") === null) setOpen(false); }}
      >
        <div className="tv-world" ref={world}>
          <div className="tv-table-shadow" aria-hidden />
          <div className="tv-table" ref={table}>
            <div className="tv-linen" style={{ backgroundImage: `url(${BASE}/linen.webp)` }} aria-hidden />
            <svg className="tv-ring" viewBox="-300 -300 600 600" aria-hidden>
              <defs><path id="tv-ring-path" d="M 0,-205 a 205,205 0 1,1 -0.01,0" /></defs>
              <text><textPath href="#tv-ring-path" textLength="1280">{BRAND.ring}</textPath></text>
              <circle r="150" /><circle r="258" />
            </svg>
            {SCATTER.map((s, i) => {
              const g = INGREDIENTS[s.ing];
              const long = Math.max(g.w, g.h);
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i} className="tv-scatter" src={`${BASE}/ing/${g.file}`} alt="" draggable={false} decoding="async"
                  width={Math.round((s.size * g.w) / long)} height={Math.round((s.size * g.h) / long)}
                  style={{ left: TABLE / 2 + s.radius * Math.cos(rad(s.angle)), top: TABLE / 2 + s.radius * Math.sin(rad(s.angle)), ["--turn" as string]: `${s.turn}deg` }}
                />
              );
            })}
            {DISHES.map((d, i) => (
              <button
                key={d.file} type="button" className="tv-plate"
                ref={(n) => { plates.current[i] = n; }}
                style={{ left: TABLE / 2 + RING * Math.cos(rad(i * STEP)), top: TABLE / 2 + RING * Math.sin(rad(i * STEP)) }}
                onClick={(e) => {
                  if (stage.current?.dataset.dragged) { e.preventDefault(); return; }
                  if (i === active) setOpen((o) => !o); else if (!open) goToDish(i);
                }}
                aria-label={i === active ? `${d.name.join(" ")} — ${open ? "close" : "view"} the dish` : d.name.join(" ")}
                aria-current={i === active}
                aria-expanded={i === active ? open : undefined}
              >
                <span className="tv-plate-shadow" ref={(n) => { shadows.current[i] = n; }} aria-hidden />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dishes/${d.file}`} alt="" width={PLATE} height={PLATE} draggable={false} decoding="async" />
              </button>
            ))}
          </div>
          <div className="tv-light" aria-hidden />
        </div>

        {/* the ingredients that scatter round the plate in the detail view */}
        <div className="tv-burst" key={dish.file} aria-hidden>
          {dish.ingredients.map((key, i) => {
            const g = INGREDIENTS[key];
            const [angle, dist, size, tilt] = BURST[i];
            const long = Math.max(g.w, g.h);
            return (
              <span
                key={key}
                style={{
                  left: `calc(var(--fx) + var(--pd) * ${(dist * Math.cos(rad(angle))).toFixed(4)})`,
                  top: `calc(var(--fy) + var(--pd) * ${(dist * Math.sin(rad(angle))).toFixed(4)})`,
                  width: `calc(var(--pd) * ${((size * g.w) / long).toFixed(4)})`,
                  aspectRatio: `${g.w} / ${g.h}`,
                  ["--i" as string]: i,
                  ["--tilt" as string]: `${tilt}deg`,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${BASE}/ing/${g.file}`} alt="" draggable={false} decoding="async" />
              </span>
            );
          })}
        </div>
      </div>

      <header className="tv-nav">
        <a href="#" className="tv-brand" aria-label={`${BRAND.name} home`}>{BRAND.name}<span>{BRAND.tagline}</span></a>
        <nav aria-label="Main">{NAV.map((n) => <a key={n} href={`#${n.toLowerCase()}`}>{n}</a>)}</nav>
        <a href="#menu" className="tv-order" aria-label={`Your order, ${order} items`}>Order <span key={order}>{order}</span></a>
      </header>

      <a href="#kitchen" className="tv-more">The kitchen, the bar, a table <i aria-hidden="true">↓</i></a>

      {/* the dish at the front */}
      <div className="tv-copy">
        <p className="tv-course" key={`c${active}`}><b>{two(active + 1)}</b> / {two(N)} <i /> {dish.course}</p>
        <div className="tv-names" aria-live="polite">
          {DISHES.map((d, i) => (
            <h1 key={d.file} className={i === active ? "is-on" : i === previous ? "is-off" : ""} aria-hidden={i !== active}>
              <span><em>{d.name[0]}</em></span>
              <span><em>{d.name[1]}</em></span>
            </h1>
          ))}
        </div>

        {/* the summary and the details share one place: they swap when a dish is opened */}
        <div className="tv-swap">
        <div className="tv-browse" inert={open}>
        <div className="tv-summary" key={`s${active}`}>
          <p className="tv-line">{dish.line}</p>
          <div className="tv-row">
            <b className="tv-price">{money(dish.price)}</b>
            <button type="button" className="tv-cta" onClick={() => setOpen(true)}>View the dish <i aria-hidden>→</i></button>
          </div>
        </div>

        <div className="tv-controls">
          <button type="button" onClick={() => step(-1)} aria-label="Previous dish" className="tv-arrow">←</button>
          <ol>
            {DISHES.map((d, i) => (
              <li key={d.file}><button type="button" onClick={() => goToDish(i)} aria-label={`Go to ${d.name.join(" ")}`} aria-current={i === active} /></li>
            ))}
          </ol>
          <button type="button" onClick={() => step(1)} aria-label="Next dish" className="tv-arrow">→</button>
        </div>
        </div>

        <aside className="tv-detail" aria-label={`${dish.name.join(" ")} — details`} aria-hidden={!open} inert={!open}>
        <button type="button" ref={closeBtn} className="tv-back" onClick={() => setOpen(false)}><i aria-hidden>←</i> Back to the table</button>
        <div className="tv-detail-in" key={dish.file}>
          {/* on a phone the big name is hidden behind the sheet, so the sheet carries it */}
          <p className="tv-detail-name">{dish.name.join(" ")} <b>{money(dish.price)}</b></p>
          <p className="tv-line">{dish.line}</p>
          <h2>On the plate</h2>
          <ul>
            {dish.onThePlate.map((x, i) => <li key={x} style={{ ["--i" as string]: i }}>{x}</li>)}
          </ul>
          <dl>
            <div><dt>Allergens</dt><dd>{dish.allergens}</dd></div>
            <div><dt>We pour</dt><dd>{dish.pairing}</dd></div>
          </dl>
          <div className="tv-buy">
            <div className="tv-qty" role="group" aria-label="Portions">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer" disabled={qty <= 1}>−</button>
              <span aria-live="polite">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(9, q + 1))} aria-label="One more" disabled={qty >= 9}>+</button>
            </div>
            <button type="button" className="tv-cta" onClick={addDish} aria-live="polite">
              {added ? "Added to your order ✓" : <>Add to order · {money(dish.price * qty)}</>}
            </button>
          </div>
        </div>
        </aside>
        </div>
      </div>
    </section>
  );
}
