/*
 * The fireworks' sound, all synthesised with Web Audio (nothing loads): a soft whistle while a
 * rocket climbs, then a low thump with a burst of noise for the bang and a trickle of tiny clicks
 * for the crackle that follows. Kept quiet; distance (level) lowers the bang and dulls it.
 *
 * Browsers only let a page make sound after a click, tap or key press on it. So the AudioContext
 * is created on the visitor's first mouse press or key press anywhere on the page, and until then
 * the fireworks stay silent. On a phone it is created only by a tap that launches a rocket, so a
 * tap elsewhere never claims the phone's audio. The session is "ambient" where the browser
 * supports it: it mixes with other audio and obeys the mute switch.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

function audio() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.6), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Call on a mouse press or key press: creates the context so later bursts can be heard. */
export function prime() {
  audio();
}

/** Call on every pointer lift: on a phone the lift, not the press, unlocks sound. */
export function unlock() {
  if (ctx?.state === "suspended") void ctx.resume();
}

function ready(press: boolean) {
  if (!press && ctx?.state !== "running") return null;
  const c = audio();
  if (!c || !master || !noise) return null;
  return { c, out: master, buf: noise };
}

function panned(c: AudioContext, out: AudioNode, pan: number) {
  if (typeof c.createStereoPanner !== "function") return out;
  const p = c.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(out);
  return p;
}

/** The climb: a thin rising whistle lasting `dur` seconds. */
export function whistle(pan: number, dur: number, level = 1, press = false) {
  const a = ready(press);
  if (!a) return;
  const { c, out } = a;
  const dest = panned(c, out, pan);
  const t = c.currentTime + 0.01;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(700, t);
  o.frequency.exponentialRampToValueAtTime(1900, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.025 * level, t + 0.08);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** The bang and its crackle. `crackle` from 0 (none) to 1 (a long glittering tail). */
export function bang(pan: number, level = 1, crackle = 0.5, press = false) {
  const a = ready(press);
  if (!a) return;
  const { c, out, buf } = a;
  const dest = panned(c, out, pan);
  const t = c.currentTime + 0.01;

  const o = c.createOscillator();
  const og = c.createGain();
  o.frequency.setValueAtTime(95, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
  og.gain.setValueAtTime(0, t);
  og.gain.linearRampToValueAtTime(0.5 * level, t + 0.005);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  o.connect(og).connect(dest);
  o.start(t);
  o.stop(t + 0.45);

  const s = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  s.buffer = buf;
  f.type = "lowpass";
  f.frequency.setValueAtTime(900 + 2200 * level, t);
  f.frequency.exponentialRampToValueAtTime(180, t + 0.5);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.55 * level, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  s.connect(f).connect(g).connect(dest);
  s.start(t);
  s.stop(t + 0.6);

  const pops = Math.round(26 * crackle);
  for (let i = 0; i < pops; i++) {
    const at = t + 0.18 + Math.random() ** 0.7 * (0.5 + crackle);
    const p = c.createBufferSource();
    const pf = c.createBiquadFilter();
    const pg = c.createGain();
    p.buffer = buf;
    pf.type = "bandpass";
    pf.frequency.value = 2500 + Math.random() * 4500;
    pf.Q.value = 1.4;
    pg.gain.setValueAtTime(0, at);
    pg.gain.linearRampToValueAtTime((0.08 + Math.random() * 0.12) * level, at + 0.002);
    pg.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
    p.connect(pf).connect(pg).connect(dest);
    p.start(at, Math.random() * 0.5);
    p.stop(at + 0.04);
  }
}
