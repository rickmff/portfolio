/*
 * A cartoon squirrel in a Santa hat that skis across the bottom of the screen as the page loads
 * and now and then after, poling with both arms and hopping once on the way. The illustration is
 * cut into six layers (far arm, tail, body, near arm, scarf ends, pompom) in
 * public/seasonal/natal/, all the same size so they stack exactly; motion.css moves each one
 * around its own joint. The far arm sits under the body so it slides behind the chest. The tail
 * and pompom sit in an extra joint so they can react to the hop as well as to the push.
 * Click-through, hidden unless <html data-holiday="natal">, and absent under
 * prefers-reduced-motion.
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
            <span className="nt-sq-layer nt-sq-arm nt-sq-arm-far" />
            <span className="nt-sq-joint nt-sq-tail-hop">
              <span className="nt-sq-layer nt-sq-tail" />
            </span>
            <span className="nt-sq-layer nt-sq-body" />
            <span className="nt-sq-layer nt-sq-arm nt-sq-arm-near" />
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
