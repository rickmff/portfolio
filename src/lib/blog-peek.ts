/**
 * Looping clips for the hover card on the writing list, recorded from each post's own demo.
 * Posts with a demo use these instead of a painted banner. Files live in public/blog/peek/;
 * `pt` marks posts whose demo shows translated labels, so Portuguese gets its own take.
 */
const PEEKS: Record<string, { ratio: number; pt?: boolean }> = {
  "concentric-corners": { ratio: 640 / 234 },
  "luck-is-not-talent": { ratio: 640 / 426, pt: true },
  "nav-link-gaps": { ratio: 640 / 278 },
  "tabular-numbers": { ratio: 640 / 172, pt: true },
  "whats-up-to-me": { ratio: 640 / 398, pt: true },
};

export type PeekVideo = { src: string; ratio: number };

export function peekVideo(slug: string, intl: string): PeekVideo | null {
  const p = PEEKS[slug];
  if (!p) return null;
  const pt = p.pt && intl.startsWith("pt");
  return { src: `/blog/peek/${slug}${pt ? ".pt" : ""}.mp4`, ratio: p.ratio };
}
