# Ícones do Casual

O Casual não usa uma biblioteca de ícones. O conjunto é desenhado à mão em SVG, com uma
grade e um vocabulário próprios, em `app/src/components/Glyphs.tsx`.

A página visual fica em [`docs/icons.html`](icons.html). Abra no navegador para ver a
família inteira em 16 px, 32 px e 48 px, nos temas Papel e Tinta.

## Direção

- **Tinta, não clip-art.** Traço de 1,8 px, terminações redondas e cantos levemente
  cortados. O ícone parece desenhado com caneta, não baixado de um pacote.
- **Ponto de impressão.** Vários glifos têm um ponto deslocado (`search`, `globe`,
  `spark`, `mark`). É a assinatura visual da família.
- **Grade única.** Todos partem de `viewBox="0 0 24 24"`, com 2 px de margem e
  `currentColor`. Nada de cor fixa: o tema manda.
- **Peso óptico.** Ícones simples (chevron) ficam um pouco maiores; ícones densos
  (coins, film) ficam mais contidos. Nenhum parece mais claro que o vizinho.

## Especificação

| Item | Valor |
| --- | --- |
| Grade | 24 × 24 |
| Traço | 1,8 px |
| Terminações | redondas |
| Junções | redondas |
| Cor | `currentColor` |
| Margem | 2 px |
| Detalhe | ponto de tinta / canto cortado |
| Total | 61 glifos |

## Agentes

Os três agentes padrão trocam o emoji por um glifo:

| Agente | Glifo |
| --- | --- |
| Luna | lua crescentada com ponto |
| Grok | raio |
| Estúdio | claquete |

Emojis conhecidos (`🔎`, `✍️`, `🎓`, `🛠️`, `🎨`, `🧭`) também são traduzidos para o
glifo correspondente. Emojis fora do mapa continuam aparecendo — é escolha de quem cria
o agente.

## Como usar

```tsx
import { Search, Check, AgentGlyph } from "./components/Glyphs"

<Search />
<Check className="done" />
<AgentGlyph id="luna" emoji="🌙" />
```

Os nomes exportados imitam a API que o app já usava, então a troca de biblioteca foi
feita sem reescrever as telas.

## Créditos de processo

O fluxo veio de duas skills de geração de ícones, adaptadas para o design do Casual:

- [generate-icons](https://github.com/sergiobanhos/generate-icons) — style sheet,
  amostra pequena, depois o conjunto inteiro desenhado à mão.
- [icon-set-generator](https://github.com/jezweb/claude-skills) — grade fixa, regras de
  SVG, revisão de peso e página de preview.

Nenhum ícone de biblioteca foi copiado. Os caminhos são originais.
