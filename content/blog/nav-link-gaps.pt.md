Olha o cursor descendo esses dois menus. Mesmos links, mesmo espaçamento. Só um pisca.

```demo
gap-cursor
```

## O vão é da lista

Com `gap`, o espaço entre os links é da lista, não de um link. O hover cai ali, e um clique ali não faz nada.

Tenta clicar entre os links.

```demo
gap-click
```

## Padding só muda o problema de lugar

Troca o `gap` por padding e tudo vira clicável. Mas o hover cresce junto, e o menu perde o respiro.

```demo
gap-padding
```

## A solução: um ::before no vão

Todo link menos o primeiro ganha um `::before` vazio do tamanho do vão. Pseudo-elemento recebe hover e clique como parte do link, então o vão passa a ser do link de baixo.

```css
.nav {
  --gap: 12px;
  display: flex;
  flex-direction: column;
  gap: var(--gap);
}

.nav a {
  position: relative;
}

.nav li + li a::before {
  content: "";
  position: absolute;
  inset-inline: 0;
  bottom: 100%;
  height: var(--gap);
}
```

## Em linha, vai para o lado

```css
.nav.row li + li a::before {
  inset-block: 0;
  inset-inline: auto 100%;
  width: var(--gap);
  height: auto;
}
```

Nada muda na tela. Se o link tiver `overflow: hidden`, para reticências por exemplo, o `::before` é cortado. Passa as reticências para um span dentro dele.

Vi primeiro num post do [Diego Haz](https://x.com/diegohaz/status/2129995311670051095).

```prompt
---
name: nav-link-gaps
description: Find menus and lists of links or buttons spaced with CSS gap or margins, where the space between items is dead, and make it hoverable and clickable with a ::before that fills the gap. Use when asked to fix hover flicker in menus or check click targets in lists of links.
---

# Dead space between links

Goal: in every list of adjacent clickable items, the space between two items belongs to one of them. The look stays exactly the same.

## 1. Learn the stack
- Tailwind (tailwind.config.*, @import "tailwindcss") or plain CSS / CSS modules / CSS-in-JS?
- Which components render menus and lists of links?

## 2. Find the lists
Look for clickable items that sit next to each other:
- nav menus, sidebars, tabs, segmented controls, toolbars, pagination
- dropdown, context and command menus
- footers and link columns
Spaced with: gap / row-gap / column-gap, space-y-* / space-x-*, gap-* on a flex or grid parent, or margins between siblings.
Skip: items that aren't clickable, cards in a grid with wide gutters, groups split on purpose by a divider or heading.

## 3. Fix
- Make the clickable element (a, button) position: relative.
- Every item but the first gets an empty ::before that covers the gap on the side of the previous item:
  - column: content: ""; position: absolute; inset-inline: 0; bottom: 100%; height: <gap>;
  - row: content: ""; position: absolute; inset-block: 0; inset-inline-end: 100%; width: <gap>;
- Keep the gap in one custom property (--gap) and use it for both, so spacing and hit area never drift.
- With margins instead of gap, use the margin size.
- Don't swap gap for padding unless the hover style is meant to grow.
- Tailwind: before: variants on the item, gated with not-first: (v4) or [&:not(:first-child)]:, or one small CSS rule. Keep the diff small.

## 4. Check
- overflow: hidden on the link or its parent li clips the ::before. Move the clipping (ellipsis) to an inner span.
- If ::before is already used, use ::after.
- Wrapped rows: the first item of a new line gets a ::before outside the list. Harmless, but say so.

## 5. Report
One line per component changed, what you skipped and why. Then say how to see it: move the cursor slowly down the menu. The hover should never blink, and a click between two links should open one of them.
```
