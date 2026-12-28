"use client";

import { useLocale } from "@/lib/i18n/client";
import { HOLIDAY, OPT_OUT_KEY } from "./config";

/** Footer switch, shown only while decorations are on: hides them now and for the rest of the season. */
export function AnoNovoOptOut() {
  const pt = useLocale() === "pt";
  return (
    <button
      type="button"
      className="ny-optout"
      onClick={() => {
        try {
          localStorage.setItem(OPT_OUT_KEY, HOLIDAY);
        } catch {}
        document.documentElement.removeAttribute("data-holiday");
      }}
    >
      {pt ? "Parar a festa" : "Stop the party"}
    </button>
  );
}
