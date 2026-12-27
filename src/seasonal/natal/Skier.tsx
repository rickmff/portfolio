"use client";

import { useEffect, useRef } from "react";

/*
 * A cartoon squirrel in a Santa hat that skis across the bottom of the screen as the page loads
 * and now and then after, poling with both arms and hopping once on the way. The illustration is
 * cut into six layers (far arm, tail, body, near arm, scarf ends, pompom) in
 * public/seasonal/natal/, all the same size so they stack exactly; motion.css moves each one
 * around its own joint. The far arm sits under the body so it slides behind the chest. The tail
 * and pompom sit in an extra joint so they can react to the hop as well as to the push.
 *
 * Only the squirrel itself takes the pointer; the strip around it stays click-through. A mouse
 * resting on it makes it brake to a stop (every one of its own animations slows to zero together,
 * so the run stays in step) and bounce on the spot wagging its tail until the mouse leaves. A
 * click or tap makes it do a backflip and land in a puff of snow. Hidden unless
 * <html data-holiday="natal"> or "ano-novo" (which swaps in its own picture, see
 * src/seasonal/ano-novo/motion.css), and absent under prefers-reduced-motion.
 */
const OWN = new Set(["nt-perk", "nt-wag", "nt-flip", "nt-pop"]);

export function NatalSkier() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const run = ref.current;
    const sq = run?.querySelector<HTMLElement>(".nt-sq");
    if (!run || !sq) return;
    let rate = 1;
    let target = 1;
    let raf = 0;
    let last = 0;

    const tick = (now: number) => {
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 1 / 60;
      last = now;
      rate += (target - rate) * Math.min(1, dt * (target < rate ? 6 : 3.5));
      if (Math.abs(target - rate) < 0.01) rate = target;
      for (const a of run.getAnimations({ subtree: true })) {
        if (!(a instanceof CSSAnimation && OWN.has(a.animationName))) a.playbackRate = rate;
      }
      raf = rate === target ? 0 : requestAnimationFrame(tick);
      if (!raf) last = 0;
    };
    const ease = (to: number) => {
      target = to;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      run.classList.add("is-hi");
      ease(0);
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      run.classList.remove("is-hi");
      ease(1);
    };
    const flip = () => run.classList.add("is-flip");
    const landed = (e: AnimationEvent) => {
      if (e.animationName === "nt-flip") run.classList.remove("is-flip");
    };

    sq.addEventListener("pointerenter", enter);
    sq.addEventListener("pointerleave", leave);
    sq.addEventListener("click", flip);
    run.addEventListener("animationend", landed);
    return () => {
      cancelAnimationFrame(raf);
      sq.removeEventListener("pointerenter", enter);
      sq.removeEventListener("pointerleave", leave);
      sq.removeEventListener("click", flip);
      run.removeEventListener("animationend", landed);
    };
  }, []);

  return (
    <div className="nt-skier" aria-hidden="true">
      <div className="nt-skier-run" ref={ref}>
        <span className="nt-shadow" />
        <span className="nt-spray">
          <span className="nt-puff" />
          <span className="nt-puff" />
          <span className="nt-puff" />
        </span>
        <div className="nt-air">
          <div className="nt-trick">
            <div className="nt-perk">
              <div className="nt-sq">
                <span className="nt-sq-layer nt-sq-arm nt-sq-arm-far" />
                <span className="nt-sq-joint nt-sq-tail-hop">
                  <span className="nt-sq-joint nt-sq-wag">
                    <span className="nt-sq-layer nt-sq-tail" />
                  </span>
                </span>
                <span className="nt-sq-layer nt-sq-body" />
                <span className="nt-sq-layer nt-sq-arm nt-sq-arm-near" />
                <span className="nt-sq-layer nt-sq-scarf" />
                <span className="nt-sq-joint nt-sq-pom-hop">
                  <span className="nt-sq-layer nt-sq-pom" />
                </span>
              </div>
            </div>
          </div>
        </div>
        <span className="nt-land">
          <span className="nt-chunk" />
          <span className="nt-chunk" />
          <span className="nt-chunk" />
          <span className="nt-chunk" />
        </span>
        <span className="nt-burst">
          <span className="nt-pop" />
          <span className="nt-pop" />
          <span className="nt-pop" />
          <span className="nt-pop" />
          <span className="nt-pop" />
        </span>
      </div>
    </div>
  );
}
