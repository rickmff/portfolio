/*
 * Inert markup: hidden by CSS unless <html data-holiday="ano-novo">. Strokes follow the site's
 * one icon (Arrow): round caps and joins, ~1.25px.
 */

/** A little gold party hat, worn at an angle on the avatar. It hops when the name is hovered. */
export function AnoNovoHat() {
  return (
    <span className="ny-hat" aria-hidden="true">
      <svg viewBox="0 0 18 22" width="18" height="22" fill="none">
        <path className="ny-hat-cone" d="M9 3.2 15.6 19.4C12.6 20.6 5.4 20.6 2.4 19.4Z" strokeLinejoin="round" />
        <path className="ny-hat-stripe" d="M6.5 9.6C8.2 10.3 10 10.3 11.6 9.4M4.7 14.1C7.4 15.2 10.7 15.2 13.4 13.9" strokeLinecap="round" />
        <path className="ny-hat-dots" d="M7.6 12.2h.01M10.6 12.1h.01M6.2 17.2h.01M9.1 17.5h.01M12 17.1h.01" strokeLinecap="round" />
        <path className="ny-hat-brim" d="M2.4 19.4C5.4 20.6 12.6 20.6 15.6 19.4" strokeLinecap="round" />
        <circle className="ny-hat-pom" cx="9" cy="2.8" r="2.2" />
      </svg>
    </span>
  );
}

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
