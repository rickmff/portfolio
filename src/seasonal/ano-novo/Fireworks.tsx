"use client";

import { useEffect, useRef } from "react";
import { bang, prime, unlock, whistle } from "./boom";
import { HOLIDAY, INTRO_ATTR, INTRO_DONE, untilMidnight } from "./config";

/*
 * Fireworks over the page: the New Year's twin of Natal's garland. Drawn on a fixed, click-through
 * 2D canvas the size of the window, every spark a short fading trail, in the holiday's gold, the
 * site's red and a deep blue, all dark enough to read on the light page.
 * - Entrance: once the opening (Intro.tsx) has cleared, three rockets burst over the header, one
 *   on each side and one in the middle (five on 1 January).
 * - After that a single firework goes up over the header every few seconds, only while the top of
 *   the page is in view. These are silent.
 * - The pointer plays with it: moving the mouse over the header throws sparks off the cursor like
 *   a sparkler, and a click or tap anywhere on the page's background (not on a link, a control or
 *   text) launches a rocket that bursts right where it was pressed. Only these make a sound: a
 *   whistle, a bang and a crackle (boom.ts).
 * - At the visitor's local midnight of 1 January, if the page is open, a silent grand finale.
 * It only starts while <html data-holiday="ano-novo"> is set, stops when the visitor opts out,
 * sleeps when scrolled away or the tab is hidden, and draws nothing under prefers-reduced-motion.
 */

type Kind = "peony" | "willow" | "ring";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  drag: number;
  color: string;
  width: number;
  glitter: boolean;
  trail: number[];
  keep: number;
};

type Rocket = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  age: number;
  dur: number;
  kind: Kind;
  color: string;
  loud: number;
  press: boolean;
};

const GRAVITY = 70;
const FADE_EDGE = 70;
const INTERACTIVE = "a, button, input, textarea, select, label, summary, video, audio, iframe, img, [role=button], [contenteditable]";
const MAX_ROCKETS = 7;
const MAX_SPARKS = 900;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const ease = (t: number) => 1 - (1 - t) ** 3;

function start(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const css = getComputedStyle(canvas);
  const tone = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const GOLD = tone("--ny-gold", "#c9962b");
  const DEEP = tone("--ny-gold-deep", "#a8741a");
  const RED = tone("--accent", "#e5484d");
  const BLUE = tone("--ny-blue", "#3d5fd1");
  const PALETTE = [GOLD, GOLD, RED, BLUE, DEEP];

  const sparks: Spark[] = [];
  const rockets: Rocket[] = [];
  const flashes: { x: number; y: number; age: number; r: number }[] = [];
  let w = 0, h = 0, scale = 1, dpr = 1;
  let raf = 0, last = 0, visible = true;
  const timers = new Set<number>();
  const later = (ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  const fit = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    scale = w < 640 ? 0.62 : 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  };
  fit();

  const spark = (s: Omit<Spark, "age" | "trail">) => {
    if (sparks.length >= MAX_SPARKS) return;
    sparks.push({ ...s, age: 0, trail: [s.x, s.y] });
  };

  const burst = (r: Rocket) => {
    const { x1: x, y1: y, kind, color } = r;
    if (r.press) bang((x / Math.max(1, w)) * 1.6 - 0.8, r.loud, kind === "willow" ? 1 : 0.45, true);
    flashes.push({ x, y, age: 0, r: 26 * scale });
    if (kind === "ring") {
      const n = 48;
      const v = 160 * scale;
      const turn = Math.random() * Math.PI;
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * Math.PI * 2;
        spark({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.62, life: rnd(1.2, 1.5), drag: 2.4, color, width: 2, glitter: false, keep: 8 });
      }
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2, v2 = rnd(20, 60) * scale;
        spark({ x, y, vx: Math.cos(a) * v2, vy: Math.sin(a) * v2, life: rnd(0.6, 1), drag: 3, color: GOLD, width: 1.2, glitter: true, keep: 3 });
      }
      return;
    }
    if (kind === "willow") {
      for (let i = 0; i < 64; i++) {
        const a = Math.random() * Math.PI * 2, v = rnd(110, 175) * scale;
        spark({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(1.9, 2.5), drag: 3.1, color: i % 3 ? GOLD : DEEP, width: 1.6, glitter: true, keep: 12 });
      }
      return;
    }
    const n = 84;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(0.8, 1) * 200 * scale;
      spark({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(1.2, 1.6), drag: 2.4, color, width: 2, glitter: false, keep: 8 });
    }
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(40, 90) * scale;
      spark({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.8, 1.2), drag: 2.5, color: GOLD, width: 1.2, glitter: true, keep: 3 });
    }
  };

  const launch = (x: number, y: number, opts: { loud?: number; press?: boolean; kind?: Kind; color?: string } = {}) => {
    if (rockets.length >= MAX_ROCKETS || still.matches) return;
    const loud = opts.loud ?? 0.85;
    const dur = rnd(0.75, 0.95);
    const x0 = x + rnd(-30, 30) * scale;
    rockets.push({
      x0,
      y0: opts.press ? h + 6 : Math.min(h + 6, band() + 40),
      x1: x,
      y1: y,
      age: 0,
      dur,
      kind: opts.kind ?? pick<Kind>(["peony", "peony", "willow", "ring"]),
      color: opts.color ?? pick(PALETTE.slice(1)),
      loud,
      press: !!opts.press,
    });
    if (opts.press) whistle((x / Math.max(1, w)) * 1.6 - 0.8, dur, loud, true);
    wake();
  };

  const band = () => Math.min(h, w < 640 ? 220 : 340);
  const high = () => rnd(0.28, 0.5) * band();

  const step = (dt: number) => {
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.age += dt;
      const t = Math.min(1, r.age / r.dur);
      const x = r.x0 + (r.x1 - r.x0) * ease(t);
      const y = r.y0 + (r.y1 - r.y0) * ease(t);
      spark({ x, y, vx: rnd(-12, 12), vy: rnd(10, 40), life: rnd(0.25, 0.45), drag: 3, color: GOLD, width: 1.2, glitter: true, keep: 2 });
      if (t >= 1) {
        rockets.splice(i, 1);
        burst(r);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        sparks.splice(i, 1);
        continue;
      }
      const k = Math.exp(-s.drag * dt);
      s.vx *= k;
      s.vy = s.vy * k + GRAVITY * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.trail.push(s.x, s.y);
      if (s.trail.length > s.keep * 2) s.trail.splice(0, 2);
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].age += dt;
      if (flashes[i].age > 0.18) flashes.splice(i, 1);
    }
  };

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const f of flashes) {
      const a = 1 - f.age / 0.18;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, `rgba(255, 214, 120, ${0.55 * a})`);
      g.addColorStop(1, "rgba(255, 214, 120, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of sparks) {
      const left = 1 - s.age / s.life;
      let a = Math.min(1, left * 1.6);
      if (s.glitter) a *= 0.45 + 0.55 * Math.abs(Math.sin(s.age * 38 + s.x));
      a *= Math.max(0, Math.min(1, (h - s.y) / FADE_EDGE));
      if (a <= 0.02) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width * (0.55 + 0.45 * left);
      const tr = s.trail;
      const n = tr.length / 2;
      if (n < 2) {
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + 0.01, s.y);
        ctx.stroke();
        continue;
      }
      for (let j = 1; j < n; j++) {
        ctx.globalAlpha = a * (j / (n - 1)) ** 1.4;
        ctx.beginPath();
        ctx.moveTo(tr[(j - 1) * 2], tr[(j - 1) * 2 + 1]);
        ctx.lineTo(tr[j * 2], tr[j * 2 + 1]);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    for (const r of rockets) {
      const t = Math.min(1, r.age / r.dur);
      const x = r.x0 + (r.x1 - r.x0) * ease(t);
      const y = r.y0 + (r.y1 - r.y0) * ease(t);
      ctx.fillStyle = DEEP;
      ctx.globalAlpha = Math.min(1, t * 6);
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const busy = () => sparks.length > 0 || rockets.length > 0 || flashes.length > 0;
  const frame = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    step(dt);
    draw();
    raf = busy() && visible && !document.hidden ? requestAnimationFrame(frame) : 0;
    if (!raf) last = 0;
    if (!busy()) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  function wake() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }

  const awake = () => visible && !document.hidden && !still.matches && window.scrollY < band() * 0.6;

  const idle = () => {
    later(rnd(6000, 10000), () => {
      if (awake()) launch(rnd(0.1, 0.9) * w, high());
      idle();
    });
  };

  const now = new Date();
  const newYearsDay = now.getMonth() === 0 && now.getDate() === 1;
  const opening = newYearsDay ? [0.15, 0.85, 0.5, 0.32, 0.68] : [0.18, 0.82, 0.5];
  const open = () => {
    opening.forEach((fx, i) =>
      later(250 + i * 330, () => {
        if (awake()) launch(fx * w, high(), { kind: i === 2 ? "willow" : undefined, color: [RED, BLUE, GOLD, RED, BLUE][i] });
      }),
    );
    later(250 + opening.length * 330, idle);
  };
  const root = document.documentElement;
  if (root.hasAttribute(INTRO_ATTR)) window.addEventListener(INTRO_DONE, open, { once: true });
  else open();

  const finale = () => {
    for (let i = 0; i < 16; i++) later(i * 300 + rnd(0, 150), () => launch(rnd(0.08, 0.92) * w, rnd(0.15, 0.45) * h));
  };
  const toMidnight = untilMidnight();
  if (toMidnight > 0 && toMidnight < 6 * 3600 * 1000) later(toMidnight, finale);

  /*
   * The canvas stays click-through, so the page under it keeps every click; the fireworks listen
   * on the window instead and only react, never consume the event.
   */
  let lastSpark = 0;
  const inBand = (e: PointerEvent) => (e.clientY + window.scrollY <= band() - FADE_EDGE * 0.5 ? [e.clientX, e.clientY] : null);
  const onBackground = (e: PointerEvent) => {
    const t = e.target;
    if (!(t instanceof Element) || t.closest(INTERACTIVE) || root.hasAttribute(INTRO_ATTR)) return false;
    for (const n of t.childNodes) if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) return false;
    return true;
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch" || still.matches) return;
    const p = inBand(e);
    if (!p || e.timeStamp - lastSpark < 24) return;
    lastSpark = e.timeStamp;
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(30, 110);
      spark({ x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: rnd(0.25, 0.5), drag: 3.5, color: i ? GOLD : pick([RED, BLUE, DEEP]), width: 1.2, glitter: true, keep: 3 });
    }
    wake();
  };
  const onDown = (e: PointerEvent) => {
    const touch = e.pointerType === "touch";
    if (!touch) prime();
    if (still.matches || e.button > 0 || !onBackground(e)) return;
    if (touch) prime();
    launch(e.clientX, e.clientY, { press: true });
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    wake();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(() => {
    fit();
    wake();
  });
  ro.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", unlock, { passive: true });
  window.addEventListener("keydown", prime, { passive: true });
  canvas.dataset.live = "";

  return () => {
    cancelAnimationFrame(raf);
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointerup", unlock);
    window.removeEventListener("keydown", prime);
    window.removeEventListener(INTRO_DONE, open);
    delete canvas.dataset.live;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}

export function AnoNovoFireworks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const root = document.documentElement;
    if (!canvas) return;
    let stop: (() => void) | null = null;
    const sync = () => {
      const on = root.getAttribute("data-holiday") === HOLIDAY;
      if (on && !stop) stop = start(canvas);
      if (!on && stop) {
        stop();
        stop = null;
      }
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["data-holiday"] });
    return () => {
      mo.disconnect();
      stop?.();
    };
  }, []);

  return <canvas ref={ref} className="ny-fireworks" aria-hidden="true" />;
}
