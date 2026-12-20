"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n/client";

const COPY = {
  en: {
    pick: "Which one is random?",
    shuffle: "New sequences",
    scale: "Time scale",
    scales: ["year", "quarter", "month", "day", "hour", "minute", "second"],
    up: "up",
    play: "Play",
    replay: "Play again",
    year: "year",
    managers: "fund managers flipping coins",
  },
  pt: {
    pick: "Qual é aleatória?",
    shuffle: "Novas sequências",
    scale: "Escala de tempo",
    scales: ["ano", "trimestre", "mês", "dia", "hora", "minuto", "segundo"],
    up: "no azul",
    play: "Rodar",
    replay: "Rodar de novo",
    year: "ano",
    managers: "gestores jogando moeda",
  },
} as const;

const useCopy = () => COPY[useLocale()];

const longestRun = (s: number[]) => {
  let best = { start: 0, len: 1 };
  let start = 0;
  for (let i = 1; i <= s.length; i++) {
    if (i === s.length || s[i] !== s[i - 1]) {
      if (i - start > best.len) best = { start, len: i - start };
      start = i;
    }
  }
  return best;
};

const FLIPS = 32;

const realFlips = () => {
  for (;;) {
    const s = Array.from({ length: FLIPS }, () => (Math.random() < 0.5 ? 1 : 0));
    if (longestRun(s).len >= 5) return s;
  }
};

const humanFlips = () => {
  for (;;) {
    const s = [Math.random() < 0.5 ? 1 : 0];
    let run = 1;
    while (s.length < FLIPS) {
      const switches = run >= 3 || Math.random() < 0.68;
      const next = switches ? 1 - s[s.length - 1] : s[s.length - 1];
      run = next === s[s.length - 1] ? run + 1 : 1;
      s.push(next);
    }
    const ones = s.reduce((a, b) => a + b, 0);
    if (Math.abs(ones - FLIPS / 2) <= 2) return s;
  }
};

const deal = () => {
  const realFirst = Math.random() < 0.5;
  const real = realFlips();
  const fake = humanFlips();
  return { rows: realFirst ? [real, fake] : [fake, real], realIndex: realFirst ? 0 : 1 };
};

const ShuffleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
  </svg>
);

const DiceIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <circle cx="9" cy="9" r="1" fill="currentColor" />
    <circle cx="15" cy="15" r="1" fill="currentColor" />
    <circle cx="15" cy="9" r="1" fill="currentColor" />
    <circle cx="9" cy="15" r="1" fill="currentColor" />
  </svg>
);

const PenIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
  </svg>
);

const PlayIcon = ({ again }: { again: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {again ? <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" /> : <path d="M7 5v14l12-7L7 5Z" />}
  </svg>
);

export function LuckStreaks() {
  const c = useCopy();
  const [game, setGame] = useState<ReturnType<typeof deal> | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => setGame(deal()), []);

  const reshuffle = () => {
    setPicked(null);
    setGame(deal());
  };

  const runs = useMemo(() => game?.rows.map(longestRun) ?? [], [game]);
  const revealed = picked !== null;

  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <button type="button" className="demo-btn demo-icon-btn" aria-label={c.shuffle} title={c.shuffle} onClick={reshuffle}>
          <ShuffleIcon />
        </button>
      </div>
      <div className="demo-flips" role="group" aria-label={c.pick}>
        {(game?.rows ?? [[], []]).map((row, i) => {
          const isReal = game?.realIndex === i;
          const run = runs[i];
          const state = !revealed ? "" : isReal ? " is-real" : " is-fake";
          const chosen = picked === i ? " is-picked" : "";
          return (
            <button
              key={i}
              type="button"
              className={`demo-flip-row${state}${chosen}`}
              aria-pressed={picked === i}
              disabled={revealed}
              onClick={() => setPicked(i)}
            >
              <span className="demo-flip-key">{i === 0 ? "A" : "B"}</span>
              <span className="demo-flip-cells">
                {row.map((v, j) => {
                  const inRun = revealed && run && j >= run.start && j < run.start + run.len;
                  return (
                    <span
                      key={j}
                      className={`demo-flip${v ? " is-heads" : ""}${inRun ? " is-run" : ""}`}
                      style={{ transitionDelay: `${(j - (run?.start ?? 0)) * 60}ms` }}
                    />
                  );
                })}
              </span>
              <span className="demo-flip-icon" aria-hidden={!revealed}>
                {revealed && (isReal ? <DiceIcon /> : <PenIcon />)}
              </span>
            </button>
          );
        })}
      </div>
    </figure>
  );
}

const MU = 0.15;
const SIGMA = 0.1;
const SECONDS_IN_YEAR = 365 * 24 * 3600;
const SCALE_YEARS = [1, 1 / 4, 1 / 12, 1 / 365, 1 / (365 * 24), 1 / (365 * 24 * 60), 1 / SECONDS_IN_YEAR];
const BARS = 48;

const normalCdf = (z: number) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
};

const gaussian = (seed: number) => {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
};

export function LuckDentist() {
  const c = useCopy();
  const [step, setStep] = useState(0);
  const noise = useMemo(() => {
    const g = gaussian(20261220);
    return Array.from({ length: BARS }, () => g());
  }, []);

  const t = SCALE_YEARS[step];
  const drift = (MU * Math.sqrt(t)) / SIGMA;
  const share = normalCdf(drift) * 100;
  const digits = step >= 4 ? 2 : 0;

  return (
    <figure className="demo-box">
      <div className="demo-dentist" aria-hidden="true">
        {noise.map((n, i) => {
          const z = Math.max(-2.6, Math.min(2.6, n + drift));
          const h = Math.round(Math.max(4, Math.abs(z) * 30));
          return (
            <span key={i} className={`demo-dentist-bar${z < 0 ? " is-down" : ""}`} style={{ height: `${h}px`, translate: `0px ${z < 0 ? h / 2 : -h / 2}px` }} />
          );
        })}
      </div>
      <div className="demo-corner-controls demo-dentist-controls">
        <input
          type="range"
          className="demo-range"
          min={0}
          max={SCALE_YEARS.length - 1}
          step={1}
          value={step}
          aria-label={c.scale}
          aria-valuetext={c.scales[step]}
          onChange={(e) => setStep(Number(e.target.value))}
        />
        <output className="demo-corner-math is-tabular">
          <span>1 {c.scales[step]}</span>
          <span>{share.toFixed(digits)}%</span>
        </output>
      </div>
    </figure>
  );
}

const SIDE = 64;
const MANAGERS = SIDE * SIDE;
const YEARS = 10;

export function LuckManagers() {
  const locale = useLocale();
  const c = COPY[locale];
  const fmt = (n: number) => n.toLocaleString(locale === "pt" ? "pt-BR" : "en-US");
  const canvas = useRef<HTMLCanvasElement>(null);
  const [year, setYear] = useState(0);
  const [alive, setAlive] = useState(MANAGERS);
  const [running, setRunning] = useState(false);
  const died = useRef<Int8Array>(new Int8Array(MANAGERS).fill(-1));
  const fade = useRef<Float32Array>(new Float32Array(MANAGERS).fill(1));
  const frame = useRef(0);

  const draw = useCallback((done: boolean) => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const css = getComputedStyle(el);
    const ink = css.getPropertyValue("--ink").trim() || "#111";
    const accent = css.getPropertyValue("--accent").trim() || "#e5484d";
    const size = el.clientWidth;
    const dpr = window.devicePixelRatio || 1;
    if (el.width !== Math.round(size * dpr)) {
      el.width = Math.round(size * dpr);
      el.height = Math.round(size * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const cell = size / SIDE;
    const r = cell * 0.3;
    for (let i = 0; i < MANAGERS; i++) {
      const x = (i % SIDE) * cell + cell / 2;
      const y = Math.floor(i / SIDE) * cell + cell / 2;
      const survivor = died.current[i] === -1;
      const a = survivor ? 1 : 0.08 + 0.6 * fade.current[i];
      ctx.globalAlpha = a;
      ctx.fillStyle = survivor && done ? accent : ink;
      ctx.beginPath();
      ctx.arc(x, y, survivor && done ? r * 1.9 : r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, []);

  useEffect(() => {
    draw(false);
    const onResize = () => draw(year === YEARS);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [draw, year]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const play = () => {
    cancelAnimationFrame(frame.current);
    died.current.fill(-1);
    fade.current.fill(1);
    setYear(0);
    setAlive(MANAGERS);
    setRunning(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const perYear = reduced ? 0 : 900;
    let y = 0;
    let yearStart = performance.now();
    const tick = (now: number) => {
      if (y < YEARS && now - yearStart >= perYear) {
        y += 1;
        yearStart = now;
        let left = 0;
        for (let i = 0; i < MANAGERS; i++) {
          if (died.current[i] !== -1) continue;
          if (Math.random() < 0.5) died.current[i] = y;
          else left += 1;
        }
        setYear(y);
        setAlive(left);
      }
      const k = perYear ? Math.min(1, (now - yearStart) / perYear) : 1;
      for (let i = 0; i < MANAGERS; i++) {
        if (died.current[i] === y) fade.current[i] = 1 - k;
        else if (died.current[i] !== -1) fade.current[i] = 0;
      }
      const done = y >= YEARS && k >= 1;
      draw(done);
      if (done) {
        setRunning(false);
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const label = year === 0 ? c.play : c.replay;

  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <button type="button" className="demo-btn demo-icon-btn" aria-label={label} title={label} disabled={running} onClick={play}>
          <PlayIcon again={year > 0} />
        </button>
      </div>
      <canvas ref={canvas} className="demo-managers" role="img" aria-label={`${fmt(MANAGERS)} ${c.managers}`} />
      <output className="demo-corner-math demo-managers-count is-tabular">
        <span>
          {c.year} {String(year).padStart(2, " ")}
        </span>
        <span>
          {fmt(alive)} / {fmt(MANAGERS)}
        </span>
      </output>
    </figure>
  );
}
