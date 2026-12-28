import "./tokens.css";
import "./motion.css";
import { GATE_SCRIPT } from "./gate";

export { AnoNovoSparkles } from "./Decorations";
export { AnoNovoConfetti } from "./Confetti";
export { AnoNovoFireworks } from "./Fireworks";
export { AnoNovoIntro } from "./Intro";
export { AnoNovoCountdown } from "./Countdown";
export { AnoNovoOptOut } from "./OptOut";

/** Goes in <head>, before paint, after the other holidays' gates. */
export function AnoNovoGate() {
  return GATE_SCRIPT ? <script dangerouslySetInnerHTML={{ __html: GATE_SCRIPT }} /> : null;
}
