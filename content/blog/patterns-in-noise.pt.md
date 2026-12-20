Uma dessas linhas são 32 lançamentos reais de moeda. A outra eu inventei. Escolhe a aleatória.

```demo
luck-streaks
```

A maioria escolhe a inventada. Ela parece mais justa: troca de lado o tempo todo e nunca fica muito tempo num lado só. A real tem uma sequência longa, e sequência parece querer dizer alguma coisa.

É essa a ideia por trás de dois livros que li um atrás do outro, *O Andar do Bêbado*, do Leonard Mlodinow, e *Iludidos pelo Acaso*, do Nassim Taleb. O cérebro acha padrão no ruído, e depois conta uma história sobre ele.

[SUA HISTÓRIA: uma vez em que você viu um padrão que era só sorte]

## O acaso de verdade tem sequências

Quando pedem para as pessoas escreverem lançamentos de moeda aleatórios, elas [trocam de lado demais](https://doi.org/10.1198/tast.2009.07073). O acaso de verdade se repete mais do que a gente espera.

Aconteceu o mesmo com o iPod. Muita gente jurava que o shuffle tinha músicas favoritas. Estatísticos testaram e [não acharam sinal](https://doi.org/10.1198/tast.2009.07073) de que ele não fosse aleatório. Três músicas da mesma banda seguidas é só o aleatório sendo aleatório.

## De perto, é tudo ruído

O Taleb conta a história de um dentista com uma boa carteira: 15% ao ano em média, com 10% de volatilidade. Olhando uma vez por ano, ela está no azul quase sempre. Olhando a cada minuto, é cara ou coroa.

Arrasta a escala.

```demo
luck-dentist
```

Mesmo dinheiro, mesmo investimento. Só mudou o zoom. Quanto mais de perto você olha, mais você reage a ruído, e perder dói mais do que ganhar alegra. É o dashboard que atualiza a cada minuto, o teste A/B olhado de hora em hora, o app da corretora aberto o dia todo.

## Alguém sempre ganha

4.096 gestores de fundo. Todo ano cada um joga uma moeda: cara, bate o mercado; coroa, não bate. Dez anos.

```demo
luck-managers
```

Sobram uns poucos, e nenhum tem talento. Eles só jogaram moeda. Fora de contexto, dez anos seguidos parece genialidade, e alguém vai escrever um livro sobre o método deles.

O Mlodinow conta a versão real: Bill Miller, cujo fundo bateu o S&P 500 por 15 anos seguidos. A chance de *aquele* gestor fazer isso parece mínima. A chance de *algum* gestor fazer isso, entre milhares, ao longo de décadas, não é. Os dados de hoje mostram o mesmo: no [relatório de persistência de 2025](https://www.spglobal.com/spdji/en/spiva/article/us-persistence-scorecard) da S&P, só 4,5% dos fundos large-cap americanos que começaram acima da mediana ficaram lá todos os anos, menos que os 6,25% esperados por puro acaso.

## Quando a sequência é real

Nem todo padrão é ruído. A "mão quente" do basquete era o exemplo clássico de sequência falsa ([Gilovich, Vallone e Tversky, 1985](https://doi.org/10.1016/0010-0285(85)90010-6)). Trinta e poucos anos depois, dois economistas acharam um viés sutil no jeito de medir essas sequências. Corrigindo, a [mão quente aparece](https://doi.org/10.3982/ECTA14943).

Então a lição não é "tudo é sorte". É que o olho sozinho não sabe dizer. Para chamar algo de padrão, precisa de mais amostra do que parece necessário, e de um teste que não liga para a história.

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
