"use client";

import { useEffect, useRef, useState } from "react";
import { localePath } from "@/lib/i18n/dict";
import { useDict, useLocale } from "@/lib/i18n/client";

type Turn = { role: "user" | "assistant"; content: string; done?: boolean; sig?: string };
type State = "idle" | "thinking" | "talking";

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The little Markdown a finished answer may use: paragraphs, bold and links to this site or https pages. */
function render(md: string, locale: "en" | "pt") {
  return md
    .trim()
    .split(/\n{2,}/)
    .map((p) => {
      const html = escape(p)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => {
          if (/^\/(?![/\\])/.test(url)) return `<a href="${localePath(locale, url)}">${label}</a>`;
          if (url.startsWith("https://")) return `<a href="${url}" target="_blank" rel="noopener noreferrer nofollow">${label}</a>`;
          return label;
        })
        .replace(/\n/g, "<br>");
      return `<p>${html}</p>`;
    })
    .join("");
}

/** While an answer streams in, its Markdown marks are hidden, a half-written link included. */
const plain = (md: string) =>
  md
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\]\([^)]*$/, "")
    .replace(/\[(?=[^\]]*$)/, "")
    .replace(/\*\*/g, "");

/** Words fade in as they arrive: each one keeps its index as key, so only new ones animate. */
function Streaming({ text }: { text: string }) {
  return (
    <>
      {plain(text)
        .trim()
        .split(/\n{2,}/)
        .map((p, i) => (
          <p key={i}>
            {p.split(/(\s+)/).map((w, j) => (/\s/.test(w) ? w : <span key={j} className="avatar-word">{w}</span>))}
          </p>
        ))}
    </>
  );
}

export function AvatarChat({ name }: { name: string }) {
  const t = useDict().about.avatar;
  const locale = useLocale();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [state, setState] = useState<State>("idle");
  const [hint, setHint] = useState(0);
  const face = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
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
    if (draft) return;
    const id = setInterval(() => setHint((h) => (h + 1) % t.suggestions.length), 3800);
    return () => clearInterval(id);
  }, [draft, t.suggestions.length]);

  const suggestion = t.suggestions[hint];
  const busy = state !== "idle";

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const history: Turn[] = [...turns.map((m) => ({ role: m.role, content: m.content, sig: m.sig })), { role: "user", content: q }];
    setTurns([...history, { role: "assistant", content: "" }]);
    setDraft("");
    setState("thinking");
    const controller = new AbortController();
    abort.current = controller;
    let raw = "";
    let answer = "";
    let sig: string | undefined;
    const read = () => {
      const [body, signature] = raw.split("\u0000");
      const cut = body.lastIndexOf("\u0001");
      answer = cut < 0 ? body : body.slice(cut + 1);
      sig = signature || undefined;
    };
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
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        raw += chunk;
        read();
        level.current = Math.min(1, level.current + 0.35 + chunk.length / 60);
        setState("talking");
        setTurns([...history, { role: "assistant", content: answer }]);
      }
    } catch {
      if (!answer) answer = "…";
    } finally {
      if (!controller.signal.aborted) setTurns([...history, { role: "assistant", content: answer, done: true, sig }]);
      setState("idle");
    }
  }

  return (
    <section className="avatar-chat" aria-label={t.label}>
      {turns.length > 0 && (
        <ol className="avatar-log" aria-live="polite">
          {turns.map((m, i) => (
            <li key={i} className={`avatar-msg avatar-${m.role}`}>
              <span className="sr-only">{m.role === "user" ? t.you : name}: </span>
              {m.role === "user" ? (
                <p>{m.content}</p>
              ) : m.done ? (
                <div dangerouslySetInnerHTML={{ __html: render(m.content, locale) }} />
              ) : m.content ? (
                <Streaming text={m.content} />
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

      <form
        className="avatar-form"
        data-state={state}
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        <span ref={face} className="avatar-face" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/profile.jpg?v=5" alt="" width={24} height={24} />
        </span>
        <span className="avatar-field">
          <input
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Tab" && !e.shiftKey && !draft) {
                e.preventDefault();
                setDraft(suggestion);
              }
            }}
            maxLength={500}
            aria-label={t.label}
            autoComplete="off"
            enterKeyHint="send"
          />
          {!draft && !busy && (
            <span className="avatar-hint" aria-hidden="true">
              <span key={hint} className="avatar-hint-text">
                {suggestion}
              </span>
              <button
                type="button"
                tabIndex={-1}
                className="avatar-tab"
                onClick={() => {
                  setDraft(suggestion);
                  input.current?.focus();
                }}
              >
                <kbd>tab</kbd>
                <span>↵</span>
              </button>
            </span>
          )}
        </span>
      </form>

      {turns.length > 0 && (
        <p className="avatar-note">
          {t.note}
          {!busy && (
            <>
              {" · "}
              <button type="button" onClick={() => setTurns([])}>
                {t.reset}
              </button>
            </>
          )}
        </p>
      )}
    </section>
  );
}
