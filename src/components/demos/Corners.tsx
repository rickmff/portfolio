"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n/client";

type Mode = "same" | "calc";

const COPY = {
  en: {
    mode: "Inner radius",
    guides: "Show the corner circles",
    pad: "Padding",
    tabs: ["Day", "Week", "Month"],
    search: "Search",
  },
  pt: {
    mode: "Raio de dentro",
    guides: "Mostrar os círculos dos cantos",
    pad: "Padding",
    tabs: ["Dia", "Semana", "Mês"],
    search: "Buscar",
  },
} as const;

const LABEL: Record<Mode, string> = { same: "r = R", calc: "r = R − p" };

const useCopy = () => COPY[useLocale()];

const inner = (mode: Mode, R: number, p: number) => (mode === "same" ? R : Math.max(0, R - p));

const vars = (R: number, p: number, r: number) =>
  ({ "--R": `${R}px`, "--p": `${p}px`, "--r": `${r}px` }) as React.CSSProperties;

function Switch({ label, value, onChange }: { label: string; value: Mode; onChange: (v: Mode) => void }) {
  return (
    <div className="view-toggle demo-switch demo-mono" role="group" aria-label={label}>
      {(["same", "calc"] as Mode[]).map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}>
          {LABEL[o]}
        </button>
      ))}
    </div>
  );
}

const CircleIcon = ({ on }: { on: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" strokeDasharray={on ? "none" : "2.5 3"} />
    <circle cx="12" cy="12" r="4" />
  </svg>
);

const GuideToggle = ({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) => (
  <button type="button" className="demo-btn demo-icon-btn" aria-pressed={on} aria-label={label} title={label} onClick={onToggle}>
    <CircleIcon on={on} />
  </button>
);

function Card({ R, p, r, guides }: { R: number; p: number; r: number; guides: boolean }) {
  return (
    <div className={`demo-corner${guides ? " show-guides" : ""}`} style={vars(R, p, r)}>
      <div className="demo-corner-in" />
      <span className="demo-corner-ring is-outer" aria-hidden="true" />
      <span className="demo-corner-ring is-inner" aria-hidden="true" />
    </div>
  );
}

export function CornerPair() {
  const c = useCopy();
  const [guides, setGuides] = useState(false);
  const R = 28;
  const p = 14;
  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <GuideToggle on={guides} label={c.guides} onToggle={() => setGuides((g) => !g)} />
      </div>
      <div className="demo-lanes">
        {(["same", "calc"] as Mode[]).map((m) => (
          <div key={m} className="demo-lane-wrap">
            <span className="demo-label demo-corner-label">{LABEL[m]}</span>
            <Card R={R} p={p} r={inner(m, R, p)} guides={guides} />
          </div>
        ))}
      </div>
    </figure>
  );
}

export function CornerSlider() {
  const c = useCopy();
  const [mode, setMode] = useState<Mode>("same");
  const [p, setP] = useState(16);
  const R = 32;
  const r = inner(mode, R, p);
  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <Switch label={c.mode} value={mode} onChange={setMode} />
      </div>
      <div className="demo-corner-stage">
        <Card R={R} p={p} r={r} guides />
      </div>
      <div className="demo-corner-controls">
        <input
          type="range"
          className="demo-range"
          min={0}
          max={40}
          step={1}
          value={p}
          aria-label={c.pad}
          onChange={(e) => setP(Number(e.target.value))}
        />
        <output className="demo-corner-math is-tabular">
          <span>R {R}</span>
          <span>p {String(p).padStart(2, " ")}</span>
          <span>r {String(r).padStart(2, " ")}</span>
        </output>
      </div>
    </figure>
  );
}

export function CornerUi() {
  const c = useCopy();
  const [mode, setMode] = useState<Mode>("same");
  const [tab, setTab] = useState(1);
  const r = (R: number, p: number) => inner(mode, R, p);
  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <Switch label={c.mode} value={mode} onChange={setMode} />
      </div>
      <div className="demo-corner-ui">
        <div className="demo-ui-card" style={vars(30, 12, r(30, 12))}>
          <div className="demo-ui-img" />
          <div className="demo-ui-lines">
            <span />
            <span />
          </div>
        </div>
        <div className="demo-ui-stack">
          <div className="demo-ui-tabs" role="group" style={vars(20, 6, r(20, 6))}>
            {c.tabs.map((t, i) => (
              <button key={t} type="button" aria-pressed={tab === i} tabIndex={-1} onClick={() => setTab(i)}>
                {t}
              </button>
            ))}
          </div>
          <div className="demo-ui-search" style={vars(24, 6, r(24, 6))}>
            <span className="demo-ui-field">{c.search}</span>
            <span className="demo-ui-go" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </figure>
  );
}
