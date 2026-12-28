/*
 * Inert markup: hidden by CSS unless <html data-holiday="ano-novo">.
 */

const STAR = "M8 0.8C8.5 5.4 10.6 7.5 15.2 8 10.6 8.5 8.5 10.6 8 15.2 7.5 10.6 5.4 8.5 0.8 8 5.4 7.5 7.5 5.4 8 0.8Z";

/** Each sparkle: position, size, delay. */
const SPARKLES = [
  { x: 2, y: 22, w: 20, d: 0 },
  { x: 36, y: 2, w: 11, d: 0.9 },
  { x: 58, y: 34, w: 8, d: 1.7 },
];

/** Three gold sparkles off the headline, top right of the hero (where the snow sat at Natal). */
export function AnoNovoSparkles() {
  return (
    <span className="ny-sparkles" aria-hidden="true">
      {SPARKLES.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 16 16"
          className="ny-sparkle"
          style={{ left: s.x, top: s.y, width: s.w, height: s.w, animationDelay: `${s.d}s` }}
        >
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}
