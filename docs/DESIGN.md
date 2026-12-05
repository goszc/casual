# Design do Casual — o que foi removido

O Casual passou por um “deslop”: uma limpeza deliberada dos padrões que fazem uma
interface parecer gerada por IA. A regra foi **tirar antes de colocar**.

## Os tells que estávamos repetindo

Pesquisa no Reddit (r/UI_Design, r/webdesign, r/ClaudeAI, r/vibecoding, r/LocalLLaMA)
aponta os mesmos sinais:

- gradiente roxo/azul e “glow” sem motivo;
- emoji como ícone e ícones de biblioteca em caixinhas arredondadas;
- cards com sombra grande em tudo, cantos muito arredondados;
- “eyebrow” em pílula acima de cada título;
- uma palavra do título em outra fonte/cor;
- serif display + creme + verde-sálvia (o visual “AI 2026”);
- muitos acentos, muitos tamanhos, espaçamento aleatório;
- ações escondidas só no hover;
- dashboard/rail demais para uma tarefa de conversa.

Trechos que guiaram a decisão:

> “AI slop usually lacks intention… the visual system doesn't hold up.”
> — r/webdesign

> “Overuse of icons and emojis… that one serif font that every AI startup seems to be using.”
> — r/UI_Design

> “Remove until it breaks; then add one thing back.”
> — r/UI_Design (paráfrase)

## O que o Casual faz agora

- **Dois temas:** claro (`paper`) e escuro (`ink`). Um acento vermelho, neutros frios.
- **Sem emoji e sem icon pack no chrome.** Agentes são monogramas (`L`, `G`, `E`);
  ações são texto (`Anexar`, `Ditar`, `Mídia`, `Copiar`).
- **Uma lista de conversas.** Não há seção “Chats” + “Agentes” + “Conversas” ao mesmo
  tempo. O agente atual fica no topo; a lista mostra o histórico.
- **Troca de agente no topo**, em um menu de texto. “Chat simples” é a primeira opção.
- **Sem rail de dashboard e sem barra de status.** Custos ficam em “Go %” no topo e no
  painel Custos; o rodapé da mensagem mostra os números da execução.
- **Superfícies planas**, bordas de 1px, sem sombra em cards, sem gradiente em botão.
- **Texto no comando:** título em Instrument Sans, prosa do assistente em Newsreader.
- **Textura discreta:** grão de papel a 4–5%, sem vinheta, sem watermark, sem glow.
- **Movimento curto:** 120–220ms, ease-out, e `prefers-reduced-motion` respeitado.
- **Espaçamento 4/8/16/24/32** e uma única borda de acento na data e na conversa ativa.

## O que foi removido nesta passagem

- o “C” gigante atrás da welcome;
- os gradientes e brilhos do bloco “Atelier”;
- o rail da direita;
- a barra de status duplicada;
- os ícones Kubai da navegação, do composer e dos diálogos;
- o seletor de emoji do agente;
- a pílula “HIGH” (virou texto);
- a terceira tema ametista (virou claro/escuro).

## Regras para a próxima tela

1. Uma ação primária por tela. Um acento.
2. Se um elemento não ajuda a decidir ou a agir, remova.
3. Não use emoji como ícone. Prefira monograma, número ou texto.
4. Não esconda ação essencial atrás de hover; no mobile, deixe o botão visível.
5. Não aninhe card dentro de card. Prefira uma linha e uma borda.
6. Use a mesma escala de espaço e no máximo dois tamanhos de texto por bloco.
7. Toda tela precisa de loading, vazio, erro e sucesso.
8. Contraste 4.5:1, foco visível, alvo de toque de 44px quando possível.
9. Movimento só para orientar; nada de bounce/stagger decorativo.
10. Se parecer “bonito de longe e confuso de perto”, está errado.

## Referências

- [How are people getting Claude to build beautiful UIs instead of generic AI slop?](https://www.reddit.com/r/ClaudeAI/comments/1ws9oix/)
- [7 UI Do's and Don'ts to keep Claude's UI from looking AI slop](https://www.reddit.com/r/ClaudeDesign/comments/1xovgex/)
- [Preventing the AI slop look](https://www.reddit.com/r/webdesign/comments/1uhuovu/)
- [How can you tell a design is AI?](https://www.reddit.com/r/UI_Design/comments/1uchh8o/)
- [Any advice to escape the AI slop web design look?](https://www.reddit.com/r/vibecoding/comments/1ubewk8/)
- [Best simple React interface for chat](https://www.reddit.com/r/LocalLLaMA/comments/1pq09aa/)

O antigo conjunto Kubai e os SVGs continuam no repositório apenas como legado de
componentes não usados; a interface visível não depende deles.
