Watch the timer below for a few seconds. Both rows show the same time, in the same font, at the same size. Only one of them shakes.

```demo
tabular-timer
```

The difference is one line of CSS: `font-variant-numeric: tabular-nums`. I came back to it reading Gustavo Fior's [piece on tabular numbers](https://craft.gustavofior.com/tabular-numbers), part of his Craft collection of interface details. It made me want two things: to write about it, and to make my blog able to show it instead of describing it. This is the first post on this site with live demos.

## Digits come in two widths

Most text fonts ship two sets of digits. Proportional figures take the width of their shape: a 1 is narrow, a 0 is wide. Tabular figures all share one width, so every digit gets the same slot.

```demo
tabular-digits
```

I checked the font this site uses, Geist. Its default digits are proportional: the 1 is 384 units wide and the 0 is 663. With tabular figures on, all ten are 600. The OpenType spec says tabular widths ["will generally, but not always, be the default"](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt#tag-tnum). Geist is one of the "not always": on this site, any number that changes jitters unless I ask for the other set.

## Sentences want proportional, changing numbers want tabular

Proportional figures read better inside a sentence, like "I read 12 books this year". Equal widths there leave odd gaps around the 1.

Tabular figures go where numbers change or stack:

- clocks, timers and countdowns
- counters, scores and percentages
- prices and balances that update live
- any numeric column in a table

## Tables want a grid

In a column, equal widths become a vertical grid: units under units, tens under tens. Add right alignment and numbers of different lengths share the same right edge, so you compare sizes at a glance instead of reading each value.

```demo
tabular-table
```

Try proportional and left-aligned, then tabular and right-aligned. Same data, much less work for the eye.

## You don't need a monospace font

The usual reflex when numbers jitter is to switch to a monospace font. It works, but it changes the voice of the whole component: a price in a mono font next to a title in a sans looks like it came from another product. Tabular figures keep the typeface and fix only the widths.

```css
.price,
.timer,
td.num {
  font-variant-numeric: tabular-nums;
}
```

In Tailwind it's the `tabular-nums` class. The property has worked [in every major browser since January 2020](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric), and the [CSS Fonts spec](https://www.w3.org/TR/css-fonts-4/#font-variant-numeric-prop) maps it straight to the OpenType `tnum` feature.

## When it does nothing

`tabular-nums` only turns on something the font already has. If nothing changes, the font has no `tnum` feature. Drop the file into [Wakamai Fondue](https://wakamaifondue.com) to see what it supports, or use another font for the numbers. And leave it off in running text, where a tabular 1 looks like it's standing alone.

## Why this post has demos

A post about numbers that move can't make the point with screenshots. So I added interactive blocks to my blog: in the editor I type `/demo`, pick one, and the post gets a live component in the site's own fonts and styles. The three above are the first ones.

Next time a number in your interface shakes, check the digits before you reach for a mono font.

## References

1. Gustavo Fior, [Tabular Numbers](https://craft.gustavofior.com/tabular-numbers), Craft.
2. MDN, [font-variant-numeric](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric).
3. W3C, [CSS Fonts Module Level 4: numerical formatting](https://www.w3.org/TR/css-fonts-4/#font-variant-numeric-prop).
4. Microsoft, [OpenType feature tags: tnum](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt#tag-tnum).
5. [Wakamai Fondue](https://wakamaifondue.com), to inspect a font's features.
