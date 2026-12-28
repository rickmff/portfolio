"use client";

import { useEffect, useRef } from "react";
import { HOLIDAY, INTRO_ATTR, INTRO_DONE, INTRO_SEEN_KEY, nextYear } from "./config";

/*
 * The opening: on the first page of a visit the page stays covered while one rocket climbs from
 * the bottom of the screen and bursts into the year that is coming ("2027"), written in gold
 * sparks. The year holds for a moment and twinkles, then the sparks fall away as the cover fades
 * and the page shows; the fireworks over the header start after that (INTRO_DONE). About 2.8 s.
 *
 * The gate decides before paint (<html data-ny-intro>), so the page never flashes under it. It is
 * silent: browsers allow no sound before the visitor has clicked. A click, tap or key skips it. If
 * the script never runs, motion.css clears the cover after a few seconds on its own. Once seen, it
 * stays off for the rest of the browser session.
 */

type Dot = { tx: number; ty: number; dx: number; dy: number; r0: number; color: string; seed: number; trail: number[] };

const CLIMB = 0.6;
const FORM = 0.85;
const HOLD = 0.75;
const FALL = 0.7;

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

function targets(text: string, w: number, h: number, font: string) {
  const size = Math.min(w * 0.36, h * 0.3, 260);
  const off = document.createElement("canvas");
  off.width = Math.ceil(size * text.length * 0.75);
  off.height = Math.ceil(size * 1.2);
  const g = off.getContext("2d");
  if (!g) return { pts: [] as [number, number][], size };
  g.font = `600 ${size}px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, off.width / 2, off.height / 2);
  const data = g.getImageData(0, 0, off.width, off.height).data;
  const step = Math.max(4, Math.round(size / 42));
  const pts: [number, number][] = [];
  for (let y = 0; y < off.height; y += step) {
    for (let x = (y / step) % 2 ? step / 2 : 0; x < off.width; x += step) {
      if (data[(Math.floor(y) * off.width + Math.floor(x)) * 4 + 3] > 140) pts.push([x - off.width / 2, y - off.height / 2]);
    }
  }
  return { pts, size };
}

function play(cover: HTMLElement, canvas: HTMLCanvasElement, done: () => void) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    done();
    return () => {};
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const css = getComputedStyle(cover);
  const tone = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
  const GOLD = tone("--ny-gold", "#c9962b"), DEEP = tone("--ny-gold-deep", "#a8741a");
  const RED = tone("--accent", "#e5484d"), BLUE = tone("--ny-blue", "#3d5fd1");
  const font = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";

  const cx = w / 2, cy = h * 0.46;
  const { pts, size } = targets(String(nextYear()), w, h, font);
  const keep = pts.length > 1400 ? pts.filter((_, i) => i % Math.ceil(pts.length / 1400) === 0) : pts;
  const dots: Dot[] = keep.map(([x, y]) => {
    const a = Math.random() * Math.PI * 2;
    const roll = Math.random();
    return {
      tx: cx + x,
      ty: cy + y,
      dx: Math.cos(a),
      dy: Math.sin(a),
      r0: (0.35 + Math.random() * 0.75) * size * 0.9,
      color: roll < 0.72 ? GOLD : roll < 0.86 ? DEEP : roll < 0.94 ? RED : BLUE,
      seed: Math.random() * 100,
      trail: [],
    };
  });
  const climb: { x: number; y: number; vx: number; vy: number; age: number; life: number }[] = [];

  let raf = 0, last = 0, t = 0, leaving = false, finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    done();
  };
  const leave = () => {
    if (leaving) return;
    leaving = true;
    cover.classList.add("is-out");
    window.setTimeout(finish, 650);
  };

  const frame = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    t += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";

    if (t < CLIMB) {
      const k = easeOut(t / CLIMB);
      const x = cx + Math.sin(t * 9) * 2, y = h + 8 + (cy - h - 8) * k;
      for (let i = 0; i < 2; i++) climb.push({ x, y, vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 40, age: 0, life: 0.3 + Math.random() * 0.25 });
      ctx.fillStyle = DEEP;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = climb.length - 1; i >= 0; i--) {
      const s = climb[i];
      s.age += dt;
      if (s.age > s.life) {
        climb.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = (1 - s.age / s.life) * (0.5 + 0.5 * Math.abs(Math.sin(s.age * 40)));
      ctx.fillStyle = GOLD;
      ctx.fillRect(s.x - 0.8, s.y - 0.8, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;

    const b = t - CLIMB;
    if (b >= 0) {
      if (b < 0.2) {
        const a = 1 - b / 0.2;
        const r = size * 0.5;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(255, 214, 120, ${0.6 * a})`);
        g.addColorStop(1, "rgba(255, 214, 120, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      const fall = Math.max(0, b - FORM - HOLD);
      const fade = 1 - clamp01(fall / FALL);
      const out = easeOut(clamp01(b / 0.28));
      const home = smooth(clamp01((b - 0.12) / (FORM - 0.12)));
      for (const d of dots) {
        const ex = cx + d.dx * d.r0 * out, ey = cy + d.dy * d.r0 * out;
        const x = ex + (d.tx - ex) * home;
        const y = ey + (d.ty - ey) * home + 0.5 * 320 * fall * fall + d.seed * 0.2 * fall * 10;
        d.trail.push(x, y);
        if (d.trail.length > 8) d.trail.splice(0, 2);
        const tw = b > FORM ? 0.55 + 0.45 * Math.abs(Math.sin(b * 6 + d.seed)) : 1;
        const a = fade * tw;
        if (a <= 0.02) continue;
        ctx.strokeStyle = d.color;
        ctx.lineWidth = home > 0.95 ? 2.8 : 1.8;
        const tr = d.trail, n = tr.length / 2;
        for (let j = 1; j < n; j++) {
          ctx.globalAlpha = a * (j / (n - 1));
          ctx.beginPath();
          ctx.moveTo(tr[(j - 1) * 2], tr[(j - 1) * 2 + 1]);
          ctx.lineTo(tr[j * 2] + 0.01, tr[j * 2 + 1]);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (fall > 0.05) leave();
      if (fall >= FALL) {
        finish();
        return;
      }
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  cover.addEventListener("pointerdown", leave);
  window.addEventListener("keydown", leave);
  return () => {
    cancelAnimationFrame(raf);
    cover.removeEventListener("pointerdown", leave);
    window.removeEventListener("keydown", leave);
  };
}

export function AnoNovoIntro() {
  const cover = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = cover.current, cv = canvas.current;
    if (!el || !cv || !root.hasAttribute(INTRO_ATTR)) return;
    const end = () => {
      try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
      } catch {}
      root.removeAttribute(INTRO_ATTR);
      window.dispatchEvent(new Event(INTRO_DONE));
    };
    if (root.getAttribute("data-holiday") !== HOLIDAY) {
      end();
      return;
    }
    const stop = play(el, cv, end);
    return stop;
  }, []);

  return (
    <div ref={cover} className="ny-intro" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
