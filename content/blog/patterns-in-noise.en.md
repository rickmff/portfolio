One of these rows is 32 real coin flips. The other one I made up. Pick the random one.

```demo
luck-streaks
```

Most people pick the made-up one. It looks fairer: it switches often and never sits on one side for long. The real one has a long streak, and a streak looks like it means something.

That's the idea under two books I read back to back, Leonard Mlodinow's *The Drunkard's Walk* and Nassim Taleb's *Fooled by Randomness*. Our brain finds patterns in noise, and then tells a story about them.

[YOUR STORY: a time you saw a pattern that was only luck]

## Real chance has streaks

When people are asked to write random coin flips, their series [switch too often](https://doi.org/10.1198/tast.2009.07073). Real chance repeats itself more than we expect.

The same thing happened with the iPod. People swore shuffle had favorites. Statisticians tested it and [found no sign](https://doi.org/10.1198/tast.2009.07073) that it wasn't random. Three songs by the same band in a row is just what random does sometimes.

## Zoom in and it's all noise

Taleb tells the story of a dentist with a good portfolio: 15% a year on average, with 10% volatility. Seen once a year, it's up almost every time. Seen every minute, it's a coin.

Drag the scale.

```demo
luck-dentist
```

Same money, same investment. Only the zoom changed. The closer you look, the more you react to noise, and losses hurt more than gains feel good. That's a dashboard refreshing every minute, an A/B test checked every hour, a stock app open all day.

## Someone always wins

4,096 fund managers. Every year each one flips a coin: heads beats the market, tails doesn't. Ten years.

```demo
luck-managers
```

A handful are left, and none of them has skill. They just flipped. Out of context, though, ten years in a row looks like genius, and someone will write a book about their method.

Mlodinow tells the real version: Bill Miller, whose fund beat the S&P 500 for 15 years in a row. The odds of *that* manager doing it look tiny. The odds of *some* manager doing it, among thousands, over decades, aren't. Today's market data looks the same: in the S&P [2025 persistence report](https://www.spglobal.com/spdji/en/spiva/article/us-persistence-scorecard), only 4.5% of US large-cap funds that started above the median stayed there every year, below the 6.25% you'd expect from pure chance.

## When the streak is real

Not every pattern is noise. The "hot hand" in basketball was the classic example of a fake streak ([Gilovich, Vallone and Tversky, 1985](https://doi.org/10.1016/0010-0285(85)90010-6)). Thirty years later, two economists found a subtle bias in how those streaks were measured. Corrected, the [hot hand shows up](https://doi.org/10.3982/ECTA14943).

So the lesson isn't "everything is luck". It's that the eye can't tell on its own. To call something a pattern, you need more samples than feels necessary, and a test that doesn't care about the story.

```prompt
---
name: patterns-in-noise
description: Review how a project reads its metrics, experiments and dashboards, and flag conclusions that could be noise. Use when asked to check analytics, A/B tests, alerts or reports for small samples, peeking and survivorship.
---

# Patterns in noise

Goal: find places where this project (code, dashboards, docs or reports) treats noise as signal, and suggest the smallest fix for each.

## 1. Find where numbers turn into decisions
- A/B tests and feature flags with a winner rule
- dashboards, alerts and thresholds (error rate, conversion, latency)
- reports or docs that claim "X increased Y"
- rankings, leaderboards, "top performer" logic

## 2. Check each one
- Sample size: is there a minimum before a result is read? Is it computed or guessed?
- Peeking: is the test read or stopped early, many times, without a correction (sequential test, fixed horizon)?
- Time window: are short windows compared (hour, day) where the variance is larger than the effect?
- Multiple comparisons: many metrics or segments, and only the one that moved is reported?
- Survivorship: are only the winners (users, campaigns, funds, features) analysed, and the ones that dropped out ignored?
- Regression to the mean: is an action credited for a value that was extreme and would have come back anyway?
- Baseline: what would pure chance produce? Is it shown next to the result?

## 3. Report
For each finding: file or place, what the risk is, the smallest change (minimum sample, fixed horizon, wider window, a chance baseline, a holdout), and how sure you are. Don't change product behaviour; propose.
```
