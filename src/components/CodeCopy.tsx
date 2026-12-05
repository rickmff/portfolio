"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "@/lib/i18n/client";

const LABELS = { en: ["Copy", "Copied"], pt: ["Copiar", "Copiado"] } as const;
/** A ```prompt block is hidden: the reader only gets a button that copies it for their AI. */
const PROMPT_LABELS = { en: ["Copy the AI skill", "Copied, paste it into your AI"], pt: ["Copiar skill para a IA", "Copiado, cole na sua IA"] } as const;

/** Adds a copy button to every code block of the surrounding prose. The sanitizer strips buttons from Markdown, so they are added here. */
export function CodeCopy() {
  const anchor = useRef<HTMLSpanElement>(null);
  const locale = useLocale();
  const [copy, copied] = LABELS[locale];
  const [promptCopy, promptCopied] = PROMPT_LABELS[locale];
  useEffect(() => {
    const root = anchor.current?.closest(".prose");
    if (!root) return;
    const added: HTMLButtonElement[] = [];
    root.querySelectorAll<HTMLElement>("figure.code").forEach((fig) => {
      const code = fig.querySelector("code");
      if (!code || fig.querySelector(".code-copy")) return;
      const isPrompt = code.classList.contains("language-prompt");
      const [idle, done] = isPrompt ? [promptCopy, promptCopied] : [copy, copied];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = isPrompt ? "code-copy is-prompt" : "code-copy";
      btn.textContent = idle;
      let timer = 0;
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(code.textContent ?? "");
        btn.textContent = done;
        btn.classList.add("is-done");
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          btn.textContent = idle;
          btn.classList.remove("is-done");
        }, 1600);
      });
      fig.appendChild(btn);
      added.push(btn);
    });
    return () => added.forEach((b) => b.remove());
  }, [copy, copied, promptCopy, promptCopied]);
  return <span ref={anchor} hidden />;
}
