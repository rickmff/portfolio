Look at this timer. Same font, same size. Only one of them shakes.

```demo
tabular-timer
```

Blame proportional digits. The fix is one line of CSS. The idea came from [this piece by Gustavo Fior](https://craft.gustavofior.com/tabular-numbers).

## Every digit has its own width

By default, the 1 is skinny and the 0 is wide. With tabular digits, they all get the same box.

```demo
tabular-digits
```

In Geist, the font on this site, the 1 is 384 units wide and the 0 is 663. Tabular ones are all 600.

## In a table, it becomes a grid

Flip the switches and watch the column line up.

```demo
tabular-table
```

Tabular and right-aligned: you compare values without reading each one.

## In a sentence, keep proportional

Mid-sentence, a tabular 1 leaves a gap.

```demo
tabular-inline
```

## You don't need a mono font

Mono fixes it too, but it changes the voice of the whole component.

```demo
tabular-mono
```

## The code

```css
.timer,
.price,
td.num {
  font-variant-numeric: tabular-nums;
}
```

In Tailwind it's the `tabular-nums` class, and it [works in every browser since 2020](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric).

If nothing changes, your font has no tabular digits. Drop the file into [Wakamai Fondue](https://wakamaifondue.com) and look for `tnum`.

## Let your AI do it

Copy the prompt and paste it into the AI you use on your project (Claude Code, Cursor, Codex…). It finds the shaking numbers and applies the fix.

```prompt
---
name: tabular-numbers
description: Find numbers that shake or misalign in this project's UI and fix them with tabular digits (font-variant-numeric: tabular-nums). Use when asked to fix jittery numbers or check numeric typography.
---

# Tabular numbers

Goal: every number that changes, or sits in a column, gives each digit the same width. Numbers inside sentences stay as they are.

## 1. Learn the stack
- Tailwind (tailwind.config.*, @import "tailwindcss") or plain CSS / CSS-in-JS?
- Which fonts render the numbers (font-family, next/font, @font-face)?

## 2. Find the numbers
Look for numbers that change or stack:
- clocks, timers, countdowns, durations, progress %
- counters, scores, badge counts, pagination totals
- prices, balances, live metrics, KPI tiles
- numeric table columns, chart axes and tooltips
- amount and code (OTP) inputs
Search hints: toLocaleString, Intl.NumberFormat, toFixed, setInterval, requestAnimationFrame, <table, <td, price, amount, total, count, timer.
Skip numbers in running text (paragraphs, headings, "12 books").

## 3. Fix
- Tailwind: add the tabular-nums class to the element that renders the number, or to the table or column.
- CSS: font-variant-numeric: tabular-nums; on that element or on one shared class (.num, td.num).
- Right-align numeric table columns and their headers.
- Don't switch to a monospace font to stop the shaking.
- Prefer one shared class to many inline styles. Keep the diff small.

## 4. Check the font
tabular-nums only works if the font has the OpenType tnum feature.
- If you can read the font file, list its features (for example with fontTools).
- If not, ask the user to drop the file into https://wakamaifondue.com and look for tnum.
- If a font has no tnum, say so and suggest one that has it. Don't fake it.

## 5. Report
One line per file and element changed, what you skipped and why, and any font without tnum. Then say where to see it: a page with a running timer, counter or numeric table.
```
