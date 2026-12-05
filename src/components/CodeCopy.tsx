"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "@/lib/i18n/client";

const LABELS = {
  en: ["Copy", "Copied", "Copy prompt", "Prompt copied"],
  pt: ["Copiar", "Copiado", "Copiar prompt", "Prompt copiado"],
} as const;

/**
 * Adds a copy button to every code block of the surrounding prose. The sanitizer strips buttons from
 * Markdown, so they are added here. A ```prompt block shows only its button; its text stays hidden.
 */
export function CodeCopy() {
  const anchor = useRef<HTMLSpanElement>(null);
  const [plainCopy, plainCopied, promptCopy, promptCopied] = LABELS[useLocale()];
  useEffect(() => {
    const root = anchor.current?.closest(".prose");
    if (!root) return;
    const added: HTMLButtonElement[] = [];
    root.querySelectorAll<HTMLElement>("figure.code").forEach((fig) => {
      const code = fig.querySelector("code");
      if (!code || fig.querySelector(".code-copy")) return;
      const prompt = fig.classList.contains("is-prompt");
      const copy = prompt ? promptCopy : plainCopy;
      const copied = prompt ? promptCopied : plainCopied;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy";
      btn.textContent = copy;
      let timer = 0;
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(code.textContent ?? "");
        btn.textContent = copied;
        btn.classList.add("is-done");
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          btn.textContent = copy;
          btn.classList.remove("is-done");
        }, 1600);
      });
      fig.appendChild(btn);
      added.push(btn);
    });
    return () => added.forEach((b) => b.remove());
  }, [plainCopy, plainCopied, promptCopy, promptCopied]);
  return <span ref={anchor} hidden />;
}
