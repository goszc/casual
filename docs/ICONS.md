# Ícones do Casual

O Casual usa a família **Kubai Icons — line** (MIT), com dois tons e uma pequena
animação por objeto no hover. A marca e o “X” de fechar são desenhados à mão para o
Casual não parecer um pacote de ícones qualquer.

![Interface com os ícones Kubai](preview.jpg)

## Por que Kubai

- **Desenho, não clip-art.** Cada ícone é um objeto reconhecível em uma grade de 24 px,
  com curvas redondas e um movimento próprio (a lua balança, o cadeado abre, a folha
  vira).
- **Dois tons de verdade.** O variant `line-duo` usa o traço principal em `currentColor`
  e as partes internas em um tom misturado com o fundo. O resultado tem profundidade sem
  virar ilustração colorida.
- **Funciona em 16–32 px.** É a faixa em que a interface vive; o traço é ajustável e a
  leitura continua limpa.
- **Licença MIT.** Sem pegadinha para projeto público.

## Especificação em uso

| Item | Valor |
| --- | --- |
| Família | Kubai Icons, estilo line |
| Grade | 24 × 24 |
| Traço | 2 px |
| Variante | `line-duo` |
| Cor | `currentColor` + `--kl-bg` do tema |
| Movimento | hover no ícone ou no botão (`data-kubai-trigger`) |
| Reduced motion | respeitado pela biblioteca |

O wrapper fica em [`app/src/components/Glyphs.tsx`](../app/src/components/Glyphs.tsx).
Ele fixa `strokeWidth={2}`, `variant="line-duo"` e `trigger="parent"` para todas as
telas, e exporta os nomes que a interface já usava.

```tsx
import { Search, Check, AgentGlyph } from "./components/Glyphs"

<Search />
<Check />
<AgentGlyph id="luna" emoji="🌙" />
```

## Cores por tema

O `line-duo` mistura o tom secundário com `--kl-bg`. No Casual ele aponta para o fundo
do tema, e cada tile de agente define o próprio fundo:

```css
:root {
  --kl-bg: var(--bg);
}
.avatar,
.stamp,
.welcome__stamp,
.rail__avatar,
.topbar__avatar {
  --kl-bg: color-mix(in srgb, var(--agent-color) 16%, var(--surface));
}
```

## Agentes

| Agente | Ícone Kubai |
| --- | --- |
| Luna | Moon |
| Grok | Zap |
| Estúdio | Clapperboard |

Emojis conhecidos (`🔎`, `✍️`, `🎓`, `🛠️`, `🎨`, `🧭`) são traduzidos para o ícone
correspondente. Emojis fora do mapa continuam aparecendo — é escolha de quem cria o
agente.

![Seletor de símbolos do agente](agent-editor.jpg)

## Marca

O “C” aberto com um ponto é desenhado à mão em SVG (não vem do Kubai). O “X” de fechar
também é um traço simples, porque um X dentro de um círculo lê como “cancelar”, não
como “fechar”.

## Créditos

- [Kubai Icons](https://icons.kubai.design/) — biblioteca e skill de desenho, MIT.
- [Kubai Icons no GitHub](https://github.com/kubai087/kubai-icons).

Os ícones existentes são da Kubai. A marca, o X e a composição da interface são do
Casual.
