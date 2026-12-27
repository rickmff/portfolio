/*
 * Confetti drifting down over the whole page: the New Year's twin of Natal's snowfall. Server
 * markup only: a fixed, click-through layer whose pieces are placed by a seeded sequence, so the
 * server and the client render the same thing. Each piece falls, sways and tumbles in 3D on its own
 * clock, so paper strips flash as they turn edge-on. Hidden unless <html data-holiday="ano-novo">;
 * absent under prefers-reduced-motion.
 */

const COUNT = 28;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const SHAPES = ["strip", "strip", "dot", "curl"] as const;
const COLORS = ["var(--ny-gold)", "var(--ny-gold)", "var(--accent)", "var(--ny-blue)", "var(--ny-gold-deep)"];

const rand = seeded(1231);
const PIECES = Array.from({ length: COUNT }, (_, i) => {
  const shape = SHAPES[Math.floor(rand() * SHAPES.length)];
  const size = shape === "dot" ? 4 + rand() * 2 : 7 + rand() * 5;
  return {
    x: ((i + rand()) / COUNT) * 100,
    shape,
    size,
    color: COLORS[Math.floor(rand() * COLORS.length)],
    fall: 13 + rand() * 11,
    delay: -rand() * 24,
    drift: (rand() - 0.5) * 80,
    sway: 2.6 + rand() * 2.4,
    flip: 1.1 + rand() * 1.6,
    ax: (rand() - 0.5).toFixed(2),
    tilt: Math.round(rand() * 180),
    alpha: 0.55 + rand() * 0.35,
  };
});

export function AnoNovoConfetti() {
  return (
    <div className="ny-fall" aria-hidden="true">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className={`ny-bit ny-bit-${p.shape}`}
          style={
            {
              left: `${p.x.toFixed(2)}%`,
              "--s": `${p.size.toFixed(1)}px`,
              "--c": p.color,
              "--fall": `${p.fall.toFixed(1)}s`,
              "--delay": `${p.delay.toFixed(1)}s`,
              "--drift": `${p.drift.toFixed(0)}px`,
              "--sway": `${p.sway.toFixed(1)}s`,
              "--flip": `${p.flip.toFixed(2)}s`,
              "--ax": p.ax,
              "--tilt": `${p.tilt}deg`,
              "--a": p.alpha.toFixed(2),
            } as React.CSSProperties
          }
        >
          <i>
            {p.shape === "curl" ? (
              <svg viewBox="0 0 8 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M4 1C7 3 1 5 4 8S7 13 4 15" />
              </svg>
            ) : null}
          </i>
        </span>
      ))}
    </div>
  );
}
