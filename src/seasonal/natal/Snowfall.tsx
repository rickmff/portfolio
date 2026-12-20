/*
 * Falling snow over the whole page. Server markup only: a fixed, click-through layer whose flakes
 * are positioned by a seeded sequence, so the server and the client render the same thing.
 * Hidden unless <html data-holiday="natal">; still under prefers-reduced-motion.
 */

const COUNT = 26;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const rand = seeded(1225);
const FLAKES = Array.from({ length: COUNT }, (_, i) => {
  const size = 3.5 + rand() * 6;
  return {
    x: ((i + rand()) / COUNT) * 100,
    size,
    star: size > 7.5,
    fall: 14 + rand() * 12 - size * 0.55,
    delay: -rand() * 26,
    drift: (rand() - 0.5) * 70,
    sway: 3 + rand() * 3,
    spin: (rand() > 0.5 ? 1 : -1) * (90 + rand() * 180),
    alpha: 0.25 + rand() * 0.35,
  };
});

const SPOKES = "M8 1.5v13M2.4 4.75l11.2 6.5M2.4 11.25l11.2-6.5";
const BRANCHES = "M6.4 2.9 8 4.3l1.6-1.4M6.4 13.1 8 11.7l1.6 1.4M3.2 7.4l1.9-.3-.4-2M12.8 8.6l-1.9.3.4 2M3.2 8.6l1.9.3-.4 2M12.8 7.4l-1.9-.3.4-2";

export function NatalSnowfall() {
  return (
    <div className="nt-fall" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="nt-fall-flake"
          style={
            {
              left: `${f.x.toFixed(2)}%`,
              "--s": `${f.size.toFixed(1)}px`,
              "--fall": `${f.fall.toFixed(1)}s`,
              "--delay": `${f.delay.toFixed(1)}s`,
              "--drift": `${f.drift.toFixed(0)}px`,
              "--sway": `${f.sway.toFixed(1)}s`,
              "--spin": `${f.spin.toFixed(0)}deg`,
              "--a": f.alpha.toFixed(2),
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={f.star ? 1 : 1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d={f.star ? `${SPOKES}${BRANCHES}` : SPOKES} />
          </svg>
        </span>
      ))}
    </div>
  );
}
