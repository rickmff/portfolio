/*
 * A cartoon squirrel in a Santa hat that skis across the bottom of the screen now and then.
 * The illustration is cut into four layers (tail, body, scarf ends, pompom) in
 * public/seasonal/natal/, all the same size so they stack exactly; motion.css moves each one
 * around its own joint. Click-through, hidden unless <html data-holiday="natal">, and absent
 * under prefers-reduced-motion.
 */
export function NatalSkier() {
  return (
    <div className="nt-skier" aria-hidden="true">
      <div className="nt-skier-run">
        <div className="nt-sq">
          <span className="nt-puff" />
          <span className="nt-puff" />
          <span className="nt-puff" />
          <span className="nt-sq-layer nt-sq-tail" />
          <span className="nt-sq-layer nt-sq-body" />
          <span className="nt-sq-layer nt-sq-scarf" />
          <span className="nt-sq-layer nt-sq-pom" />
        </div>
      </div>
    </div>
  );
}
