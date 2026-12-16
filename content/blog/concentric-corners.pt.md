Olha esses dois cards. Mesmo raio por fora, mesmo padding. Só um encaixa.

```demo
corner-pair
```

## Dois círculos, dois centros

Todo canto arredondado é um pedaço de círculo. Com o mesmo raio dentro e fora, os círculos não dividem o centro. A borda fica fina nos lados e grossa no canto.

Liga os círculos ali em cima.

## A regra

Raio de dentro = raio de fora − padding. Os dois círculos passam a ter o mesmo centro, e a borda fica igual em toda a volta.

Arrasta o padding.

```demo
corner-slider
```

Se o padding passa do raio, o de dentro vira zero. Canto reto, e está certo.

## Na interface

Card com imagem, abas, campo com botão. Todo lugar com coisa redonda dentro de coisa redonda.

```demo
corner-ui
```

## O código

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

Com borda, desconta ela também. Pílula dentro de pílula já encaixa sozinha.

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
