"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "@/lib/i18n/client";

const LABELS = {
  en: { copy: "Copy", copied: "Copied", prompt: "Check my project" },
  pt: { copy: "Copiar", copied: "Copiado", prompt: "Verificar meu projeto" },
} as const;

const svg = (paths: string) =>
  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const COPY_ICON = svg('<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>');
const CHECK_ICON = svg('<path d="M20 6 9 17l-5-5"/>');

/**
 * Adds a copy button to every code block of the surrounding prose. The sanitizer strips buttons from
 * Markdown, so they are added here. A ```prompt block shows only a "Check my project" button whose
 * copy icon turns into a check; its text stays hidden.
 */
export function CodeCopy() {
  const anchor = useRef<HTMLSpanElement>(null);
  const t = LABELS[useLocale()];
  useEffect(() => {
    const root = anchor.current?.closest(".prose");
    if (!root) return;
    const added: HTMLButtonElement[] = [];
    root.querySelectorAll<HTMLElement>("figure.code").forEach((fig) => {
      const code = fig.querySelector("code");
      if (!code || fig.querySelector(".code-copy")) return;
      const prompt = fig.classList.contains("is-prompt");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy";
      const idle = () => {
        if (prompt) btn.innerHTML = `<span class="code-copy-icon">${COPY_ICON}</span><span>${t.prompt}</span>`;
        else btn.textContent = t.copy;
        btn.classList.remove("is-done");
      };
      idle();
      let timer = 0;
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(code.textContent ?? "");
        if (prompt) btn.querySelector(".code-copy-icon")!.innerHTML = CHECK_ICON;
        else btn.textContent = t.copied;
        btn.classList.add("is-done");
        clearTimeout(timer);
        timer = window.setTimeout(idle, 1800);
      });
      fig.appendChild(btn);
      added.push(btn);
    });
    return () => added.forEach((b) => b.remove());
  }, [t]);
  return <span ref={anchor} hidden />;
}
