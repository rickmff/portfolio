"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n/client";

type Mode = "gap" | "before" | "padding";

const COPY = {
  en: {
    links: ["Home", "Work", "Books", "Blog", "About"],
    mode: "Spacing",
    hits: "Show hit areas",
  },
  pt: {
    links: ["Início", "Projetos", "Livros", "Blog", "Sobre"],
    mode: "Espaçamento",
    hits: "Mostrar área clicável",
  },
} as const;

const LABEL: Record<Mode, string> = { gap: "gap", before: "::before", padding: "padding" };

const useCopy = () => COPY[useLocale()];

function Switch({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Mode;
  options: Mode[];
  onChange: (v: Mode) => void;
}) {
  return (
    <div className="view-toggle demo-switch demo-mono" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}>
          {LABEL[o]}
        </button>
      ))}
    </div>
  );
}

const EyeIcon = ({ open }: { open: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
    {!open && <path d="M4 4l16 16" />}
  </svg>
);

const EyeToggle = ({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) => (
  <button type="button" className="demo-btn demo-icon-btn" aria-pressed={on} aria-label={label} title={label} onClick={onToggle}>
    <EyeIcon open={on} />
  </button>
);

const Pointer = () => (
  <svg className="demo-ghost" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 2.5v17.2l4.6-4.4 2.9 6.6 2.6-1.1-2.9-6.5H19L5 2.5Z" fill="var(--ink)" stroke="var(--bg)" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

function Nav({
  mode,
  row = false,
  hot = -1,
  hits = false,
  flash = -1,
}: {
  mode: Mode;
  row?: boolean;
  hot?: number;
  hits?: boolean;
  flash?: number;
}) {
  const c = useCopy();
  const cls = ["demo-nav", `is-${mode}`, row && "is-row", hits && "show-hits"].filter(Boolean).join(" ");
  return (
    <ul className={cls}>
      {c.links.map((l, i) => (
        <li key={l}>
          <a
            href="#"
            tabIndex={-1}
            onClick={(e) => e.preventDefault()}
            className={[i === hot && "is-hot", i === flash && "is-flash"].filter(Boolean).join(" ") || undefined}
          >
            {l}
          </a>
        </li>
      ))}
    </ul>
  );
}

function useGhost(count: number) {
  const box = useRef<HTMLElement>(null);
  const [hot, setHot] = useState<number[]>(() => Array(count).fill(-1));
  const [user, setUser] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || !visible || user) {
      setHot(Array(count).fill(-1));
      return;
    }
    let frame = 0;
    const tick = () => {
      const next = [...el.querySelectorAll<SVGElement>(".demo-ghost")].map((g, i) => {
        const r = g.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + 5, r.top + 3)?.closest("a");
        const links = [...(el.querySelectorAll<HTMLElement>(".demo-lane")[i]?.querySelectorAll("a") ?? [])];
        return hit ? links.indexOf(hit) : -1;
      });
      setHot((prev) => (prev.every((v, i) => v === next[i]) ? prev : next));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, user, count]);

  const cls = `demo-box demo-ghosts${visible && !user ? " is-running" : ""}${user ? " is-user" : ""}`;
  const handlers = {
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setUser(true),
    onPointerLeave: () => setUser(false),
  };
  return { box, hot, cls, handlers };
}

export function GapCursor() {
  const { box, hot, cls, handlers } = useGhost(2);
  const modes: Mode[] = ["gap", "before"];
  return (
    <figure className={cls} ref={box} {...handlers}>
      <div className="demo-lanes">
        {modes.map((m, i) => (
          <div key={m} className="demo-lane-wrap">
            <span className="eyebrow demo-label">{LABEL[m]}</span>
            <div className="demo-lane">
              <Nav mode={m} hot={hot[i]} />
              <Pointer />
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}

type Dot = { id: number; x: number; y: number; hit: boolean };

export function GapClick() {
  const c = useCopy();
  const [mode, setMode] = useState<Mode>("gap");
  const [hits, setHits] = useState(true);
  const [dots, setDots] = useState<Dot[]>([]);
  const [flash, setFlash] = useState({ i: -1, n: 0 });
  const seq = useRef(0);

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const a = (e.target as HTMLElement).closest("a");
    const id = ++seq.current;
    setDots((d) => [...d.slice(-11), { id, x: e.clientX - r.left, y: e.clientY - r.top, hit: !!a }]);
    if (a) {
      const i = [...e.currentTarget.querySelectorAll("a")].indexOf(a);
      setFlash((f) => ({ i, n: f.n + 1 }));
    }
  };

  return (
    <figure className="demo-box">
      <div className="demo-bar">
        <Switch label={c.mode} value={mode} onChange={setMode} options={["gap", "before"]} />
        <EyeToggle on={hits} label={c.hits} onToggle={() => setHits((h) => !h)} />
      </div>
      <div className="demo-target" onClick={onClick}>
        <Nav key={flash.n} mode={mode} row hits={hits} flash={flash.i} />
        {dots.map((d) => (
          <span
            key={d.id}
            className={`demo-dot ${d.hit ? "is-hit" : "is-miss"}`}
            style={{ left: d.x, top: d.y }}
            onAnimationEnd={() => setDots((all) => all.filter((x) => x.id !== d.id))}
          />
        ))}
      </div>
    </figure>
  );
}

export function GapPadding() {
  const c = useCopy();
  const [mode, setMode] = useState<Mode>("padding");
  const [hits, setHits] = useState(false);
  const { box, hot, cls, handlers } = useGhost(1);
  return (
    <figure className={cls} ref={box} {...handlers}>
      <div className="demo-bar">
        <Switch label={c.mode} value={mode} onChange={setMode} options={["gap", "padding", "before"]} />
        <EyeToggle on={hits} label={c.hits} onToggle={() => setHits((h) => !h)} />
      </div>
      <div className="demo-lanes is-single">
        <div className="demo-lane-wrap">
          <div className="demo-lane">
            <Nav mode={mode} hot={hot[0]} hits={hits} />
            <Pointer />
          </div>
        </div>
      </div>
    </figure>
  );
}
