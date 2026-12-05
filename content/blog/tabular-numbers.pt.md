Olhe o cronômetro abaixo por alguns segundos. As duas linhas mostram o mesmo tempo, na mesma fonte, no mesmo tamanho. Só uma delas treme.

```demo
tabular-timer
```

A diferença é uma linha de CSS: `font-variant-numeric: tabular-nums`. Voltei a ela lendo o [texto do Gustavo Fior sobre números tabulares](https://craft.gustavofior.com/tabular-numbers), parte da coleção Craft, sobre detalhes de interface. Ele me deu vontade de duas coisas: escrever sobre isso e fazer meu blog mostrar o efeito em vez de descrevê-lo. Este é o primeiro post do site com demos ao vivo.

## Algarismos têm duas larguras

A maioria das fontes de texto traz dois conjuntos de algarismos. Os proporcionais têm a largura do próprio desenho: o 1 é estreito, o 0 é largo. Os tabulares têm todos a mesma largura, então cada algarismo ocupa o mesmo espaço.

```demo
tabular-digits
```

Fui conferir a fonte deste site, a Geist. Os algarismos padrão dela são proporcionais: o 1 tem 384 unidades de largura e o 0 tem 663. Com os tabulares ligados, os dez têm 600. A especificação OpenType diz que larguras tabulares ["will generally, but not always, be the default"](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt#tag-tnum), ou seja, costumam ser o padrão, mas nem sempre. A Geist é um desses "nem sempre": aqui no site, qualquer número que muda treme se eu não pedir o outro conjunto.

## Frase pede proporcional, número que muda pede tabular

Algarismos proporcionais leem melhor dentro de uma frase, como "li 12 livros este ano". Ali, larguras iguais deixam buracos estranhos em volta do 1.

Os tabulares vão onde os números mudam ou se empilham:

- relógios, cronômetros e contagens regressivas
- contadores, placares e porcentagens
- preços e saldos que atualizam ao vivo
- qualquer coluna numérica de tabela

## Tabela pede grade

Numa coluna, larguras iguais viram uma grade vertical: unidade embaixo de unidade, dezena embaixo de dezena. Some o alinhamento à direita e números de tamanhos diferentes passam a dividir a mesma borda, então você compara grandezas de relance em vez de ler valor por valor.

```demo
tabular-table
```

Teste proporcional alinhado à esquerda, depois tabular alinhado à direita. Mesmos dados, muito menos esforço para o olho.

## Você não precisa de fonte monoespaçada

O reflexo comum quando os números tremem é trocar para uma fonte mono. Funciona, mas muda a voz do componente inteiro: um preço em mono ao lado de um título em sans parece ter vindo de outro produto. Os algarismos tabulares mantêm a fonte e corrigem só as larguras.

```css
.price,
.timer,
td.num {
  font-variant-numeric: tabular-nums;
}
```

No Tailwind é a classe `tabular-nums`. A propriedade funciona [em todos os navegadores principais desde janeiro de 2020](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric), e a [especificação CSS Fonts](https://www.w3.org/TR/css-fonts-4/#font-variant-numeric-prop) liga ela direto ao recurso OpenType `tnum`.

## Quando não faz nada

`tabular-nums` só liga algo que a fonte já tem. Se nada mudar, a fonte não tem o recurso `tnum`. Jogue o arquivo no [Wakamai Fondue](https://wakamaifondue.com) para ver o que ela suporta, ou use outra fonte para os números. E deixe desligado no texto corrido, onde um 1 tabular parece ter ficado sozinho.

## Por que este post tem demos

Um post sobre números que se mexem não se explica com screenshot. Então criei blocos interativos no meu blog: no editor eu digito `/demo`, escolho um e o post ganha um componente ao vivo, com as fontes e o estilo do próprio site. Os três aqui em cima são os primeiros.

Da próxima vez que um número tremer na sua interface, confira os algarismos antes de partir para uma fonte mono.

## Referências

1. Gustavo Fior, [Tabular Numbers](https://craft.gustavofior.com/tabular-numbers), Craft.
2. MDN, [font-variant-numeric](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric).
3. W3C, [CSS Fonts Module Level 4: numerical formatting](https://www.w3.org/TR/css-fonts-4/#font-variant-numeric-prop).
4. Microsoft, [OpenType feature tags: tnum](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt#tag-tnum).
5. [Wakamai Fondue](https://wakamaifondue.com), para inspecionar os recursos de uma fonte.
