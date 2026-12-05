Olha esse cronômetro. Mesma fonte, mesmo tamanho. Só um treme.

```demo
tabular-timer
```

A culpa é dos algarismos proporcionais. O conserto é uma linha de CSS. A ideia veio [deste texto do Gustavo Fior](https://craft.gustavofior.com/tabular-numbers).

## Cada algarismo tem sua largura

Por padrão, o 1 é magrinho e o 0 é largo. Com algarismos tabulares, todos ganham a mesma caixa.

```demo
tabular-digits
```

Na Geist, a fonte deste site, o 1 tem 384 unidades e o 0 tem 663. Nos tabulares, todos têm 600.

## Em tabela, vira grade

Troque os botões e veja a coluna se alinhar.

```demo
tabular-table
```

Tabular e alinhado à direita: dá para comparar valores sem ler um por um.

## Em frase, fica proporcional

No meio do texto, o 1 tabular deixa buraco.

```demo
tabular-inline
```

## Não precisa de fonte mono

A mono também resolve, mas muda a cara do componente inteiro.

```demo
tabular-mono
```

## O código

```css
.timer,
.price,
td.num {
  font-variant-numeric: tabular-nums;
}
```

No Tailwind é a classe `tabular-nums`, e [funciona em todo navegador desde 2020](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric).

Se nada mudar, sua fonte não tem tabulares. Jogue o arquivo no [Wakamai Fondue](https://wakamaifondue.com) e veja se aparece `tnum`.

## Deixa a IA fazer isso

Copie o prompt e cole na IA que você usa no seu projeto (Claude Code, Cursor, Codex…). Ela acha os números que tremem e aplica o conserto.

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
