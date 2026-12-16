Look at these two cards. Same outer radius, same padding. Only one fits.

```demo
corner-pair
```

## Two circles, two centers

Every rounded corner is a piece of a circle. With the same radius inside and out, the circles don't share a center. The border goes thin on the sides and thick in the corner.

Turn on the circles up there.

## The rule

Inner radius = outer radius − padding. Both circles now share a center, and the border stays even all the way around.

Drag the padding.

```demo
corner-slider
```

When the padding is bigger than the radius, the inner one hits zero. A square corner, and that's right.

## In real UI

A card with an image, tabs, a field with a button. Anywhere a round thing sits inside a round thing.

```demo
corner-ui
```

## The code

```css
.card {
  --radius: 24px;
  --pad: 8px;
  padding: var(--pad);
  border-radius: var(--radius);
}

.card > * {
  border-radius: max(0px, var(--radius) - var(--pad));
}
```

With a border, subtract it too. A pill inside a pill already fits on its own.

```prompt
---
name: concentric-corners
description: Find rounded elements nested inside other rounded elements with padding between them, and make the inner radius concentric (outer radius minus padding). Use when asked to polish corners, fix "fat" inner corners, or review border-radius in cards, tabs, inputs and buttons.
---

# Corners that don't fit

Goal: wherever a rounded element sits inside another rounded element, the inner radius equals the outer radius minus the space between them. The border looks the same width all the way around.

## 1. Learn the stack
- Tailwind (tailwind.config.*, @import "tailwindcss") or plain CSS / CSS modules / CSS-in-JS?
- Where do radius and spacing tokens live? (theme, CSS custom properties, design tokens)

## 2. Find the nested corners
Look for a rounded parent with padding (or an inset) and a rounded child that touches that padding:
- cards with an image, preview or inner panel
- segmented controls and tabs with a pill or highlight inside
- inputs with a button inside, search bars, chips with an avatar
- modals, popovers and menus with highlighted items
- buttons with an icon in a rounded badge
Skip: children that don't reach the padding edge, pills inside pills (999px already fits), and anything rounded on purpose for another reason.

## 3. Fix
- Inner radius = max(0, outer radius − padding − parent border width).
- Keep outer radius and padding in custom properties (--radius, --pad) on the parent and compute the child from them, so they never drift:
  border-radius: max(0px, var(--radius) - var(--pad));
- If the padding is bigger than the radius, the inner corner is square. That is correct.
- Tailwind: use an arbitrary value from the same tokens, e.g. rounded-[calc(var(--radius)-var(--pad))], or pick the token that matches the result. Keep the diff small.
- If the child's padding differs per side, use the padding on that corner's side.

## 4. Check
- Look at each fixed component zoomed in. The gap between the two curves should be the same at the corner as on the sides.
- Hover, active and focus states use the same inner radius.

## 5. Report
One line per component: outer radius, padding, old inner radius, new inner radius. Then what you skipped and why.
```
