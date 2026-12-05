# Casual — Roadmap 200

**200 melhorias concretas para o próximo ciclo, priorizadas por impacto e esforço.**

Este documento substitui o roadmap de 100 ideias como fonte de trabalho. As 100 propostas originais foram preservadas e, quando necessário, reescritas com critério de aceite; outras 100 foram adicionadas, com foco em UI/UX, estados, acessibilidade, mobile, chat, memória, custos e confiabilidade. A coluna **Base** aponta o item original (`UI-01`, `CON-03`…) ou `NOVO`.

## Como ler

| Campo | Escala |
| --- | --- |
| **Impacto** | **P0** = resolve dor atual ou risco alto, entra agora; **P1** = alto valor, próximo bloco; **P2** = polimento ou aposta, depois. |
| **Esforço** | **S** = até 1 dia; **M** = 2–4 dias; **L** = 5 dias ou mais, normalmente com mais de uma área. |
| **Aceite** | Uma frase verificável. Se não der para testar, o item ainda não está pronto. |

**Composição:** 200 itens · 114 UI/UX/Design (57%) · 100 herdados do roadmap de 100 · 100 novos.

## Resumo por categoria

| # | Categoria | Itens | UI/UX | P0 | P1 | P2 | S | M | L |
| ---: | --- | ---: | :---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Fundação visual e design system | 24 | sim | 2 | 11 | 11 | 15 | 9 | 0 |
| 2 | Chat, composer e mensagens | 29 | sim | 7 | 18 | 4 | 6 | 17 | 6 |
| 3 | Estados, feedback e movimento | 19 | sim | 6 | 8 | 5 | 9 | 9 | 1 |
| 4 | Acessibilidade e teclado | 13 | sim | 3 | 6 | 4 | 10 | 3 | 0 |
| 5 | Mobile e responsivo | 14 | sim | 1 | 10 | 3 | 4 | 8 | 2 |
| 6 | Navegação, sidebar e organização | 15 | sim | 2 | 8 | 5 | 6 | 5 | 4 |
| 7 | Agentes, memória e contexto | 17 | — | 2 | 8 | 7 | 1 | 8 | 8 |
| 8 | Custos e inteligência de uso | 10 | — | 1 | 6 | 3 | 4 | 6 | 0 |
| 9 | Workspace, mídia e ferramentas | 12 | — | 3 | 5 | 4 | 0 | 5 | 7 |
| 10 | Automação e integrações | 12 | — | 2 | 6 | 4 | 0 | 3 | 9 |
| 11 | Confiança, segurança e dados | 15 | — | 4 | 9 | 2 | 0 | 9 | 6 |
| 12 | Confiabilidade, performance e operação | 20 | — | 6 | 8 | 6 | 2 | 15 | 3 |
| | **Total** | **200** | **114** | **39** | **103** | **58** | **57** | **97** | **46** |

## Pedidos desta rodada

| Pedido | Onde entrou |
| --- | --- |
| Ações de conversa por clique direito | IMP-037 |
| Arquivar e apagar com segurança | IMP-039, IMP-040, IMP-177 |
| Chats simples com contexto global | IMP-041 |
| Memória persistente do agente | IMP-130 |
| Run stats por mensagem (Build/modelo/duração/tok/s) | IMP-042, IMP-043 |
| Refresh de custo mais rápido | IMP-134 |
| Profundidade da análise de custos | IMP-135, IMP-136, IMP-141 |

## Onda 1 sugerida (P0)

Os P0 são a menor sequência que remove risco e melhora o uso diário sem esperar o roadmap inteiro. Começar por **confiabilidade e segurança** (estado atômico, sessão, aprovações, SSE), depois **chat diário** (run stats, chat simples, arquivar/apagar, reconexão, ações contextuais), e então **acessibilidade e mobile** (foco, teclado, composer, contraste).

| ID | Item | Esforço |
| --- | --- | :---: |
| IMP-003 | Contraste AA nos três temas | S |
| IMP-004 | Anel de foco único | S |
| IMP-025 | Editar e reenviar com fork | L |
| IMP-034 | Retomar após reconexão | M |
| IMP-037 | Ações por clique direito na conversa | M |
| IMP-039 | Arquivar conversa | M |
| IMP-040 | Apagar com segurança | M |
| IMP-041 | Chat simples com contexto global | L |
| IMP-042 | Run stats da mensagem | S |
| IMP-057 | Streaming que leitor de tela entende | M |
| IMP-058 | Central de atividade | M |
| IMP-059 | Erro com recuperação | M |
| IMP-060 | Banner offline/reconexão | S |
| IMP-062 | Estados otimistas de mensagem | M |
| IMP-071 | Error boundary por região | M |
| IMP-073 | Navegação completa por teclado | M |
| IMP-074 | Focus trap e restauração | S |
| IMP-083 | Foco preservado no streaming | M |
| IMP-092 | Composer acima do teclado | M |
| IMP-100 | Projetos com instruções | L |
| IMP-104 | Chat + workspace lado a lado | L |
| IMP-122 | Memory Inspector | M |
| IMP-130 | Memória persistente do agente | L |
| IMP-134 | Refresh de custo rápido | M |
| IMP-142 | Arquivos e diffs no app | L |
| IMP-148 | Checkpoint e rewind de arquivos | L |
| IMP-149 | Diff antes de aprovar | L |
| IMP-154 | Tarefas agendadas | L |
| IMP-161 | MCP Real Oficial no Estúdio | L |
| IMP-166 | Gerenciar permissões salvas | M |
| IMP-172 | Fechar bypass de login em túnel | M |
| IMP-173 | Dono da sessão em toda rota | M |
| IMP-178 | Redação de segredos | M |
| IMP-181 | Escrita atômica do estado | S |
| IMP-182 | Paginação de mensagens e conversas | M |
| IMP-184 | Aprovações persistentes | M |
| IMP-187 | Health profundo e timeouts | M |
| IMP-192 | Mensagens virtualizadas | M |
| IMP-198 | Recuperação após crash | M |

## 1. Fundação visual e design system

24 itens · UI/UX/Design · 2 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-001 | NOVO | **Hierarquia visual por tela.** Definir no máximo três níveis de leitura (título, seção, corpo) e remover competição entre topbar, thread, rail e status. | P1 | M | Cada tela tem um título dominante, seções escaneáveis e nenhum bloco disputa atenção com a mensagem. |
| IMP-002 | NOVO | **Tokens de design em um só lugar.** Centralizar cor, espaço, raio, sombra, tipografia e movimento em tokens CSS consumidos por todos os componentes. | P1 | M | Nenhum componente usa hex, px ou shadow solto; trocar um token muda a UI inteira. |
| IMP-003 | NOVO | **Contraste AA nos três temas.** Auditar texto, bordas, foco e estados contra WCAG AA em Papel, Tinta e Ametista. | P0 | S | axe/Lighthouse sem violação de contraste nos três temas e nos estados hover/focus. |
| IMP-004 | NOVO | **Anel de foco único.** Padronizar foco visível de 2px com contraste ≥ 3:1, inclusive dentro de menus, sheets e cards. | P0 | S | Tab percorre a tela e todo controle mostra um anel nítido, nunca o outline padrão do navegador. |
| IMP-005 | NOVO | **Ritmo de 4/8px.** Alinhar padding, gap e margens a uma escala de 4/8px para acabar com desalinhamentos de 1–3px. | P2 | S | Uma inspeção de espaçamento não encontra valores fora da escala nos componentes principais. |
| IMP-006 | UI-01 | **Densidade compacta e confortável.** Preferência global que reduz altura de linha, metadados e espaçamento sem quebrar leitura ou alvos de toque. | P1 | M | Alternar densidade muda a lista e o ledger; textos continuam legíveis e alvos ≥ 32px. |
| IMP-007 | UI-02 | **Leitura do meu jeito.** Escolha de fonte de leitura (serifada/humanista/dislexia), escala 90–150% e largura de 60–75ch por dispositivo. | P1 | M | Preferências persistem por dispositivo e o texto mantém largura confortável em desktop e mobile. |
| IMP-008 | UI-03 | **Temas com a sua cara.** Editor de tema com accent picker, contraste validado e import/export JSON; incluir Ametista como ponte do Hermes. | P2 | M | Um tema customizado pode ser criado, exportado, importado e volta a aplicar sem erro. |
| IMP-009 | NOVO | **Tema do sistema.** Opção “seguir sistema” que reage a prefers-color-scheme sem recarregar a página. | P2 | S | Mudar o tema do SO troca o app em até 1s e mantém a escolha manual quando existir. |
| IMP-010 | NOVO | **Escala tipográfica fluida.** Usar clamp() para títulos e corpo, com limites que funcionem de 320px a 1440px. | P1 | S | Em 390px nenhum título quebra ou corta; em 1440px a leitura não fica gigante. |
| IMP-011 | NOVO | **Números tabulares.** Aplicar font-variant-numeric: tabular-nums em custos, tokens, percentuais e durações. | P1 | S | Colunas de valores alinham à direita e não “dançam” quando o número muda. |
| IMP-012 | NOVO | **Ícones com tamanho óptico.** Definir tamanhos 12/14/16/20 e stroke consistente para os ícones Kubai/Lucide. | P2 | S | Ícones pequenos continuam nítidos em 2x e não misturam stroke 1.2 com 2.0 na mesma barra. |
| IMP-013 | NOVO | **Cor do agente consistente.** A cor do agente alimenta avatar, borda, destaque, gráfico e status com o mesmo token. | P1 | S | Trocar de agente muda todos os pontos de identidade de uma vez, sem sobras de cor antiga. |
| IMP-014 | NOVO | **Elevação e bordas.** Reduzir sombras a três níveis e uma borda padrão; remover sombras decorativas aleatórias. | P2 | S | Cards, menus e sheets usam somente os tokens de elevação; nenhum card tem sombra pesada sem motivo. |
| IMP-015 | NOVO | **Escala de raio.** Documentar raios 6/10/14/999 e aplicá-los em botões, cards, menus e sheets. | P2 | S | Componentes do mesmo tipo têm o mesmo raio; pills usam 999 e nunca 8px. |
| IMP-016 | NOVO | **Sistema de estados vazios.** Toda lista vazia tem título, explicação curta e ação primária, com variante para busca sem resultado. | P1 | M | Sidebar, paleta, custos e memória têm empty states distintos e acionáveis. |
| IMP-017 | NOVO | **Skeleton fiel ao conteúdo.** Skeletons com a forma e a altura do conteúdo final, sem salto de layout ao carregar. | P1 | S | CLS da thread fica abaixo de 0,1 ao abrir uma conversa longa. |
| IMP-018 | NOVO | **Superfícies do tema escuro.** Ajustar Tinta para três superfícies distinguíveis, bordas visíveis e texto AA. | P2 | M | Cards, sidebar e composer são distinguíveis sem depender só de sombra. |
| IMP-019 | NOVO | **Modo de alto contraste.** Preferência que reforça bordas, foco e remove transparências sem quebrar o layout. | P2 | M | Ativar alto contraste mantém todos os fluxos e eleva o contraste mínimo para 7:1 no texto. |
| IMP-020 | NOVO | **Estados de interação completos.** Garantir hover, active, selected e focus-visible distintos em botões, linhas e cards. | P1 | S | Nenhum controle muda só de cursor; o estado é visível em screenshot e por teclado. |
| IMP-021 | NOVO | **Desabilitado legível.** Em vez de opacity 0.4, usar cor e borda próprias para o estado desabilitado. | P1 | S | Botão desabilitado lê-se claramente e não parece um bug de contraste. |
| IMP-022 | NOVO | **Seleção e focus-within.** Estilizar seleção de texto e containers com foco em todos os temas. | P2 | S | Selecionar texto no thread e focar o composer mostra cores legíveis nos três temas. |
| IMP-023 | NOVO | **Snapshot visual.** Gerar snapshots de chat, ajustes, custos, agente e mobile; revisar diffs antes de merge. | P2 | M | Uma mudança de 2px em padding aparece no snapshot e exige aprovação. |
| IMP-024 | NOVO | **Marca, favicon e ícone PWA.** Refinar o mark para 16/32/180/512px e garantir favicon e ícone install em claro/escuro. | P2 | S | Ícone é legível em 16px e o PWA instalado usa a mesma marca. |

## 2. Chat, composer e mensagens

29 itens · UI/UX/Design · 7 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-025 | CON-01 | **Editar e reenviar com fork.** Editar mensagem do usuário cria um fork a partir dela e mantém o original acessível. | P0 | L | Editar e reenviar abre uma nova linha e o chat original continua recuperável. |
| IMP-026 | CON-02 | **Regenerar e comparar variantes.** Regenerar com carrossel 1/3, 2/3 e escolher a melhor; cada variante registra modelo e effort. | P1 | L | É possível alternar entre variantes sem perder as anteriores e ver o custo de cada uma. |
| IMP-027 | CON-03 | **Ramificar a partir daqui.** Criar fork completo ou até uma mensagem e continuar em paralelo. | P1 | L | A ação gera uma conversa filha com o trecho correto e um link de volta. |
| IMP-028 | CON-04 | **Citar trecho como contexto.** Selecionar texto e transformar em citação removível no próximo prompt. | P1 | M | O chip de citação mostra origem e trecho e pode ser removido antes do envio. |
| IMP-029 | CON-05 | **Buscar dentro da conversa.** Ctrl+F próprio com highlight, contador e navegação anterior/próximo, incluindo código e ledger. | P1 | M | Buscar uma palavra mostra N ocorrências e salta entre elas sem alterar o scroll geral. |
| IMP-030 | CON-06 | **Fixar fato no contexto.** Botão “lembrar disso” propõe uma linha para GLOBAL.md ou memória do agente com preview. | P1 | M | Aprovar cria a memória com origem e data; ignorar não altera nada. |
| IMP-031 | CON-07 | **Gauge de contexto e compactar.** Anel de contexto, alerta em 70/90% e compactação com preview do resumo. | P1 | M | O anel bate com os tokens da última resposta e a compactação mantém o original recuperável. |
| IMP-032 | CON-08 | **Anexos reais para PDF e planilha.** PDF, CSV, XLSX e DOCX com preview, contagem de páginas/linhas e extração antes de enviar. | P1 | L | Enviar um PDF mostra páginas e texto extraído; arquivos acima do limite falham com mensagem clara. |
| IMP-033 | CON-09 | **Redirecionar sem matar o turno.** Com turno ativo, oferecer “enviar agora” (steer no próximo passo) ou “enfileirar”. | P1 | L | A orientação aparece no ledger como ajuste do usuário e o turno continua. |
| IMP-034 | CON-10 | **Retomar após reconexão.** Ao reconectar, refazer a sessão, reconciliar por id e retomar o parcial sem duplicar. | P0 | M | Derrubar a rede no meio da resposta e voltar mostra uma única cópia da mensagem. |
| IMP-035 | SKL-02 | **Slash commands no composer.** Menu “/” com comandos do agente, descrição e argumentos; resultado no ledger. | P1 | M | Digitar / lista comandos, escolher um executa e o output aparece na conversa. |
| IMP-036 | FER-01 | **Referências @ de verdade.** @ com busca de arquivos/pastas, referência de git e URL; chips com tokens e ignores padrão. | P1 | M | Anexar uma pasta mostra contagem e estimativa de tokens e ignora node_modules por padrão. |
| IMP-037 | NOVO | **Ações por clique direito na conversa.** Menu contextual na linha da sidebar com abrir, renomear, fixar, arquivar, duplicar, exportar e apagar. | P0 | M | Clique direito abre o menu no cursor, com atalhos e item destrutivo separado. |
| IMP-038 | NOVO | **Ações por clique direito na mensagem.** Menu contextual com copiar, citar, ramificar, lembrar, exportar e denunciar resposta. | P1 | M | Clique direito em uma mensagem não seleciona texto e abre ações relevantes ao tipo de turno. |
| IMP-039 | NOVO | **Arquivar conversa.** Arquivar sem apagar, com filtro Arquivados, busca incluída e “Desarquivar” com undo. | P0 | M | A conversa sai da lista principal, continua buscável e volta com um clique. |
| IMP-040 | NOVO | **Apagar com segurança.** Confirmação com título/volume de mensagens, lixeira de 30 dias e undo de 10s. | P0 | M | Apagar exige confirmação, mostra o que será perdido e permite desfazer imediatamente. |
| IMP-041 | NOVO | **Chat simples com contexto global.** Modo sem agente, pasta ou tools: injeta GLOBAL.md, usa modelo escolhido e mostra badge “chat simples”. | P0 | L | Criar um chat simples não cria pasta de agente e o contexto global aparece no inspetor. |
| IMP-042 | NOVO | **Run stats da mensagem.** Rodapé de cada resposta com modo (Build/Plano), modelo, duração, tok/s e tokens in/out. | P0 | S | Os números aparecem em toda resposta concluída e conferem com a API de sessão. |
| IMP-043 | NOVO | **Detalhe expansível do run.** Expandir o rodapé mostra TTFT, cache, custo, tentativas, troca de modelo e duração por passo. | P1 | M | O detalhe abre sem sair da mensagem e explica de onde veio cada número. |
| IMP-044 | NOVO | **Action bar da mensagem.** Ações de copiar, citar, ramificar e ouvir aparecem no hover/focus sem cobrir o texto. | P1 | S | Em teclado, Tab alcança a action bar e o texto não se desloca ao aparecer. |
| IMP-045 | NOVO | **Modo Build/Plano no composer.** Alternador que muda o modo do próximo turno e aparece no run stats. | P1 | M | Trocar para Plano altera o modo enviado e o rodapé mostra Plano na resposta. |
| IMP-046 | NOVO | **Rascunho persistente.** Rascunho e anexos sobrevivem a reload, troca de conversa e reconexão, por dispositivo. | P1 | M | Recarregar a página restaura texto e anexos exatamente onde estavam. |
| IMP-047 | NOVO | **Estimativa antes de enviar.** Composer mostra tokens e custo estimado do rascunho, atualizando ao digitar e anexar. | P2 | S | A estimativa muda em até 300ms e usa o preço do modelo ativo. |
| IMP-048 | NOVO | **Fila visível e editável.** Mensagens na fila mostram posição, podem ser editadas/removidas e indicam quando entram no turno. | P1 | M | Enfileirar duas mensagens mostra 1/2 e 2/2 e permite remover a segunda. |
| IMP-049 | NOVO | **Modelo de teclado do composer.** Enter envia, Shift+Enter quebra linha, setas navegam histórico e Esc limpa com confirmação. | P2 | S | O comportamento é consistente e documentado no atalho de ajuda. |
| IMP-050 | NOVO | **Copiar como.** Menu para copiar Markdown, texto puro ou citação com origem. | P1 | S | Cada formato copia o conteúdo certo e confirma no botão. |
| IMP-051 | NOVO | **Anexos com progresso e retry.** Upload por arquivo com progresso, retry, erro individual e remoção que cancela o envio. | P1 | M | Um arquivo de 15MB mostra progresso e um erro de rede pode ser repetido sem reenviar os outros. |
| IMP-052 | NOVO | **Tempo e data consistentes.** Timestamps relativos no hover, absolutos no detalhe e separadores de dia claros. | P2 | S | Mensagens do mesmo dia ficam sob um único separador e o hover mostra a hora completa. |
| IMP-053 | NOVO | **Citações e links externos.** Links viram card com domínio e citações abrem a fonte em um painel lateral. | P2 | M | Passar o mouse mostra o domínio e clicar abre preview sem perder o chat. |

## 3. Estados, feedback e movimento

19 itens · UI/UX/Design · 6 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-054 | ONB-01 | **Primeiro dia guiado.** Fluxo de 3 telas: nome/estilo, o que a agente pode fazer sozinha e um teste real de baixo custo. | P1 | M | Um usuário novo termina o onboarding com GLOBAL.md e agente configurados em menos de 3 minutos. |
| IMP-055 | ONB-02 | **Importar do Hermes/OpenClaw.** Assistente lê SOUL/MEMORY/USER/skills, mostra preview e gera equivalentes sem copiar segredos. | P1 | L | Importar uma pasta mostra o que será criado, o que não mapeou e permite aplicar por partes. |
| IMP-056 | ONB-03 | **Estados vazios com contexto.** Três chips derivados de sessões/arquivos recentes preenchem prompt e agente. | P1 | S | Os chips refletem atividade real e um clique preenche o composer sem enviar. |
| IMP-057 | UI-07 | **Streaming que leitor de tela entende.** Região aria-live polite anunciando por parágrafo, foco no cartão de permissão e respeito a reduced-motion. | P0 | M | NVDA/VoiceOver lê blocos completos, não token a token, e o cartão de permissão recebe foco. |
| IMP-058 | UI-08 | **Central de atividade.** Sino com badge e lista agrupada por sessão: permissão, job concluído, falha e modelo caído. | P0 | M | A central mostra o pedido mais antigo, permite aprovar/negar e silenciar por agente. |
| IMP-059 | NOVO | **Erro com recuperação.** Toda tela de erro tem causa curta, “tentar de novo”, copiar diagnóstico e link para saúde. | P0 | M | Nenhum erro termina em texto morto; sempre existe uma ação de recuperação. |
| IMP-060 | NOVO | **Banner offline/reconexão.** Status offline no topo, reconexão automática e confirmação “reconectado” sem duplicar eventos. | P0 | S | Desligar a rede mostra o banner em 2s e reconectar o remove com aviso. |
| IMP-061 | NOVO | **Toasts hierárquicos.** Prioridade, duração e dedupe para sucesso/erro/aviso; no máximo três visíveis. | P1 | S | Dez toasts iguais viram um com contador; erro fica até ser fechado. |
| IMP-062 | NOVO | **Estados otimistas de mensagem.** Mostrar enviando/enviada/falhou com retry sem duplicar a mensagem. | P0 | M | Mensagem falha mostra retry e, ao repetir, aparece uma única vez no histórico. |
| IMP-063 | NOVO | **Undo universal.** Arquivar, apagar, pinar e renomear oferecem desfazer por 10s. | P1 | M | Após cada ação destrutiva, o toast tem “Desfazer” e restaura o estado anterior. |
| IMP-064 | NOVO | **Progresso cancelável.** Tarefas longas mostram etapa, ETA, custo parcial e botão cancelar. | P1 | M | Um job de 2 minutos mostra progresso e cancelar interrompe em até 2s. |
| IMP-065 | NOVO | **Confirmação inline.** Salvar mostra check no próprio botão por 2s em vez de toast redundante. | P2 | S | Salvar contexto/ajustes dá feedback local e não empilha toasts. |
| IMP-066 | NOVO | **Validação de formulário.** Erro junto ao campo, resumo no topo e foco no primeiro inválido. | P1 | S | Enviar agente sem nome mostra erro no campo e leva o foco para ele. |
| IMP-067 | NOVO | **Motion tokens.** Durações 120/200/320ms e easings documentados; nenhuma animação acima de 400ms. | P2 | S | As transições usam os tokens e não há animação bloqueante. |
| IMP-068 | NOVO | **Entrada e saída de modal.** Modal/sheet anima 160ms, não desloca o fundo e reverte ao fechar. | P2 | S | Abrir/fechar dez vezes não deixa overlay preso nem scroll do body alterado. |
| IMP-069 | NOVO | **Reduced motion completo.** Com prefers-reduced-motion, remover pulse, parallax e scroll suave sem perder estados. | P1 | S | O sistema em reduced-motion não tem animação contínua e os status ainda são claros. |
| IMP-070 | NOVO | **Cursor de streaming.** Cursor pisca sem layout shift, para ao concluir e não fica “pensando” eternamente. | P2 | S | Ao terminar, o cursor some em até 200ms e a altura do texto não muda. |
| IMP-071 | NOVO | **Error boundary por região.** Falha de componente mostra card de recuperação e mantém sidebar/composer utilizáveis. | P0 | M | Um erro no rail não derruba o chat; recarregar a região resolve sem perder rascunho. |
| IMP-072 | NOVO | **Checklist de primeira vez.** Checklist de 4 passos (contexto, agente, modelo, primeiro chat) com progresso dispensável. | P2 | M | O checklist marca o que já existe e some quando o usuário escolhe dispensar. |

## 4. Acessibilidade e teclado

13 itens · UI/UX/Design · 3 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-073 | NOVO | **Navegação completa por teclado.** Tab/Shift+Tab percorre sidebar, thread, composer e menus na ordem visual, sem armadilhas. | P0 | M | É possível abrir uma conversa, trocar de agente e enviar sem tocar no mouse. |
| IMP-074 | NOVO | **Focus trap e restauração.** Abrir modal/sheet prende o foco; fechar devolve ao botão que abriu. | P0 | S | Depois de fechar Ajustes com Esc, o foco volta para “Ajustes” na sidebar. |
| IMP-075 | NOVO | **Roving tabindex.** Setas navegam menus, swatches, símbolos e tabs; Home/End vão ao extremo. | P1 | S | No seletor de modelo, ↓ percorre linhas e Esc devolve o foco ao botão. |
| IMP-076 | NOVO | **Skip link.** Primeiro Tab oferece “Ir para o composer” e “Ir para a conversa”. | P1 | S | O link aparece no primeiro Tab e leva ao destino sem passar por 20 botões. |
| IMP-077 | NOVO | **Ajuda de atalhos.** Sheet com todos os atalhos, busca e opção de imprimir, acessível pelo menu e por “?”. | P1 | S | A lista cobre Ctrl+K, Ctrl+B, Esc, Enter e navegação de menus. |
| IMP-078 | NOVO | **Enter configurável.** Preferência Enter envia / Ctrl+Enter envia, persistida e indicada no composer. | P2 | S | Trocar a preferência muda o hint do composer e vale após reload. |
| IMP-079 | NOVO | **Escape em camadas.** Esc fecha apenas a camada do topo: menu → sheet → palette, nunca tudo de uma vez. | P1 | S | Com menu e sheet abertos, o primeiro Esc fecha só o menu. |
| IMP-080 | NOVO | **Nomes de ícones.** Nenhum botão só-ícone sem aria-label e tooltip; axe sem “button-name”. | P1 | S | A varredura axe não encontra botão sem nome acessível. |
| IMP-081 | NOVO | **Landmarks e headings.** Main/nav/aside/footer e sequência h1→h2 sem saltos. | P1 | S | O leitor de tela lista navegação, conversa e composer como regiões distintas. |
| IMP-082 | NOVO | **Menu de contexto por teclado.** Shift+F10 abre o menu da conversa/mensagem e o foco entra no primeiro item. | P2 | S | O menu abre no item focado e Esc o fecha devolvendo o foco. |
| IMP-083 | NOVO | **Foco preservado no streaming.** Atualização de mensagens não rouba foco nem move o caret do composer. | P0 | M | Digitar enquanto a resposta chega mantém o caret e o scroll do usuário. |
| IMP-084 | NOVO | **Tabelas semânticas.** Custos usam th/scope/caption e valores têm unidade no cabeçalho. | P2 | S | O leitor anuncia “Entrada, 12 mil tokens” em vez de células soltas. |
| IMP-085 | NOVO | **Matriz de acessibilidade.** Testes NVDA, VoiceOver, zoom 200% e contraste documentados por release. | P2 | M | Cada release registra os quatro testes e bugs abertos com dono. |

## 5. Mobile e responsivo

14 itens · UI/UX/Design · 1 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-086 | MOB-01 | **PWA instalável.** Manifest, ícones, service worker e shell offline; abrir em standalone. | P1 | M | Instalar na tela inicial abre sem barra do navegador e mantém o tema. |
| IMP-087 | MOB-02 | **Aviso quando precisa de você.** Web Push/ntfy para permissão pendente, terminou e falhou, com deep link para a mensagem. | P1 | L | Uma permissão pendente gera notificação e o clique abre o cartão correto. |
| IMP-088 | MOB-03 | **Barra inferior de navegação.** Chats, Agentes, Atividade e Ajustes com badge e gesto de voltar. | P1 | M | A barra não cobre o composer nem a safe area e o badge reflete pendências. |
| IMP-089 | MOB-04 | **Voz contínua e leitura em voz alta.** STT contínuo e TTS pt-BR com voz por agente e botão parar. | P2 | L | É possível ditar uma frase longa e ouvir a resposta sem tocar na tela. |
| IMP-090 | MOB-05 | **PWA share target.** Receber texto/imagem do sistema, escolher agente e cair no composer. | P1 | M | Compartilhar uma foto no Android abre o Casual com anexo pronto. |
| IMP-091 | NOVO | **Polimento da gaveta.** Swipe para abrir, scrim, foco preso, safe-area e fechamento automático ao trocar conversa. | P1 | M | A gaveta abre/fecha por gesto e botão, sem scroll do fundo e sem corte no notch. |
| IMP-092 | NOVO | **Composer acima do teclado.** Composer sticky, altura preservada e botão enviar visível quando o teclado abre. | P0 | M | Em 390×844 com teclado aberto, o composer e o botão enviar continuam visíveis. |
| IMP-093 | NOVO | **Sheets full-height e tabelas em cards.** No mobile, sheets ocupam 100dvh, tabelas viram cards e ações ficam fixas no rodapé. | P1 | M | Custos e Ajustes cabem em 390px sem scroll horizontal e com ação primária sempre visível. |
| IMP-094 | NOVO | **Long-press nas mensagens.** Long-press abre ações da mensagem com haptic e sem selecionar texto. | P1 | M | Segurar uma bolha 500ms abre o menu e o texto não fica selecionado. |
| IMP-095 | NOVO | **Swipe na linha da conversa.** Swipe revela pin/arquivar/apagar com confirmação e undo. | P1 | M | Arrastar 40px revela ações; soltar no limite executa com feedback. |
| IMP-096 | NOVO | **Layout em paisagem.** Em 844×390 a sidebar vira rail, o composer continua visível e o rail some. | P2 | S | Girar o telefone não cria overflow e a conversa continua utilizável. |
| IMP-097 | NOVO | **Guarda de 390px.** Em 320–430px não há overflow horizontal; tabelas e código têm scroll próprio. | P1 | S | Um teste de 320/360/390/430px mostra scrollWidth igual à viewport. |
| IMP-098 | NOVO | **Model picker mobile.** Menu de modelo vira sheet full-height com busca, safe-area e fechar por gesto. | P1 | S | O picker cobre a tela, lista todos os modelos e não sai da viewport. |
| IMP-099 | NOVO | **Status mobile compacto.** Rodapé vira uma linha com status, modelo e custo; detalhes no sheet de sessão. | P2 | S | Em 390px o status não quebra linha e o toque abre os detalhes. |

## 6. Navegação, sidebar e organização

15 itens · UI/UX/Design · 2 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-100 | ORG-01 | **Projetos com instruções.** Projetos com nome, cor, instruções, arquivos e agente/modelo padrão; nova conversa entra no projeto. | P0 | L | Criar um projeto e abrir um chat nele injeta as instruções e mostra o projeto na topbar. |
| IMP-101 | ORG-02 | **Tags e fixados.** Fixar no topo, tags coloridas e filtro por tag, com limite de pins. | P1 | M | Fixar uma conversa a mantém no topo após reload e o filtro por tag a encontra. |
| IMP-102 | ORG-03 | **Busca no conteúdo.** Índice local full-text com snippet, filtro por agente/data e salto para a mensagem. | P1 | L | Buscar uma frase dita há 100 mensagens mostra o trecho e abre o chat na posição. |
| IMP-103 | ORG-04 | **Arquivar, duplicar e importar.** Arquivar sem apagar, duplicar para experimentar, exportar MD/JSON e importar com IDs novos. | P1 | M | Duplicar cria uma cópia independente; importar não colide com IDs existentes. |
| IMP-104 | UI-04 | **Chat + workspace lado a lado.** Painel redimensionável com workspace/arquivos/diffs; lembra largura e aba por sessão. | P0 | L | Arrastar a divisória funciona e reabrir a sessão restaura a largura. |
| IMP-105 | UI-05 | **Modo foco.** Atalho esconde navegação, centraliza a leitura e deixa só o composer; Esc restaura. | P2 | S | O modo foco não esconde o botão de parar e Esc volta ao layout anterior. |
| IMP-106 | UI-06 | **Abas de conversa.** 2–5 abas estilo navegador, reordenar e Ctrl+Tab, com estado por sessão. | P2 | L | Cinco abas mantêm SSE e scroll independentes sem vazar memória. |
| IMP-107 | NOVO | **Agrupamento e preview.** HOJE/ONTEM/7 DIAS com última mensagem, hora e grupos colapsáveis. | P1 | S | A sidebar mostra preview da última mensagem e o grupo lembra se está colapsado. |
| IMP-108 | NOVO | **Sidebar colapsável.** Colapsar para rail de ícones e lembrar largura/estado por dispositivo. | P1 | M | O estado colapsado persiste após reload e não corta badges. |
| IMP-109 | NOVO | **Seleção em massa.** Ctrl/Cmd+clique seleciona vários chats e abre barra para arquivar/apagar/exportar. | P2 | M | Selecionar três conversas e arquivar remove todas com um único undo. |
| IMP-110 | NOVO | **Indicador de não lido.** Ponto/contador por conversa que some ao abrir e sincroniza entre dispositivos. | P1 | S | Uma resposta nova marca o chat e o badge zera ao abrir em qualquer dispositivo. |
| IMP-111 | NOVO | **Barra de filtros.** Fixados/Arquivados/Agente/Projeto com contagem e limpar filtros. | P1 | S | Os filtros combinam entre si e mostram a contagem do resultado. |
| IMP-112 | NOVO | **Operadores na paleta.** Paleta aceita agente:, projeto:, tag:, antes: e is:arquivado. | P2 | M | Digitar agente:luna filtra chats e comandos coerentes. |
| IMP-113 | NOVO | **Breadcrumb e voltar.** Topbar mostra agente/projeto/conversa e Alt+← volta ao chat anterior. | P1 | S | Navegar por três chats e Alt+← retorna na ordem, sem perder rascunho. |
| IMP-114 | NOVO | **Arrastar para reordenar.** Pins e projetos reordenáveis com placeholder e persistência. | P2 | S | Arrastar um pin para cima mantém a ordem após reload. |

## 7. Agentes, memória e contexto

17 itens · Produto · 2 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-115 | AGE-01 | **Avatar por imagem.** Upload PNG/JPG com recorte quadrado, fallback emoji e armazenamento em WebP. | P2 | M | Uma imagem vira avatar 256px, o emoji continua como fallback e remover restaura. |
| IMP-116 | AGE-02 | **Duplicar agente.** Duplicar com nome/pasta novos, persona/modelo/autonomia e sem histórico. | P2 | S | A cópia abre com os mesmos ajustes e uma pasta vazia própria. |
| IMP-117 | AGE-03 | **Passar o bastão entre agentes.** Criar sessão filha com contexto resumido e devolver o resultado ao chat original. | P1 | L | Chamar o Estúdio a partir da Luna cria um filho e o resultado aparece citado no pai. |
| IMP-118 | AGE-04 | **Mesa-redonda de agentes.** Sessão em grupo com 2–3 agentes, papéis e duas rodadas, escolhendo quem responde. | P2 | L | Cada agente fala uma vez por rodada e o custo total é mostrado antes de começar. |
| IMP-119 | AGE-05 | **Packs prontos por assunto.** Packs Minecraft/Fabric, RE/Ghidra, Vídeo/Real Oficial, Pesquisa e Escrita. | P1 | M | Aplicar um pack preenche persona, modelo e skills sugeridas, sem prometer tool inexistente. |
| IMP-120 | AGE-06 | **Jobs em segundo plano.** Rodar em background com sessão própria, status, custo, notificação e cancelar. | P1 | L | Fechar a aba não mata o job e o painel mostra resultado e custo ao voltar. |
| IMP-121 | MEM-01 | **Memória que se escreve sozinha.** Ao fim da conversa, propor 1–3 fatos novos para aprovar/editar/ignorar no inspector. | P1 | L | A proposta aparece com origem e custo baixo; nada é salvo sem aprovação. |
| IMP-122 | MEM-02 | **Memory Inspector.** Tela com memória global/agente, busca, origem, editar/remover e “esquecer isso”. | P0 | M | Toda memória mostra de onde veio e pode ser removida em dois cliques. |
| IMP-123 | MEM-03 | **Memória por projeto e assunto.** Escopos global/projeto/agente; o prompt recebe só o aplicável e mostra o que entrou. | P1 | L | Um chat de projeto não recebe memória de outro projeto e o inspetor lista o que foi usado. |
| IMP-124 | MEM-04 | **Lembretes e esquecimento.** Nudge a cada N conversas, detecção de conflito e comando “esqueça X”. | P2 | M | Uma memória conflitante oferece substituir e “esqueça X” remove com confirmação. |
| IMP-125 | MEM-05 | **Importar e exportar memória.** Exportar GLOBAL.md + memórias em MD/JSON e importar de Hermes/OpenClaw com preview. | P2 | M | O export abre em outro app e o import marca o que não mapeou. |
| IMP-126 | SKL-01 | **Gerenciador de skills.** Listar skills, descrição, categoria e toggle; instalar/atualizar com log e efeito na próxima sessão. | P1 | L | Desligar uma skill a remove do prompt seguinte e o log mostra a origem. |
| IMP-127 | SKL-03 | **Skill sugerida pelo contexto.** Chip “usar skill X” quando a mensagem casa, com autoinvoke desligado por padrão. | P2 | M | O chip aparece em casos claros, pode ser dispensado e não altera o prompt sozinho. |
| IMP-128 | SKL-04 | **Salvar conversa como skill.** Gerar SKILL.md com passos, ferramentas e armadilhas; revisar antes de instalar. | P2 | L | A skill gerada abre em preview, é editável e só instala após aprovação. |
| IMP-129 | TRU-06 | **Inspetor de contexto.** Painel “o que o agente sabe” com SOUL, memória, AGENTS.md, anexos e resumo, tokens e origem. | P1 | M | O painel lista cada fonte e seu custo e permite desligar uma fonte só naquela sessão. |
| IMP-130 | NOVO | **Memória persistente do agente.** Cada agente tem MEMORY.md carregado sempre, com origem, pin, esquecimento e detecção de conflito. | P0 | L | Fechar e reabrir o app mantém a memória; o inspetor mostra o que entrou no prompt e permite esquecer. |
| IMP-131 | NOVO | **Seletor de agente com modo simples.** Switcher mostra agentes, “Chat simples”, recentes e custo médio; troca sem perder rascunho. | P1 | M | Trocar de agente mantém o rascunho e o chat simples não cria pasta nem tools. |

## 8. Custos e inteligência de uso

10 itens · Produto · 1 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-132 | OPS-06 | **Previsão de cota e teto por agente.** Burn-rate de 7 dias, “nesse ritmo acaba em X dias”, alerta em 80% e teto diário. | P1 | S | O painel mostra a faixa prevista e o teto bloqueia com aviso antes de estourar. |
| IMP-133 | OPS-05 | **Fallback de modelo com aviso.** Cartão “limite atingido; continuar com X (estimativa Y)” preserva contexto e registra a troca. | P1 | M | A troca nunca é silenciosa: o badge do modelo real e o log mostram o fallback. |
| IMP-134 | NOVO | **Refresh de custo rápido.** Atualizar custo por SSE em até 2s após cada turno, com “atualizado há Xs” e refresh manual. | P0 | M | Após terminar uma resposta, o custo muda em ≤2s sem reabrir a folha. |
| IMP-135 | NOVO | **Profundidade da análise de custos.** Três níveis: resumo, plano de economia e simulação; cada um mostra premissas, porquê e confiança. | P1 | M | A análise responde “por que”, lista premissas e separa fato de estimativa. |
| IMP-136 | NOVO | **Simulador de economia.** Simular troca de modelo/effort e mostrar economia mensal sem executar prompts. | P2 | M | Mover o slider de modelo mostra economia projetada e custo por resposta. |
| IMP-137 | NOVO | **Tabela de custos comparável.** Ordenar/filtrar por provedor, preço, contexto e custo por resposta; comparar dois modelos. | P1 | S | A tabela ordena por qualquer coluna e fixa dois modelos lado a lado. |
| IMP-138 | NOVO | **Teto por agente/dia.** Orçamento diário/mensal por agente com bloqueio suave e aviso em 80%. | P1 | M | Definir R$ 10/dia bloqueia o próximo turno ao atingir o limite e oferece modelo grátis. |
| IMP-139 | NOVO | **Alerta de anomalia.** Detectar gasto 2× acima da média e mostrar turno/modelo responsável. | P2 | M | Um pico de custo gera alerta com link para o turno e para o modelo usado. |
| IMP-140 | NOVO | **Exportar usage.** Exportar CSV/JSON por período, agente e modelo com totais conferíveis. | P2 | S | O CSV abre em planilha e a soma bate com o total mostrado no app. |
| IMP-141 | NOVO | **Guarda de orçamento antes do envio.** Avisar se o custo estimado estoura o teto e oferecer modelo mais barato antes de enviar. | P1 | S | Com teto baixo, o composer avisa e permite trocar o modelo em um clique. |

## 9. Workspace, mídia e ferramentas

12 itens · Produto · 3 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-142 | WRK-01 | **Arquivos e diffs no app.** Árvore da pasta do agente, preview, diff do turno, download e abrir no Explorer. | P0 | L | É possível navegar na pasta, ver o diff do turno e abrir o arquivo sem sair do Casual. |
| IMP-143 | WRK-02 | **Editor inline.** Editar/salvar texto com highlight, Ctrl+S e aviso de alteração externa. | P1 | L | Salvar um arquivo mostra confirmação e detecta se o agente o alterou por fora. |
| IMP-144 | WRK-03 | **Terminal embutido.** PTY no painel com aprovação, histórico, cores e botão parar, separado do shell do agente. | P2 | L | O terminal só abre após confirmação e o botão parar encerra o processo. |
| IMP-145 | WRK-04 | **Git no painel.** Branch atual, contagem de modificados e diff por arquivo, somente leitura no início. | P1 | M | O painel mostra branch/dirty e abre o diff sem rodar comando destrutivo. |
| IMP-146 | WRK-05 | **Artifacts e canvas.** Detectar HTML/React/Three e abrir preview sandbox com refresh, código e download. | P1 | L | Um bloco de código gera canvas isolado e refresh sem executar script fora do sandbox. |
| IMP-147 | WRK-06 | **Arrastar em qualquer lugar.** Overlay de drop na janela, colar imagem e fila de upload com progresso/erro. | P2 | M | Arrastar um arquivo para qualquer ponto do chat abre o overlay e anexa. |
| IMP-148 | WRK-07 | **Checkpoint e rewind de arquivos.** Snapshot antes de cada turno que escreve e restauração com preview do diff. | P0 | L | Restaurar um checkpoint volta os arquivos e mantém o chat intacto. |
| IMP-149 | WRK-08 | **Diff antes de aprovar.** Cartão de permissão mostra diff por arquivo/hunk com aceitar todos ou só um hunk. | P0 | L | Aprovar uma edição mostra exatamente o que muda antes do clique. |
| IMP-150 | WRK-09 | **Projetos e worktrees.** Vincular conversa a um diretório e criar worktree de experimento com setup/remoção. | P1 | L | Um experimento roda em worktree separada e pode ser removido após revisar o diff. |
| IMP-151 | MID-01 | **Galeria de mídia.** Galeria por tipo/sessão com preview, download, renomear e arrastar para o composer. | P2 | M | Uma imagem gerada aparece na galeria e pode ser reusada sem procurar pasta. |
| IMP-152 | FER-02 | **MCP em modo código.** Toggle por servidor troca o catálogo por uma meta-tool e mostra erros no ledger. | P1 | M | Ativar code mode reduz o contexto e uma chamada inválida aparece como erro legível. |
| IMP-153 | FER-03 | **Formulários ricos.** Card com texto, número, boolean, multiselect e link, respondendo pelo endpoint. | P2 | M | Um form de brief de vídeo envia todos os campos e aparece no histórico. |

## 10. Automação e integrações

12 itens · Produto · 2 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-154 | AUT-01 | **Tarefas agendadas.** Job com prompt, cron e entrega (local/Telegram); pausar, editar, rodar agora e histórico. | P0 | L | Um job diário executa no horário, mostra streaming e pode ser pausado sem perder o histórico. |
| IMP-155 | AUT-02 | **Briefing matinal.** Job às 8h resume agenda, cota, projetos parados e notícias de interesse. | P1 | M | O briefing chega como primeira mensagem do dia e não repete o mesmo conteúdo. |
| IMP-156 | AUT-03 | **Vigiar pasta/projeto.** Quando arquivo mudar ou build falhar, investigar e enviar resumo com diff. | P1 | L | Uma mudança em src gera um resumo em até 2 min, com debounce e limite/hora. |
| IMP-157 | AUT-04 | **Lembretes e tarefas.** Lista simples com data, notificação e vínculo a uma conversa; agente cria/conclui. | P2 | M | “Me lembra amanhã” cria uma tarefa e a notificação abre o chat de origem. |
| IMP-158 | AUT-05 | **Regras quando X, faça Y.** Gatilhos cota/build/arquivo/permissão com ação avisar, resumir ou abrir chat e dry-run. | P2 | L | Criar uma regra mostra o que ela faria em dry-run antes de ativar. |
| IMP-159 | AUT-06 | **Missões /goal.** Card com objetivo, progresso, teto de passos/dólares, pausar/retomar/limpar. | P1 | L | Uma missão para ao atingir o teto e mostra o gasto parcial. |
| IMP-160 | AUT-07 | **Verificador pós-tarefa.** Checagem em +5–10 min de URL/arquivo/API, reportando só falhas. | P2 | M | Um deploy quebrado gera um cartão de falha com link e hora da checagem. |
| IMP-161 | INT-01 | **MCP Real Oficial no Estúdio.** Adicionar o MCP via mcp-remote, expor status/login e dar as tools ao Estúdio com confirmação de custo. | P0 | L | O Estúdio lista as tools, mostra status e pede confirmação antes de gastar crédito. |
| IMP-162 | INT-02 | **Gerenciador de MCP.** Listar servidores, status, ferramentas e última falha; conectar/desconectar e abrir OAuth. | P1 | L | Um servidor caído aparece com erro e botão reconectar; nenhum token é exibido. |
| IMP-163 | INT-03 | **Imagem e vídeo dentro do chat.** Geração inline com modelo, prompt, preview, download e custo estimado. | P1 | L | Gerar uma imagem mostra preview, custo e botão baixar sem sair do chat. |
| IMP-164 | INT-04 | **Pesquisa com fontes.** Rail de fontes com domínio, trecho e data, citações inline e aviso de fonte não confirmada. | P1 | L | Cada citação abre a fonte e fontes não confirmadas são marcadas. |
| IMP-165 | INT-05 | **Telegram/WhatsApp gateway.** Gateway com QR, allowlist, comandos de status e notificação de permissão. | P2 | L | Parear um telefone permite conversar com a Luna e receber pedido de permissão. |

## 11. Confiança, segurança e dados

15 itens · Produto · 4 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-166 | TRU-01 | **Gerenciar permissões salvas.** Tela de regras por projeto/agente com ação, recurso, origem e botão remover. | P0 | M | Uma regra “sempre permitir” aparece com escopo e pode ser revogada sem reiniciar. |
| IMP-167 | TRU-02 | **Sandbox e modo somente leitura.** Perfil por agente: leitura, escrita na pasta, shell com aprovação ou shell livre, com badge no topo. | P1 | L | Um agente somente leitura não consegue escrever e o badge mostra o perfil ativo. |
| IMP-168 | TRU-03 | **Auditoria de ações.** Log local de ferramentas, comandos, arquivos e permissões, filtrável e exportável. | P1 | L | É possível ver o comando exato executado ontem e exportar o período. |
| IMP-169 | TRU-04 | **Passkey e rotação de senha.** WebAuthn, rotação com invalidação de sessões e lista de dispositivos ativos. | P2 | L | Rotacionar a senha derruba outras sessões e a passkey continua funcionando. |
| IMP-170 | TRU-05 | **Permissão explicada em português.** Risco em 3 níveis, frase curta, cwd, arquivos afetados e “por que isso?”. | P1 | M | Um comando destrutivo mostra o que apaga e onde, mantendo o comando original visível. |
| IMP-171 | TRU-07 | **Freio de mão.** Botão “pausar tudo” interrompe sessões, automações e push, com banner até retomar. | P1 | M | Pausar tudo interrompe o turno em até 2s e nenhum job inicia enquanto ativo. |
| IMP-172 | SEC-01 | **Fechar bypass de login em túnel.** Só considerar local com Host local e sem headers de proxy; validar Host/Origin. | P0 | M | Acessar via Tailscale/cloudflared exige senha mesmo vindo de 127.0.0.1. |
| IMP-173 | SEC-02 | **Dono da sessão em toda rota.** Resolver o agente pelo diretório e rejeitar sessão de outro projeto em qualquer verbo. | P0 | M | Um sessionID de outro agente retorna 403/404 em GET, PATCH, DELETE e prompt. |
| IMP-174 | SEC-03 | **Dispositivos, revogação e throttle.** devices.json, token com device/exp, revogação, logout all, comparação constante e 10 tentativas/10min. | P1 | L | É possível listar e revogar um dispositivo; a 11ª tentativa de login é bloqueada. |
| IMP-175 | DATA-01 | **SQLite do app.** casual.db WAL com schema_version para devices, approvals, audit, usage, chat_meta e drafts. | P1 | L | Migrar o estado atual preserva dados e um backup restaura o banco íntegro. |
| IMP-176 | SYNC-01 | **Estado entre dispositivos + presença.** PUT /api/state por dispositivo, LWW por updatedAt e presença SSE com takeover. | P2 | L | Abrir no celular mostra o mesmo último chat/draft e avisa que o PC está respondendo. |
| IMP-177 | NOVO | **Política de retenção.** Lixeira 30 dias, arquivo sem expiração, anexos por retenção e purge com confirmação. | P1 | M | A lixeira esvazia após 30 dias e o purge exige digitar a quantidade. |
| IMP-178 | NOVO | **Redação de segredos.** Memória, contexto e exportação redigem tokens, senhas e chaves antes de exibir ou baixar. | P0 | M | Um token colado no chat nunca aparece no inspetor, export ou log. |
| IMP-179 | NOVO | **Preview antes de “sempre permitir”.** Mostrar escopo, validade e como revogar antes de salvar uma regra ampla. | P1 | M | O diálogo “sempre” explica exatamente o que fica liberado e onde revogar. |
| IMP-180 | NOVO | **Export bundle.** Exportar agentes, memórias, config e sessões em zip com manifesto e importação validada. | P1 | M | O zip abre em outra máquina e o import valida versão e conflitos antes de aplicar. |

## 12. Confiabilidade, performance e operação

20 itens · Produto · 6 P0.

| ID | Base | Melhoria | Impacto | Esforço | Critério de aceite |
| --- | --- | --- | :---: | :---: | --- |
| IMP-181 | REL-01 | **Escrita atômica do estado.** tmp+fsync+rename, .bak, quarentena de JSON inválido e schemaVersion. | P0 | S | Matar o processo durante um write não corrompe agents/config; o backup restaura. |
| IMP-182 | REL-02 | **Paginação de mensagens e conversas.** before/limit no histórico e cursor na lista, com “carregar anteriores”. | P0 | M | Uma conversa de 300 mensagens abre nas mais novas e carrega as antigas sem perder nenhuma. |
| IMP-183 | REL-03 | **Upload de 20 MB de verdade.** Rota de upload com streaming até 20MB e limite de 4MB nas rotas JSON. | P1 | M | Uma foto de 12MB sobe e uma de 25MB falha com mensagem clara. |
| IMP-184 | REL-04 | **Aprovações persistentes.** Persistir requestID/agente/sessão e expor /api/approvals com badge global e expiração. | P0 | M | Recarregar a página mantém o pedido pendente e permite aprovar de outra conversa. |
| IMP-185 | REL-05 | **Hub SSE único com replay.** Assinatura única, ids monotônicos, ring de 5min, replay por Last-Event-ID e ping 15s. | P1 | L | Duas abas recebem o mesmo evento uma vez e reconectar recupera o que perdeu. |
| IMP-186 | REL-06 | **Supervisor com drain.** Backoff/jitter, log de exit code, closeAllConnections 5s e restart por RSS alto. | P1 | L | Matar o servidor reinicia em ≤5s e a porta ocupada não parece saudável. |
| IMP-187 | REL-07 | **Health profundo e timeouts.** /api/ready 503, engine/latência/disco/SSE e AbortSignal 15s com breaker. | P0 | M | Com o engine fora, /api/ready responde 503 e a UI mostra o componente exato. |
| IMP-188 | OPS-01 | **Backup e restauração.** Zip diário de data/ e ~/Casual, retenção 14 dias, verificação e restore com preview. | P1 | M | Restaurar um backup mostra o que será sobrescrito e valida o zip antes. |
| IMP-189 | OPS-02 | **Atualização dentro do app.** Pull, build, health check e rollback com changelog curto antes. | P2 | L | Uma atualização falha volta automaticamente para a versão anterior. |
| IMP-190 | OPS-03 | **Painel de saúde.** Status de engine, SSE, job, cota, latência e último erro, com reiniciar engine e copiar diagnóstico. | P1 | M | O painel identifica se a falha é engine, rede, cota ou tarefa e permite reiniciar. |
| IMP-191 | OPS-04 | **Logs no app.** Visualizador com nível, filtro, busca e copiar, separado por servidor, engine e agente. | P2 | M | Filtrar por “error” mostra só erros e copiar leva o trecho com timestamps. |
| IMP-192 | PERF-01 | **Mensagens virtualizadas.** Virtualizar a lista com altura estimada, scroll preservado e busca funcionando. | P0 | M | Uma conversa de 1.000 mensagens rola a 55–60fps e abre na posição correta. |
| IMP-193 | PERF-02 | **Export completo e limpeza.** Exportar tudo e limpar anexos/sessões antigas por retenção, com confirmação e backup. | P2 | M | A limpeza mostra quanto será liberado e exige backup recente. |
| IMP-194 | PERF-03 | **Ajuste fino do estilo do agente.** Sliders de verbosidade, formalidade, emoji e proatividade com preview e reset. | P2 | M | Mover um slider mostra o texto gerado e “voltar ao padrão” restaura a persona. |
| IMP-195 | PERF-04 | **Assets comprimidos e imutáveis.** br/gz no build, Content-Encoding/Vary, hashed immutable 1 ano e index no-store. | P1 | M | O bundle cai de forma mensurável e o segundo carregamento usa cache imutável. |
| IMP-196 | OBS-01 | **Logs estruturados e diagnóstico.** JSONL diário com reqId/método/status/ms, redaction e rotação 10MB/14d. | P1 | M | Um request lento aparece com reqId e duração, sem prompt ou token no log. |
| IMP-197 | NOVO | **Performance de streaming.** Coalescer updates, evitar re-render do thread inteiro e manter 55–60fps em respostas longas. | P1 | M | Uma resposta de 10 mil tokens mantém scroll suave e uso de CPU abaixo de 50%. |
| IMP-198 | NOVO | **Recuperação após crash.** Reconciliar drafts e estado “running” após restart; nada fica preso em “na tarefa”. | P0 | M | Matar o servidor no meio do turno e voltar mostra o estado real e permite continuar. |
| IMP-199 | NOVO | **Leitura offline.** Últimas conversas e shell abrem offline em modo leitura, com banner e retry. | P2 | M | Sem rede, o app abre a última conversa em leitura e não tenta enviar. |
| IMP-200 | NOVO | **Web vitals local.** Dashboard local com LCP/INP/CLS e erros JS por release, sem telemetria externa. | P2 | S | Cada release registra as três métricas e nenhum dado sai da máquina. |

## Rastreabilidade do roadmap original

Todos os 100 IDs originais estão presentes. O mapa abaixo permite comparar o documento antigo com esta versão.

| Base | IMP | Base | IMP | Base | IMP | Base | IMP |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AGE-01 | IMP-115 | AGE-02 | IMP-116 | AGE-03 | IMP-117 | AGE-04 | IMP-118 |
| AGE-05 | IMP-119 | AGE-06 | IMP-120 | AUT-01 | IMP-154 | AUT-02 | IMP-155 |
| AUT-03 | IMP-156 | AUT-04 | IMP-157 | AUT-05 | IMP-158 | AUT-06 | IMP-159 |
| AUT-07 | IMP-160 | CON-01 | IMP-025 | CON-02 | IMP-026 | CON-03 | IMP-027 |
| CON-04 | IMP-028 | CON-05 | IMP-029 | CON-06 | IMP-030 | CON-07 | IMP-031 |
| CON-08 | IMP-032 | CON-09 | IMP-033 | CON-10 | IMP-034 | DATA-01 | IMP-175 |
| FER-01 | IMP-036 | FER-02 | IMP-152 | FER-03 | IMP-153 | INT-01 | IMP-161 |
| INT-02 | IMP-162 | INT-03 | IMP-163 | INT-04 | IMP-164 | INT-05 | IMP-165 |
| MEM-01 | IMP-121 | MEM-02 | IMP-122 | MEM-03 | IMP-123 | MEM-04 | IMP-124 |
| MEM-05 | IMP-125 | MID-01 | IMP-151 | MOB-01 | IMP-086 | MOB-02 | IMP-087 |
| MOB-03 | IMP-088 | MOB-04 | IMP-089 | MOB-05 | IMP-090 | OBS-01 | IMP-196 |
| ONB-01 | IMP-054 | ONB-02 | IMP-055 | ONB-03 | IMP-056 | OPS-01 | IMP-188 |
| OPS-02 | IMP-189 | OPS-03 | IMP-190 | OPS-04 | IMP-191 | OPS-05 | IMP-133 |
| OPS-06 | IMP-132 | ORG-01 | IMP-100 | ORG-02 | IMP-101 | ORG-03 | IMP-102 |
| ORG-04 | IMP-103 | PERF-01 | IMP-192 | PERF-02 | IMP-193 | PERF-03 | IMP-194 |
| PERF-04 | IMP-195 | REL-01 | IMP-181 | REL-02 | IMP-182 | REL-03 | IMP-183 |
| REL-04 | IMP-184 | REL-05 | IMP-185 | REL-06 | IMP-186 | REL-07 | IMP-187 |
| SEC-01 | IMP-172 | SEC-02 | IMP-173 | SEC-03 | IMP-174 | SKL-01 | IMP-126 |
| SKL-02 | IMP-035 | SKL-03 | IMP-127 | SKL-04 | IMP-128 | SYNC-01 | IMP-176 |
| TRU-01 | IMP-166 | TRU-02 | IMP-167 | TRU-03 | IMP-168 | TRU-04 | IMP-169 |
| TRU-05 | IMP-170 | TRU-06 | IMP-129 | TRU-07 | IMP-171 | UI-01 | IMP-006 |
| UI-02 | IMP-007 | UI-03 | IMP-008 | UI-04 | IMP-104 | UI-05 | IMP-105 |
| UI-06 | IMP-106 | UI-07 | IMP-057 | UI-08 | IMP-058 | WRK-01 | IMP-142 |
| WRK-02 | IMP-143 | WRK-03 | IMP-144 | WRK-04 | IMP-145 | WRK-05 | IMP-146 |
| WRK-06 | IMP-147 | WRK-07 | IMP-148 | WRK-08 | IMP-149 | WRK-09 | IMP-150 |

## Critérios de conclusão

- O critério de aceite do item passa em desktop 1440×900 e mobile 390×844.
- Nenhum novo erro de console/página e nenhum overflow horizontal.
- Teclado e leitor de tela continuam funcionando; contraste AA nos três temas.
- A mudança aparece no snapshot visual e tem teste automatizado quando for comportamento.
- Se o item toca dados, existe migração/rollback e backup testado.

_Gerado a partir do roadmap de 100 itens (`roadmap/items.json`) e dos pedidos desta rodada. Editar este arquivo é editar a fonte._
