"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n/client";

const COPY = {
  en: {
    reset: "Start over",
    pairs: [
      ["What people think", "My work"],
      ["Wi-Fi goes down", "Have a backup"],
      ["A client leaves", "How I answer"],
      ["Immigration paperwork", "Sort papers early"],
      ["Missing home", "Call my family"],
      ["The tech market", "What I learn"],
    ],
    age: "Age",
    weeks: "weeks left",
  },
  pt: {
    reset: "Recomeçar",
    pairs: [
      ["O que pensam de mim", "Meu trabalho"],
      ["A internet cai", "Ter um plano B"],
      ["Um cliente some", "Como eu respondo"],
      ["A papelada da imigração", "Separar os papéis cedo"],
      ["Saudade de casa", "Ligar para a família"],
      ["Mercado de tech", "O que eu aprendo"],
    ],
    age: "Idade",
    weeks: "semanas pela frente",
  },
} as const;

const useCopy = () => COPY[useLocale()];

const ResetIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
  </svg>
);

export function StoicControl() {
  const c = useCopy();
  const [split, setSplit] = useState<boolean[]>(() => c.pairs.map(() => false));
  const [last, setLast] = useState<number | null>(null);
  const count = c.pairs.length;
  const any = split.some(Boolean);

  const toggle = (i: number) => {
    setSplit((s) => s.map((v, j) => (j === i ? !v : v)));
    setLast(split[i] ? null : i);
  };

  return (
    <figure className="demo-box demo-stoic-box">
      <div className="demo-bar">
        <button
          type="button"
          className="demo-btn demo-icon-btn"
          aria-label={c.reset}
          title={c.reset}
          disabled={!any}
          onClick={() => {
            setSplit(c.pairs.map(() => false));
            setLast(null);
          }}
        >
          <ResetIcon />
        </button>
      </div>
      <div className="demo-stoic">
        <div className="demo-stoic-ring" aria-hidden="true" />
        <div className={`demo-stoic-core${any ? " is-on" : ""}`} aria-hidden="true" />
        {c.pairs.map(([outside], i) => {
          const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
          const cx = Math.cos(angle);
          const cy = Math.sin(angle);
          const side = Math.abs(cx) < 0.3 ? (cy < 0 ? "top" : "bottom") : cx > 0 ? "right" : "left";
          const pos = { "--cx": cx.toFixed(4), "--cy": cy.toFixed(4) } as React.CSSProperties;
          return (
            <div key={outside} className={`demo-stoic-item${split[i] ? " is-in" : ""}`} data-side={side} style={pos}>
              <span className="demo-stoic-dot" aria-hidden="true" />
              <button type="button" className="demo-stoic-label" aria-pressed={split[i]} onClick={() => toggle(i)}>
                {outside}
              </button>
            </div>
          );
        })}
        <div className="demo-stoic-center" aria-live="polite">
          {c.pairs.map(([, inside], i) => (
            <span key={inside} className={`demo-stoic-mine${last === i ? " is-shown" : ""}`}>
              {inside}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

const YEARS = 80;
const WEEKS = 52;

export function StoicWeeks() {
  const locale = useLocale();
  const c = COPY[locale];
  const [age, setAge] = useState(30);
  const left = (YEARS - age) * WEEKS;

  return (
    <figure className="demo-box">
      <div className="demo-weeks" aria-hidden="true">
        {Array.from({ length: YEARS }, (_, y) => (
          <span key={y} className={`demo-weeks-row${y < age ? " is-gone" : ""}`} style={{ transitionDelay: `${Math.abs(y - age) * 12}ms` }} />
        ))}
      </div>
      <div className="demo-corner-controls demo-weeks-controls">
        <input
          type="range"
          className="demo-range"
          min={0}
          max={YEARS}
          step={1}
          value={age}
          aria-label={c.age}
          onChange={(e) => setAge(Number(e.target.value))}
        />
        <output className="demo-corner-math is-tabular">
          <span>{String(age).padStart(2, " ")}</span>
          <span>
            {left.toLocaleString(locale === "pt" ? "pt-BR" : "en-US")} {c.weeks}
          </span>
        </output>
      </div>
    </figure>
  );
}
