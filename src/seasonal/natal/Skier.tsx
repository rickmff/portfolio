/*
 * A cartoon squirrel in a Santa hat that skis across the bottom of the screen now and then,
 * pushing on its poles and hopping once on the way. The illustration is cut into four layers
 * (tail, body, scarf ends, pompom) in public/seasonal/natal/, all the same size so they stack
 * exactly; motion.css moves each one around its own joint. The tail and pompom sit in an extra
 * joint so they can react to the hop as well as to the push. Click-through, hidden unless
 * <html data-holiday="natal">, and absent under prefers-reduced-motion.
 */
export function NatalSkier() {
  return (
    <div className="nt-skier" aria-hidden="true">
      <div className="nt-skier-run">
        <span className="nt-shadow" />
        <span className="nt-spray">
          <span className="nt-puff" />
          <span className="nt-puff" />
          <span className="nt-puff" />
        </span>
        <div className="nt-air">
          <div className="nt-sq">
            <span className="nt-sq-joint nt-sq-tail-hop">
              <span className="nt-sq-layer nt-sq-tail" />
            </span>
            <span className="nt-sq-layer nt-sq-body" />
            <span className="nt-sq-layer nt-sq-scarf" />
            <span className="nt-sq-joint nt-sq-pom-hop">
              <span className="nt-sq-layer nt-sq-pom" />
            </span>
          </div>
        </div>
        <span className="nt-land">
          <span className="nt-chunk" />
          <span className="nt-chunk" />
          <span className="nt-chunk" />
          <span className="nt-chunk" />
        </span>
      </div>
    </div>
  );
}
