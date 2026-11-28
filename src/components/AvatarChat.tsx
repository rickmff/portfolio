"use client";

import { useEffect, useRef, useState } from "react";
import { localePath } from "@/lib/i18n/dict";
import { useDict, useLocale } from "@/lib/i18n/client";

type Turn = { role: "user" | "assistant"; content: string };
type State = "idle" | "thinking" | "talking";

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The little Markdown an answer may use: paragraphs, bold and links to this site or https pages. */
function render(md: string, locale: "en" | "pt") {
  return md
    .trim()
    .split(/\n{2,}/)
    .map((p) => {
      const html = escape(p)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, href: string) => {
          const url = href.replace(/&#38;/g, "&");
          const local = url.startsWith("/") && !url.startsWith("//");
          if (local) return `<a href="${escape(localePath(locale, url))}">${label}</a>`;
          if (/^https:\/\//.test(url)) return `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
          return label;
        })
        .replace(/\n/g, "<br>");
      return `<p>${html}</p>`;
    })
    .join("");
}

export function AvatarChat({ name }: { name: string }) {
  const t = useDict().about.avatar;
  const locale = useLocale();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [state, setState] = useState<State>("idle");
  const face = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLOListElement>(null);
  const level = useRef(0);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      level.current *= 0.9;
      face.current?.style.setProperty("--level", level.current.toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      abort.current?.abort();
    };
  }, []);

  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, state]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || state !== "idle") return;
    const history: Turn[] = [...turns, { role: "user", content: q }];
    setTurns([...history, { role: "assistant", content: "" }]);
    setDraft("");
    setState("thinking");
    const controller = new AbortController();
    abort.current = controller;
    try {
      const res = await fetch("/api/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-locale": locale },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });
      const reader = res.body?.getReader();
      if (!reader) throw new Error("no body");
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        answer += chunk;
        level.current = Math.min(1, level.current + 0.35 + chunk.length / 60);
        setState("talking");
        setTurns([...history, { role: "assistant", content: answer }]);
      }
    } catch {
      if (!controller.signal.aborted) setTurns([...history, { role: "assistant", content: "…" }]);
    } finally {
      setState("idle");
    }
  }

  const busy = state !== "idle";

  return (
    <section className="avatar-chat reveal" aria-label={t.eyebrow}>
      <div className="avatar-head">
        <div ref={face} className="avatar-face" data-state={state} aria-hidden="true">
          <span className="avatar-halo" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/profile.jpg?v=5" alt="" width={56} height={56} />
        </div>
        <div>
          <p className="eyebrow">{t.eyebrow}</p>
          <p className="avatar-lede">{t.lede}</p>
        </div>
      </div>

      {turns.length > 0 && (
        <ol ref={log} className="avatar-log" aria-live="polite">
          {turns.map((m, i) => (
            <li key={i} className={`avatar-msg avatar-${m.role}`}>
              <span className="sr-only">{m.role === "user" ? t.you : name}: </span>
              {m.role === "user" ? (
                <p>{m.content}</p>
              ) : m.content ? (
                <div dangerouslySetInnerHTML={{ __html: render(m.content, locale) }} />
              ) : (
                <p className="avatar-dots" aria-label={t.thinking}>
                  <span />
                  <span />
                  <span />
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      {turns.length === 0 && (
        <ul className="avatar-suggestions">
          {t.suggestions.map((s) => (
            <li key={s}>
              <button type="button" onClick={() => ask(s)}>
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="avatar-form"
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.placeholder}
          maxLength={500}
          aria-label={t.placeholder}
          autoComplete="off"
        />
        <button type="submit" disabled={busy || !draft.trim()} aria-label={t.send}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </form>

      <p className="avatar-note">
        {t.note}
        {turns.length > 0 && !busy && (
          <>
            {" "}
            <button type="button" className="avatar-reset" onClick={() => setTurns([])}>
              {t.reset}
            </button>
          </>
        )}
      </p>
    </section>
  );
}
