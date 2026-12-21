/**
 * The interactive blocks a post can embed. In Markdown a block is a fenced code block whose
 * language is `demo` and whose first line is one of these ids:
 *
 * ```demo
 * tabular-timer
 * ```
 *
 * Kept free of React so the Markdown renderer and the editor's slash menu can read it.
 */
export const DEMOS = [
  { id: "tabular-digits", title: "Digit widths", description: "Proportional vs tabular digits, side by side." },
  { id: "tabular-timer", title: "Running timer", description: "A stopwatch that shows why changing numbers jitter." },
  { id: "tabular-table", title: "Numeric table", description: "A table with figure and alignment switches." },
  { id: "tabular-inline", title: "Numbers in a sentence", description: "Why running text keeps proportional digits." },
  { id: "tabular-mono", title: "Tabular vs monospace", description: "A live price in tabular digits or a mono font." },
  { id: "gap-cursor", title: "Hover through the gap", description: "A cursor runs down two menus; one loses the hover between links." },
  { id: "gap-click", title: "Clicks in the gap", description: "Click between links and see which clicks land, with hit areas shown." },
  { id: "gap-padding", title: "Gap, padding or ::before", description: "Three ways to space a menu and what each does to the hit area." },
  { id: "corner-pair", title: "Nested corners", description: "Two cards, same outer radius; only one inner corner fits." },
  { id: "corner-slider", title: "Padding vs inner radius", description: "Drag the padding and watch the corner circles share a center or not." },
  { id: "corner-ui", title: "Corners in real UI", description: "A card, tabs and a search field with the same or the concentric inner radius." },
  { id: "luck-streaks", title: "Which one is random?", description: "Two coin-flip sequences, one real and one made up; guess, then see the streaks." },
  { id: "luck-dentist", title: "Same portfolio, other zoom", description: "Drag the time scale and watch a good investment turn into noise." },
  { id: "stoic-control", title: "What's up to me", description: "Tap something outside your control and see the part of it that is yours." },
  { id: "stoic-weeks", title: "A life in weeks", description: "Eighty years as rows of weeks; drag your age." },
  { id: "luck-managers", title: "4,096 coin-flip managers", description: "Ten years of coin flips; a few never lose." },
] as const;

export type DemoId = (typeof DEMOS)[number]["id"];

export const isDemoId = (id: string): id is DemoId => DEMOS.some((d) => d.id === id);

/** What the renderer leaves in the HTML where a demo goes; Prose swaps it for the component. */
export const demoMarker = (id: string) => `<div class="demo" data-demo="${id}"></div>`;

export const DEMO_MARKER = /<div class="demo" data-demo="([a-z0-9-]+)"><\/div>/g;
