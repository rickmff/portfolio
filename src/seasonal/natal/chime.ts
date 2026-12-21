/*
 * The baubles' bell. Each bauble the pointer brushes (or a finger taps) plays the next note of the
 * chorus of Jingle Bells (James Lord Pierpont, 1857, public domain), so sweeping along the garland
 * spells out the tune; after a few seconds of quiet it starts again from the top. The last note is
 * answered by a little rising chord. Every sound is synthesised with Web Audio: a handful of sine
 * partials with the slightly stretched overtones of a small bell, plus a faint rattle of filtered
 * noise for the sleigh bells. Nothing loads.
 *
 * Browsers only let a page make sound after a click, tap or key press on it, and a hover is none
 * of those. So the AudioContext is created on the visitor's first mouse press or key press anywhere
 * on the page, and until then a hover stays silent and does not move the tune on. On a phone it is
 * created only by a tap on a bauble, so a tap elsewhere never claims the phone's audio. The session
 * is "ambient" where the browser supports it: it mixes with other audio and obeys the mute switch.
 */

const E = 76, F = 77, G = 79, D = 74, C = 72;

export const MELODY = [
  E, E, E, E, E, E, E, G, C, D, E,
  F, F, F, F, F, E, E, E, E, E, D, D, E, D, G,
  E, E, E, E, E, E, E, G, C, D, E,
  F, F, F, F, F, E, E, E, E, G, G, F, D, C,
];

const FINALE = [72, 76, 79, 84];
const RESTART_AFTER = 6000;

/** Overtones of the bell: ratio to the note, loudness, seconds to fade. */
const PARTIALS: [number, number, number][] = [
  [1, 1, 1.5],
  [2.01, 0.42, 0.9],
  [3.02, 0.2, 0.5],
  [4.17, 0.11, 0.3],
  [6.4, 0.05, 0.14],
  [8.9, 0.04, 0.05],
];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let rattle: AudioBuffer | null = null;
let step = 0;
let lastAt = -Infinity;

function audio() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.4;
    master.connect(ctx.destination);
    rattle = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.2), ctx.sampleRate);
    const data = rattle.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One bell stroke at `when` into `out`: `pan` from -1 (left) to 1 (right), `level` up to 1. */
export function bell(c: BaseAudioContext, out: AudioNode, noise: AudioBuffer, midi: number, when: number, pan = 0, level = 1) {
  const hz = 440 * 2 ** ((midi - 69) / 12);
  let dest: AudioNode = out;
  if (typeof c.createStereoPanner === "function") {
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(out);
    dest = p;
  }
  for (const [ratio, amp, fade] of PARTIALS) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = hz * ratio;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(amp * level * 0.32, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + fade);
    o.connect(g).connect(dest);
    o.start(when);
    o.stop(when + fade + 0.05);
  }
  for (const [delay, amp] of [
    [0, 0.05],
    [0.045, 0.03],
    [0.085, 0.018],
  ]) {
    const s = c.createBufferSource();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    s.buffer = noise;
    f.type = "bandpass";
    f.frequency.value = 7200;
    f.Q.value = 3;
    const at = when + delay;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(amp * level, at + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
    s.connect(f).connect(g).connect(dest);
    s.start(at);
    s.stop(at + 0.12);
  }
}

/** Call on a mouse press or key press: creates the bell so later hovers can ring it. */
export function prime() {
  audio();
}

/**
 * Call on every pointer lift. On a phone the press does not count as the gesture that unlocks
 * sound, the lift does, so a note queued on the press waits in a suspended context until this.
 */
export function unlock() {
  if (ctx?.state === "suspended") void ctx.resume();
}

/**
 * Plays the next note of the tune. Without `press` it only plays once sound is unlocked. Returns
 * null when nothing played, else whether that note finished the tune.
 */
export function chime(pan: number, press = false): boolean | null {
  if (!press && ctx?.state !== "running") return null;
  const c = audio();
  const out = master, noise = rattle;
  if (!c || !out || !noise) return null;
  const now = performance.now();
  if (now - lastAt > RESTART_AFTER) step = 0;
  lastAt = now;
  const t = c.currentTime + 0.01;
  bell(c, out, noise, MELODY[step], t, pan);
  step = (step + 1) % MELODY.length;
  if (step !== 0) return false;
  FINALE.forEach((m, i) => bell(c, out, noise, m, t + 0.32 + i * 0.09, pan * 0.5, 0.7));
  lastAt = -Infinity;
  return true;
}
