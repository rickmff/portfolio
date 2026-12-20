import "./tokens.css";
import "./motion.css";
import { GATE_SCRIPT } from "./gate";

export { NatalHolly, NatalSnow } from "./Decorations";
export { NatalSnowfall } from "./Snowfall";
export { NatalOptOut } from "./OptOut";
export { NatalGarland } from "./Garland";
export { NatalSkier } from "./Skier";

/** Goes in <head>, before paint. */
export function NatalGate() {
  return GATE_SCRIPT ? <script dangerouslySetInnerHTML={{ __html: GATE_SCRIPT }} /> : null;
}
