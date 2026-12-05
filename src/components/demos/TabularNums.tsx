"use client";

import { useEffect, useRef, useState } from "react";
import { useDict, useLocale } from "@/lib/i18n/client";

type Figures = "proportional" | "tabular";
const FIGURES: Figures[] = ["proportional", "tabular"];

const COPY = {
  en: {
    proportional: "Proportional",
    tabular: "Tabular",
    left: "Left",
    right: "Right",
    figures: "Figures",
    align: "Alignment",
    digitsCaption: "Each box is the space the font gives the digit. Point at one to compare.",
    play: "Play",
    pause: "Pause",
    reset: "Reset",
    tableCaption: "A month of made-up expenses. Switch the figures and the alignment.",
    item: "Item",
    amount: "Amount",
    change: "vs last month",
    rows: ["Rent", "Groceries", "Software", "Electricity", "Gym", "Internet"],
    sentence: ["In ", "2011", " I ran ", "111", " km in ", "11", " days."],
    inlineCaption: "In a sentence, tabular 1s leave gaps. Proportional reads better here.",
    mono: "Monospace",
    font: "Font",
    plan: "Pro plan",
    perMonth: "/month",
    monoCaption: "Same price. Mono fixes the widths but changes the whole voice.",
  },
  pt: {
    proportional: "Proporcional",
    tabular: "Tabular",
    left: "Esquerda",
    right: "Direita",
    figures: "Algarismos",
    align: "Alinhamento",
    digitsCaption: "Cada caixa é o espaço que a fonte dá ao algarismo. Aponte um para comparar.",
    play: "Iniciar",
    pause: "Pausar",
    reset: "Zerar",
    tableCaption: "Um mês de despesas inventadas. Troque os algarismos e o alinhamento.",
    item: "Item",
    amount: "Valor",
    change: "vs mês passado",
    rows: ["Aluguel", "Mercado", "Software", "Luz", "Academia", "Internet"],
    sentence: ["Em ", "2011", " corri ", "111", " km em ", "11", " dias."],
    inlineCaption: "Em frase, o 1 tabular deixa buraco. Aqui o proporcional lê melhor.",
    mono: "Monoespaçada",
    font: "Fonte",
    plan: "Plano Pro",
    perMonth: "/mês",
    monoCaption: "Mesmo preço. A mono acerta as larguras, mas muda a cara de tudo.",
  },
} as const;

const useCopy = () => COPY[useLocale()];

function Switch<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="view-toggle demo-switch" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const DIGITS = "0123456789".split("");

export function TabularDigits() {
  const c = useCopy();
  const [hover, setHover] = useState<string | null>(null);
  return (
    <figure className="demo-box">
      <div className="demo-rows" onPointerLeave={() => setHover(null)}>
        {FIGURES.map((f) => (
          <div key={f} className="demo-row">
            <span className="eyebrow demo-label">{c[f]}</span>
            <span className={`demo-digits is-${f}`}>
              {DIGITS.map((d) => (
                <span
                  key={d}
                  className={hover === d ? "is-hover" : undefined}
                  onPointerEnter={() => setHover(d)}
                >
                  {d}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <figcaption>{c.digitsCaption}</figcaption>
    </figure>
  );
}

const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const PlayIcon = () => (
  <Icon>
    <path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor" />
  </Icon>
);
const PauseIcon = () => (
  <Icon>
    <path d="M8 5v14M16 5v14" strokeWidth="2.6" />
  </Icon>
);
const ResetIcon = () => (
  <Icon>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </Icon>
);

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function TabularTimer() {
  const c = useCopy();
  const t = useDict();
  const box = useRef<HTMLElement>(null);
  const [ms, setMs] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reducedMotion()) setPlaying(false);
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      setMs((m) => m + (now - last));
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, visible]);

  const sep = new Intl.NumberFormat(t.intl).format(1.5).charAt(1);
  const time = ((Math.floor(ms / 370) * 0.37) % 100).toFixed(2).padStart(5, "0").replace(".", sep);

  return (
    <figure className="demo-box" ref={box}>
      <div className="demo-bar">
        <button
          type="button"
          className="demo-btn demo-icon-btn"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? c.pause : c.play}
          title={playing ? c.pause : c.play}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button type="button" className="demo-btn demo-icon-btn" onClick={() => setMs(0)} aria-label={c.reset} title={c.reset}>
          <ResetIcon />
        </button>
      </div>
      <div className="demo-rows" aria-hidden="true">
        {FIGURES.map((f) => (
          <div key={f} className="demo-row">
            <span className="eyebrow demo-label">{c[f]}</span>
            <span className="demo-timer">
              <span className={`demo-time is-${f}`}>
                {time.split("").map((ch, i) => (
                  <span key={`${i}-${ch}`} className="demo-roll">
                    {ch}
                  </span>
                ))}
              </span>
              <span className="demo-edge" />
            </span>
          </div>
        ))}
      </div>
    </figure>
  );
}

const ROWS = [
  { amount: 1150, change: 0.025 },
  { amount: 311.48, change: 0.0412 },
  { amount: 118.76, change: -0.1147 },
  { amount: 71.15, change: -0.0318 },
  { amount: 44, change: 0.011 },
  { amount: 39.99, change: -0.0071 },
];

export function TabularTable() {
  const c = useCopy();
  const t = useDict();
  const [figures, setFigures] = useState<Figures>("proportional");
  const [align, setAlign] = useState<"left" | "right">("left");
  const money = new Intl.NumberFormat(t.intl, { style: "currency", currency: "EUR" });
  const pct = new Intl.NumberFormat(t.intl, {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  });
  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <Switch
          label={c.figures}
          value={figures}
          onChange={setFigures}
          options={FIGURES.map((f) => ({ id: f, label: c[f] }))}
        />
        <Switch
          label={c.align}
          value={align}
          onChange={setAlign}
          options={[
            { id: "left", label: c.left },
            { id: "right", label: c.right },
          ]}
        />
      </div>
      <table className={`demo-table is-${figures} align-${align}`}>
        <thead>
          <tr>
            <th scope="col">{c.item}</th>
            <th scope="col" className="num">{c.amount}</th>
            <th scope="col" className="num">{c.change}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r, i) => (
            <tr key={c.rows[i]}>
              <th scope="row">{c.rows[i]}</th>
              <td className="num">{money.format(r.amount)}</td>
              <td className={`num ${r.change < 0 ? "is-down" : "is-up"}`}>{pct.format(r.change)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>{c.tableCaption}</figcaption>
    </figure>
  );
}

export function TabularInline() {
  const c = useCopy();
  const [figures, setFigures] = useState<Figures>("tabular");
  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <Switch
          label={c.figures}
          value={figures}
          onChange={setFigures}
          options={FIGURES.map((f) => ({ id: f, label: c[f] }))}
        />
      </div>
      <p className={`demo-sentence is-${figures}`}>
        {c.sentence.map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}
      </p>
      <figcaption>{c.inlineCaption}</figcaption>
    </figure>
  );
}

export function TabularMono() {
  const c = useCopy();
  const t = useDict();
  const [font, setFont] = useState<"tabular" | "mono">("tabular");
  const [cents, setCents] = useState(124000);
  useEffect(() => {
    if (reducedMotion()) return;
    const id = setInterval(() => setCents((v) => 100000 + ((v * 7 + 1311) % 90000)), 900);
    return () => clearInterval(id);
  }, []);
  const money = new Intl.NumberFormat(t.intl, { style: "currency", currency: "EUR" });
  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <Switch
          label={c.font}
          value={font}
          onChange={setFont}
          options={[
            { id: "tabular", label: c.tabular },
            { id: "mono", label: c.mono },
          ]}
        />
      </div>
      <div className="demo-card">
        <span className="demo-card-title">{c.plan}</span>
        <span className={`demo-card-price is-tabular${font === "mono" ? " is-mono" : ""}`}>
          {money.format(cents / 100)}
          <small>{c.perMonth}</small>
        </span>
      </div>
      <figcaption>{c.monoCaption}</figcaption>
    </figure>
  );
}
