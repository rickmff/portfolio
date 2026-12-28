/**
 * Ano Novo (New Year's Eve and Day), every year. Delete this folder and grep "seasonal:ano-novo"
 * to remove it. The window is month-day, inclusive, in the visitor's local time, and wraps over the
 * turn of the year: from the day after Natal ends through 1 January. `?holiday=force` (or
 * `?holiday=ano-novo`) shows it any day; `localStorage["seasonal-optout"] = "ano-novo"` hides it.
 */
export const HOLIDAY = "ano-novo";

export const WINDOW = { start: "12-27", end: "01-01" };

const MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const WINDOW_OK = MD.test(WINDOW.start) && MD.test(WINDOW.end);
if (!WINDOW_OK && process.env.NODE_ENV !== "production") {
  console.warn(`[seasonal:${HOLIDAY}] invalid WINDOW ${JSON.stringify(WINDOW)}; decorations stay off.`);
}

export const OPT_OUT_KEY = "seasonal-optout";

/** The year the next local midnight of 1 January opens (on 1 January itself, the year just begun). */
export function nextYear(now = new Date()) {
  return now.getMonth() === 0 && now.getDate() === 1 ? now.getFullYear() : now.getFullYear() + 1;
}

/** Milliseconds until the next local midnight of 1 January; 0 or less on 1 January itself. */
export function untilMidnight(now = new Date()) {
  return new Date(nextYear(now), 0, 1).getTime() - now.getTime();
}

/** Set on <html> by the gate while the opening firework plays; once per browser session. */
export const INTRO_ATTR = "data-ny-intro";
export const INTRO_SEEN_KEY = "ny-intro-seen";
/** Window event fired when the opening has cleared and the page shows. */
export const INTRO_DONE = "ny:intro-done";
