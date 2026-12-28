"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/i18n/client";
import { HOLIDAY, nextYear, untilMidnight } from "./config";

/*
 * Footer countdown to the visitor's own local midnight of 1 January, in tabular figures so the
 * seconds tick without the line jittering. On 1 January it turns into the greeting. It renders
 * nothing on the server (the time is the visitor's) and only ticks while the holiday is on.
 */
function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return d ? `${d}d ${clock}` : clock;
}

export function AnoNovoCountdown() {
  const pt = useLocale() === "pt";
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    let timer = 0;
    const tick = () => {
      setNow(new Date());
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    const sync = () => {
      window.clearTimeout(timer);
      timer = 0;
      if (root.getAttribute("data-holiday") === HOLIDAY) tick();
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["data-holiday"] });
    return () => {
      mo.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  if (!now) return null;
  const year = nextYear(now);
  const left = untilMidnight(now);
  return (
    <span className="ny-count" aria-hidden="true">
      {left > 0 ? (
        <>
          {year} {pt ? "em" : "in"} <span className="ny-count-clock">{parts(left)}</span>
        </>
      ) : pt ? (
        `Feliz ${year}`
      ) : (
        `Happy ${year}`
      )}
    </span>
  );
}
