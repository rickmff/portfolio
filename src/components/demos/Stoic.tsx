"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n/client";

const COPY = {
  en: {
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

const STEP_MS = 2200;

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView] as const;
}

export function StoicControl() {
  const c = useCopy();
  const count = c.pairs.length;
  const [ref, inView] = useInView<HTMLDivElement>();
  const [step, setStep] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!inView || still) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % (count + 2)), STEP_MS);
    return () => window.clearInterval(id);
  }, [inView, still, count]);

  const claimed = still ? count : Math.min(step, count);
  const last = still ? count - 1 : step === 0 ? null : Math.min(step, count) - 1;

  return (
    <figure className="demo-box">
      <div ref={ref} className="demo-stoic" aria-hidden="true">
        <div className="demo-stoic-ring" />
        <div className={`demo-stoic-core${claimed > 0 ? " is-on" : ""}`} />
        {c.pairs.map(([outside], i) => {
          const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
          const cx = Math.cos(angle);
          const cy = Math.sin(angle);
          const side = Math.abs(cx) < 0.3 ? (cy < 0 ? "top" : "bottom") : cx > 0 ? "right" : "left";
          const pos = { "--cx": cx.toFixed(4), "--cy": cy.toFixed(4) } as React.CSSProperties;
          return (
            <div key={outside} className={`demo-stoic-item${i < claimed ? " is-in" : ""}`} data-side={side} style={pos}>
              <span className="demo-stoic-dot" />
              <span className="demo-stoic-label">{outside}</span>
            </div>
          );
        })}
        <div className="demo-stoic-center">
          {c.pairs.map(([, inside], i) => (
            <span key={inside} className={`demo-stoic-mine${last === i ? " is-shown" : ""}`}>
              {inside}
            </span>
          ))}
        </div>
      </div>
      <ul className="sr-only">
        {c.pairs.map(([outside, inside]) => (
          <li key={outside}>
            {outside} → {inside}
          </li>
        ))}
      </ul>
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
