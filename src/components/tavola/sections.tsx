"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { BRAND, DISHES, DRINKS, FOOTER, INGREDIENTS, KITCHEN, MARKET, MENU, VISIT } from "../../config";
import { addToOrder, clearOrder, lineInfo, orderCount, orderTotal, takeFromOrder, useOrder } from "./order";

/* Everything under the table: kitchen, menu (with your own table), drinks, visit and footer. */

const BASE = "https://smartduke.studio/demo/tavola";
const money = (n: number) => `${BRAND.currency}${n.toLocaleString("en-US")}`;
const plain = (n: number) => n.toLocaleString("en-US");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rad = (d: number) => (d * Math.PI) / 180;
const wa = (text: string) => `https://wa.me/${VISIT.whatsapp}?text=${encodeURIComponent(text)}`;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** "plain *italic* plain" → text with the starred words in <em> */
function Starred({ text }: { text: string }) {
  return <>{text.split("*").map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}</>;
}

/** Where each plate sits on your table: positions and sizes as a share of the table's width. */
function seatsFor(n: number, top: number) {
  if (n === 0) return [] as { x: number; y: number; size: number }[];
  const half = top * 50;
  if (n === 1) return [{ x: 50, y: 50, size: 46 * top }];
  const sizeFor = (m: number) => (m <= 2 ? 36 : m <= 3 ? 34 : m <= 4 ? 31 : m <= 6 ? 27 : 23);
  const outer = Math.min(n, 9);
  const s = sizeFor(outer) * top;
  const R = half - s / 2 - 3;
  const out = Array.from({ length: outer }, (_, i) => {
    const a = rad(-90 + (i * 360) / outer);
    return { x: 50 + R * Math.cos(a), y: 50 + R * Math.sin(a), size: s };
  });
  const rest = n - outer;
  if (rest > 0) {
    const si = 18 * top;
    for (let i = 0; i < rest; i++) {
      if (rest === 1) { out.push({ x: 50, y: 50, size: si }); continue; }
      const a = rad(-90 + (i * 360) / rest);
      out.push({ x: 50 + 14 * Math.cos(a), y: 50 + 14 * Math.sin(a), size: si });
    }
  }
  return out;
}

type Item = { key: string; title: string; sub?: string; line: string; price: number; file: string; dish?: number };

export function Sections() {
  const root = useRef<HTMLDivElement>(null);
  const kitchen = useRef<HTMLElement>(null);
  const lines = useOrder();
  const count = orderCount(lines);
  const total = orderTotal(lines);

  /* the colours of the menu follow the last dish you added */
  const [hue, setHue] = useState(0);
  const [sentOpen, setSentOpen] = useState(false);

  /* the courses in the menu: each dish by course, then the sides and drinks */
  const courses = useMemo(() => {
    const out: { course: string; items: Item[] }[] = [];
    DISHES.forEach((d, i) => {
      let g = out.find((c) => c.course === d.course);
      if (!g) { g = { course: d.course, items: [] }; out.push(g); }
      g.items.push({ key: `d${i}`, title: d.name[0], sub: d.name[1], line: d.line, price: d.price, file: d.file, dish: i });
    });
    let m = 0;
    MENU.more.forEach((gr) => {
      out.push({ course: gr.course, items: gr.items.map((it) => ({ key: `s${m++}`, title: it.name, line: it.line, price: it.price, file: it.file })) });
    });
    return out;
  }, []);

  /* things fade in as they arrive */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const targets = el.querySelectorAll("[data-rv]");
    if (reduced() || !("IntersectionObserver" in window)) { targets.forEach((t) => t.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.15 });
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  /* the cut-outs in the kitchen drift as the section crosses the screen */
  useEffect(() => {
    const el = kitchen.current;
    if (!el) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      el.style.setProperty("--p", clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(4));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, []);

  /* ── your table: a tapped dish flies from the menu onto the cloth ── */
  const flight = useRef<{ key: string; rect: DOMRect } | null>(null);
  const seatRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasPhoto = Boolean(MENU.table.image);
  const top = hasPhoto ? MENU.table.top : 1;
  const seats = useMemo(() => seatsFor(lines.length, top), [lines.length, top]);

  const add = (item: Item, from: HTMLElement | null) => {
    if (from) flight.current = { key: item.key, rect: from.getBoundingClientRect() };
    addToOrder(item.key);
    if (item.dish !== undefined) setHue(item.dish);
  };

  useEffect(() => {
    const f = flight.current;
    if (!f) return;
    flight.current = null;
    const seat = seatRefs.current[f.key];
    if (!seat || reduced()) return;
    const to = seat.getBoundingClientRect();
    if (!to.width) return;
    const dx = f.rect.left + f.rect.width / 2 - (to.left + to.width / 2);
    const dy = f.rect.top + f.rect.height / 2 - (to.top + to.height / 2);
    seat.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${f.rect.width / to.width}) rotate(-40deg)` },
        { transform: "translate(0, 0) scale(1) rotate(0deg)" },
      ],
      { duration: 850, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" },
    );
  }, [lines]);

  const send = () => {
    if (!count) return;
    const rows = lines.map((l) => {
      const info = lineInfo(l.key);
      return `${l.qty} × ${info.name} — ${money(l.qty * info.price)}`;
    });
    const text = `Hello ${BRAND.name}, I would like to order:\n${rows.join("\n")}\nTotal: ${money(total)}`;
    window.open(wa(text), "_blank", "noopener");
    setSentOpen(true);
  };

  /* ── a table: the booking form ── */
  const [today, setToday] = useState("");
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState(2);
  const [time, setTime] = useState(VISIT.times[3] ?? VISIT.times[0]);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    setToday(d.toISOString().slice(0, 10));
  }, []);

  const book = (e: FormEvent) => {
    e.preventDefault();
    const when = date ? new Date(`${date}T12:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "";
    const text = `Hello ${BRAND.name}, I would like to book a table.\nName: ${name.trim()}\nGuests: ${guests}\nDate: ${when}\nTime: ${time}`;
    window.open(wa(text), "_blank", "noopener");
    setHeld(true);
  };

  const accent = DISHES[hue];
  const menuVars = { ["--floor" as string]: accent.floor, ["--accent" as string]: accent.accent } as CSSProperties;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(VISIT.mapsQuery)}`;
  const phoneDigits = VISIT.phone.replace(/[^\d+]/g, "");
  const ringId = "tx-ring-path";

  return (
    <div className="tx" ref={root}>
      {/* ── the kitchen ── */}
      <section id="kitchen" className="tx-kitchen" ref={kitchen}>
        {KITCHEN.cutouts.map((k, i) => {
          const g = INGREDIENTS[k];
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} className={`tx-drift tx-drift-${i + 1}`} src={`${BASE}/ing/${g.file}`} alt="" draggable={false} loading="lazy" decoding="async" />
          );
        })}
        <div className="tx-wrap">
          <p className="tx-eyebrow" data-rv><i />{KITCHEN.eyebrow}</p>
          <h2 className="tx-statement" data-rv><Starred text={KITCHEN.title} /></h2>
          <div className="tx-kitchen-foot">
            <p className="tx-text" data-rv>{KITCHEN.text}</p>
            <dl className="tx-facts" data-rv>
              {KITCHEN.facts.map((f) => (
                <div key={f.label}><dt>{f.label}</dt><dd>{f.n}</dd></div>
              ))}
            </dl>
          </div>
        </div>
        <div className="tx-market">
          <p className="tx-market-title">{MARKET.title}</p>
          <div className="tx-market-run">
            <ul>
              {[...MARKET.items, ...MARKET.items].map((m, i) => {
                const g = INGREDIENTS[m.ing];
                return (
                  <li key={i} aria-hidden={i >= MARKET.items.length || undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`${BASE}/ing/${g.file}`} alt="" draggable={false} loading="lazy" decoding="async" />
                    <b>{g.name}</b>
                    <span>{m.from}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* ── the menu ── */}
      <section id="menu" className="tx-menu" style={menuVars}>
        <div className="tx-wrap">
          <div className="tx-menu-grid">
            <div className="tx-menu-head">
              <p className="tx-eyebrow" data-rv><i />{MENU.eyebrow}</p>
              <h2 className="tx-statement tx-statement-s" data-rv>{MENU.title}</h2>
            </div>

            <div className="tx-menu-side">
              <div className="tx-yours">
                <div
                  className={`tx-table${count ? "" : " is-empty"}${hasPhoto ? " has-photo" : ""}`}
                  style={hasPhoto ? ({ ["--photo" as string]: `url(/${MENU.table.image})`, ["--top" as string]: `${MENU.table.top * 100}%` } as CSSProperties) : undefined}
                >
                  <div className="tx-table-cloth" style={{ rotate: `${count * 24}deg` }}>
                    <svg viewBox="-150 -150 300 300" aria-hidden>
                      <defs><path id={ringId} d="M 0,-108 a 108,108 0 1,1 -0.01,0" /></defs>
                      <text><textPath href={`#${ringId}`} textLength="670">{MENU.table.ring}</textPath></text>
                      <circle r="62" fill="none" stroke="rgba(70,44,24,0.22)" strokeWidth="1" />
                      <circle r="128" fill="none" stroke="rgba(70,44,24,0.22)" strokeWidth="1" />
                    </svg>
                  </div>
                  <p className="tx-table-hint">{MENU.table.empty}</p>
                  {lines.map((l, i) => {
                    const info = lineInfo(l.key);
                    const p = seats[i];
                    if (!p) return null;
                    return (
                      <button
                        key={l.key}
                        type="button"
                        ref={(n) => { seatRefs.current[l.key] = n; }}
                        className="tx-seat"
                        style={{ left: `${p.x}%`, top: `${p.y}%`, ["--size" as string]: `${p.size}%` }}
                        onClick={() => takeFromOrder(l.key)}
                        aria-label={`Take one ${info.name} off the table`}
                      >
                        {info.file ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/dishes/${info.file}`} alt="" draggable={false} />
                        ) : (
                          <span className="tx-bowl" aria-hidden>{info.name[0]}</span>
                        )}
                        {l.qty > 1 ? <b>{l.qty}</b> : null}
                      </button>
                    );
                  })}
                </div>

                <div className="tx-slip">
                  <p className="tx-slip-head">
                    <b>{MENU.table.title}</b>
                    <span>{count} {count === 1 ? "item" : "items"}</span>
                    {count > 0 ? <button type="button" className="tx-clear" onClick={clearOrder}>{MENU.table.clear}</button> : null}
                  </p>
                  {count === 0 ? (
                    <p className="tx-slip-empty">{MENU.table.none}</p>
                  ) : (
                    <ul className="tx-slip-lines">
                      {lines.map((l) => {
                        const info = lineInfo(l.key);
                        return (
                          <li key={l.key}>
                            <span>{info.name}{l.qty > 1 ? <i> ×{l.qty}</i> : null}</span>
                            <button type="button" onClick={() => takeFromOrder(l.key)} aria-label={`Take one ${info.name} off`}>−</button>
                            <b>{plain(l.qty * info.price)}</b>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <p className="tx-slip-total"><span>Total</span><b>{money(total)}</b></p>
                  <button type="button" className="tx-send" disabled={count === 0} onClick={send}>{MENU.table.send} <i aria-hidden>→</i></button>
                </div>
              </div>
            </div>

            <div className="tx-menu-list">
              {courses.map((c) => (
                <div key={c.course} className="tx-course">
                  <h3>{c.course}</h3>
                  <ul>
                    {c.items.map((it) => {
                      const qty = lines.find((l) => l.key === it.key)?.qty ?? 0;
                      return (
                        <li key={it.key}>
                          <button
                            type="button"
                            className={qty ? "is-on" : undefined}
                            onClick={(e) => add(it, e.currentTarget.querySelector<HTMLElement>(".tx-thumb"))}
                            aria-label={`Add ${it.title}${it.sub ? ` ${it.sub}` : ""} to your table`}
                          >
                            <span className="tx-thumb">
                              {it.file ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={`/${it.file.startsWith("drink-") ? "drinks" : "dishes"}/${it.file}`} alt="" draggable={false} loading="lazy" decoding="async" />
                              ) : (
                                <span className="tx-bowl" aria-hidden>{it.title[0]}</span>
                              )}
                              {qty ? <b>{qty}</b> : null}
                            </span>
                            <span className="tx-dish">
                              <b>{it.title}{it.sub ? <> <i>{it.sub}</i></> : null}</b>
                              <span>{it.line}</span>
                            </span>
                            <span className="tx-dots" aria-hidden />
                            <span className="tx-price">{money(it.price)}</span>
                            <span className="tx-plus" aria-hidden>+</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              <p className="tx-note">{MENU.note}</p>
            </div>
          </div>
        </div>
      </section>

      {/* the order, sent: it opens WhatsApp with the order written out */}
      <div className={`tx-veil${sentOpen ? " is-on" : ""}`} onClick={() => setSentOpen(false)} aria-hidden={!sentOpen}>
        <div className="tx-sent" role="dialog" aria-modal="true" aria-label="Order ready to send" onClick={(e) => e.stopPropagation()}>
          <p className="tx-sent-eye">{MENU.table.sentEye}</p>
          <h2><Starred text={MENU.table.sentTitle} /></h2>
          <p>{MENU.table.sent}</p>
          <button type="button" className="tx-link" onClick={() => setSentOpen(false)} tabIndex={sentOpen ? 0 : -1}>Close</button>
        </div>
      </div>

      {/* ── the drinks ── */}
      <section id="drinks" className="tx-wine">
        <div className="tx-wrap">
          <div className="tx-wine-head">
            <div>
              <p className="tx-eyebrow" data-rv><i />{DRINKS.eyebrow}</p>
              <h2 className="tx-statement tx-statement-s" data-rv><Starred text={DRINKS.title} /></h2>
            </div>
            <p className="tx-text" data-rv>{DRINKS.text}</p>
          </div>
          <div className="tx-wine-table" data-rv>
            <div className="tx-wine-row tx-wine-cols">
              <span>{DRINKS.colDrink}</span>
              <span>{DRINKS.colWith}</span>
              <span>{DRINKS.colGlass}</span>
              <span>{DRINKS.colJug}</span>
            </div>
            {DRINKS.list.map((w) => {
              const d = DISHES[w.with];
              return (
                <div key={w.name} className="tx-wine-row">
                  <div className="tx-wine-name">
                    {w.file ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="tx-wine-pic" src={`/drinks/${w.file}`} alt="" draggable={false} loading="lazy" decoding="async" />
                    ) : null}
                    <div className="tx-wine-txt"><b>{w.name}</b><span>{w.from} · {w.kind}</span></div>
                  </div>
                  <div className="tx-wine-with">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/dishes/${d.file}`} alt="" draggable={false} loading="lazy" decoding="async" />
                    <span>{d.name.join(" ")}</span>
                  </div>
                  <span>{plain(w.glass)}</span>
                  <span>{w.jug ? plain(w.jug) : "—"}</span>
                </div>
              );
            })}
          </div>
          <p className="tx-wine-note">{DRINKS.note}</p>
        </div>
      </section>

      {/* ── visit ── */}
      <section id="visit" className="tx-visit">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="tx-visit-plate" src={`/dishes/${DISHES[VISIT.plate].file}`} alt="" draggable={false} loading="lazy" decoding="async" />
        <div className="tx-wrap">
          <div className="tx-visit-grid">
            <div>
              <p className="tx-eyebrow" data-rv><i />{VISIT.eyebrow}</p>
              <h2 className="tx-statement tx-statement-s" data-rv>{VISIT.title} <em>{guests}</em></h2>
              <p className="tx-text" data-rv style={{ marginTop: 22 }}>{VISIT.text}</p>

              {held ? (
                <div className="tx-held" role="status">
                  <p className="tx-held-big">Asante.</p>
                  <p>Table for {guests} at {time}. WhatsApp has opened with your booking ready: press send there and we will confirm.</p>
                  <button type="button" className="tx-link" onClick={() => setHeld(false)}>Change the booking</button>
                </div>
              ) : (
                <form className="tx-form" onSubmit={book}>
                  <label className="tx-field tx-field-wide">
                    <span>Your name</span>
                    <input type="text" name="name" autoComplete="name" required placeholder="Wanjiru" value={name} onChange={(e) => setName(e.target.value)} />
                  </label>
                  <label className="tx-field">
                    <span>Date</span>
                    <input type="date" name="date" required min={today} value={date} onChange={(e) => setDate(e.target.value)} />
                  </label>
                  <div className="tx-field">
                    <span id="tx-guests-label">Guests</span>
                    <div className="tx-step" role="group" aria-labelledby="tx-guests-label">
                      <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} disabled={guests <= 1} aria-label="One fewer guest">−</button>
                      <output aria-live="polite">{guests}</output>
                      <button type="button" onClick={() => setGuests((g) => Math.min(VISIT.maxGuests, g + 1))} disabled={guests >= VISIT.maxGuests} aria-label="One more guest">+</button>
                    </div>
                  </div>
                  <div className="tx-field tx-field-wide">
                    <span id="tx-time-label">Time</span>
                    <div className="tx-times" role="group" aria-labelledby="tx-time-label">
                      {VISIT.times.map((t) => (
                        <button key={t} type="button" aria-pressed={t === time} onClick={() => setTime(t)}>{t}</button>
                      ))}
                    </div>
                  </div>
                  <div className="tx-form-foot">
                    <button type="submit" className="tx-go">Book on WhatsApp <i aria-hidden>→</i></button>
                    <p>We confirm every booking by reply on WhatsApp.</p>
                  </div>
                </form>
              )}
            </div>

            <div className="tx-find" data-rv>
              <h3>Opening hours</h3>
              <ul>
                {VISIT.hours.map((h) => (
                  <li key={h.days}><span>{h.days}</span><span>{h.open}</span></li>
                ))}
              </ul>
              <h3>Find us</h3>
              <address>
                {VISIT.address.map((l) => <span key={l}>{l}</span>)}
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer">Get directions</a>
                <a href={`tel:${phoneDigits}`}>{VISIT.phone}</a>
                <a href={`mailto:${VISIT.email}`}>{VISIT.email}</a>
              </address>
            </div>
          </div>
        </div>
      </section>

      <footer className="tx-foot">
        <div className="tx-wrap">
          <div className="tx-foot-row">
            <span>{BRAND.name} · {BRAND.tagline}</span>
            <nav aria-label="Footer">
              {FOOTER.links.map((l) => <a key={l.label} href={l.href}>{l.label}</a>)}
              <a href={wa(`Hello ${BRAND.name}`)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <a href="#" className="tx-foot-top">Back to the table ↑</a>
            </nav>
          </div>
          <p className="tx-foot-mark" aria-hidden>{BRAND.name}</p>
          <p className="tx-foot-small">{FOOTER.small}</p>
        </div>
      </footer>
    </div>
  );
}

