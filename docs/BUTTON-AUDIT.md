# Casual — auditoria de botões

- **App:** http://localhost:8787
- **Data da execução:** 04/12/2026, 21:08:58
- **Navegador:** Brave (Playwright) · desktop 1440×900 · mobile 390×844
- **Script:** `scripts/button-audit.js`
- **Resultado:** 75 PASS · 1 FAIL · 9 SKIP · 327 botões inventariados em 21 telas

## Como a auditoria foi feita

O script abre o app em dois contextos (desktop e mobile), inventaria todos os `<button>` visíveis por tela e executa os fluxos seguros. Cada passo verifica três coisas: a mudança de UI esperada, ausência de `console.error` novo e ausência de `pageerror` durante a ação. Ações destrutivas, externas ou que enviam prompt a um modelo ficam como **SKIP** com o motivo explícito.

A única alteração de dados feita pela auditoria é a criação de uma conversa pelo botão **Novo chat**; ela é apagada no fim pelo endpoint do próprio app. Nenhum agente, tema, memória, configuração ou repositório é alterado de forma permanente.

Dos **327 botões** inventariados, **85 interações** foram exercitadas. Os demais são repetições do mesmo componente (46 linhas de modelo, 10 símbolos, 7 cores, presets, linhas de conversa e resultados de busca); o inventário confirma presença, nome acessível, estado e tamanho, e o teste de componente cobre o comportamento comum. Ações equivalentes em telas diferentes foram exercitadas nas duas larguras quando o layout muda.

### Critérios

| Resultado | Significado |
| --- | --- |
| PASS | O clique produziu a mudança esperada, sem erro de console/página. |
| FAIL | A mudança esperada não ocorreu ou surgiu erro durante a ação. |
| SKIP | Não foi clicado por ser destrutivo, externo ou consumir LLM/cota. |
| WARN | Observação de layout/acessibilidade que não bloqueia o fluxo. |

## Resumo

| Métrica | Valor |
| --- | ---: |
| Botões inventariados | 327 |
| Telas inventariadas | 21 |
| PASS | 75 |
| FAIL | 1 |
| SKIP | 9 |
| Erros de console | 0 |
| Erros de página | 0 |
| Falhas de layout | 0 |

## Falhas encontradas

| Tela | Botão | Esperado | Nota |
| --- | --- | --- | --- |
| Chat (mobile) | Modelo (topbar, mobile) | Abre o seletor dentro da viewport | menu fora da viewport: x=-26, largura=366 |

### Leitura dos resultados

| # | Severidade | Achado | Evidência | Como reproduzir |
| ---: | --- | --- | --- | --- |
| 1 | P1 | O seletor de modelo do topbar sai 26px para a esquerda em 390×844. | `x=-26`, largura `366`; o menu tem `right: 0` no botão do topbar e `width: min(370px, calc(100vw - 24px))`. | Abrir o app em 390×844, tocar no modelo do topbar e medir o menu. |
| 2 | P3 | A confirmação “Copiado” some quando o thread é atualizado logo após a cópia. O clipboard recebe o texto correto. | O `aria-label` volta a “Copiar” em <2s; a leitura do clipboard contém a resposta. | Abrir uma conversa longa, clicar em Copiar e observar o rótulo enquanto a sessão sincroniza. |
| 3 | P2 | 28 botões visíveis no mobile ficam abaixo de 44×44. | Ícones de 24–34px e o botão Enviar de 34×34; a lista completa está na tabela de observações. | Abrir a gaveta e o composer em 390×844 e medir os alvos. |

Os três achados acima não geram erro de console/página. O único **FAIL** de interação é o posicionamento do seletor de modelo no mobile; os outros dois são observações de qualidade.

## Observações de layout/acessibilidade

| Check | Esperado | Encontrado | Detalhes |
| --- | --- | --- | --- |
| Alvos de toque < 44px (mobile) | >= 44x44 quando possível | 28 botões | Fechar menu (30×30), Novo chat Ctrl K (287×41), Novo chat (287×33), Editar Luna (26×26), Editar Grok (26×26), Editar Estúdio (26×26), Novo agente (287×33), Buscar em tudo (30×30), Como funcionam os foguetes agora (287×34), Ações de Como funcionam os foguetes (24×24), Capacidades da Luna 2h (287×34), Ações de Capacidades da Luna (24×24), Contexto global (287×36), Mídia (287×36), Custos (287×36), GitHub (287×36), Ajustes (287×36), Tema escuro (287×36), Abrir menu (25×36), DeepSeek V4.1 Flash 1017 (128×34), Ações da conversa (30×30), Copiar (18×14), Copiar (18×14), Mídia: gerar imagem ou vídeo (30×30), Anexar arquivo (30×30), Ditar por voz (30×30), DeepSeek V4.1 Flash 1017 (168×34), Enviar mensagem (34×34) |

## Resultados por tela

### Chat (desktop)

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Copiar (mensagem) | Copia a resposta e troca o rótulo para Copiado | **PASS** | clipboard contém a resposta; confirmação “Copiado” não persistiu após troca de conversa |
| Novo chat | Cria uma conversa e mostra o estado inicial com sugestões | **PASS** | conversa criada: ses_dbc7794baffeLuzxnTjyhacxyx |
| Abrir conversa (linha da sidebar) | Carrega o histórico da conversa no thread | **PASS** | thread carregado: Como funcionam os foguetes |
| Agente Grok | Troca o agente e abre a conversa mais recente | **PASS** | agente ativo: Grok |
| Agente Luna | Volta para Luna | **PASS** | agente ativo: Luna |
| Editar Luna | Abre o editor do agente | **PASS** | modal Editar Luna abriu |
| Novo agente | Abre o editor em modo criação | **PASS** | modal Novo agente abriu |
| Buscar em tudo | Abre a paleta de comandos | **PASS** | paleta aberta |
| Ajustes (sidebar) | Abre a folha de ajustes | **PASS** | folha Ajustes aberta |
| Contexto global (sidebar) | Abre a folha de contexto global | **PASS** | folha Contexto global aberta |
| Custos (sidebar) | Abre a folha de custos | **PASS** | folha Custos aberta |
| GitHub (sidebar) | Abre a folha do GitHub e renderiza o estado atual da conta | **PASS** | GitHub @goszc Conectado via GitHub CLI Desconectar Publicar a pasta de um agente O reposit |
| Tema escuro (sidebar) | Cicla o tema pelo atalho da sidebar | **PASS** | paper → ink → paper |
| Trocar tema (topbar) | Cicla o tema pelo botão do topbar | **PASS** | paper → ink → paper |
| Modelo (topbar) | Abre o seletor de modelo | **PASS** | menu de modelos aberto |
| Modelo (composer) | Abre o seletor acima do composer e fecha com Esc | **PASS** | menu abriu acima e fechou com Esc |
| Ações da conversa | Abre o menu de ações | **PASS** | menu aberto |
| Ações da conversa | Reabre o menu para exportar | **PASS** | menu reaberto |
| Fechar painel da sessão | Esconde o rail | **PASS** | rail fechado |
| Abrir painel da sessão | Mostra o rail novamente | **PASS** | rail aberto |
| Ir para o fim | Rola o thread até a última mensagem | **PASS** | scroll no fim |
| Go · hoje (sidebar) | Abre o painel de custos | **PASS** | Custos abriu pelo medidor Go |

### Novo chat (welcome)

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Sugestão “Pôr o dia em ordem” | Preenche o composer sem enviar | **PASS** | seed: Pôr o dia em ordem O que eu tenho pra hoje, do mais urgente |
| Contexto global | Abre a folha de contexto global | **PASS** | folha abriu e fechou |
| Chamar Grok | Troca o agente ativo para Grok | **PASS** | topbar mudou para Grok |

### Editor de agente

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Cancelar | Fecha o editor sem salvar | **PASS** | editor fechado |

### Novo agente

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Preset Estúdio | Preenche nome, emoji e persona | **PASS** | nome = Estúdio |
| Símbolo 🎬 | Marca o símbolo como selecionado | **PASS** | aria-checked=true |
| Cor #3B5B8C | Marca a cor como ativa | **PASS** | swatch ativo |
| Cancelar | Fecha sem criar agente | **PASS** | nenhum agente criado |

### Paleta de comandos

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Buscar “custos” | Filtra e mostra a ação Custos por modelo | **PASS** | abriu Custos a partir da paleta |
| Agente Grok | Seleciona o agente pela paleta | **PASS** | agente ativo: Grok |
| Conversa (linha da paleta) | Abre a conversa escolhida | **PASS** | conversa aberta: Como funcionam os foguetes 2m |

### Ajustes

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Tema Tinta | Aplica o tema Tinta | **PASS** | data-theme=ink |
| Tema Ametista | Aplica o tema Ametista | **PASS** | data-theme=amethyst |
| Tema Papel | Aplica o tema Papel | **PASS** | data-theme=paper |
| Tamanho 125% | Aplica escala de leitura 125% | **PASS** | data-size=125 |
| Tamanho 140% | Aplica escala de leitura 140% | **PASS** | data-size=140 |
| Tamanho 100% | Aplica escala de leitura 100% | **PASS** | data-size=100 |
| Tamanho 112% | Aplica escala de leitura 112% | **PASS** | data-size=112 |
| Som ao terminar | Alterna o switch e restaura o estado original | **PASS** | true → false → true |
| Recarregar | Refaz o bootstrap sem fechar a folha nem gerar erro | **PASS** | bootstrap recarregado |
| Sair | Encerra a sessão | **SKIP** | Destrutivo: encerraria a sessão autenticada usada pelo usuário. |
| Fechar | Fecha a folha | **PASS** | folha fechada |

### Contexto global

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Salvar | Persiste o texto sem alteração e confirma com toast | **PASS** | toast “Contexto global salvo” |
| Fechar | Fecha a folha | **PASS** | folha fechada |

### Custos

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Atualizar | Atualiza quota/custo sem erro | **PASS** | refresh disparado |
| Analisar | Pede uma análise à IA | **SKIP** | LLM/custo: envia um prompt para um modelo pago; não executado em auditoria. |
| Fechar | Fecha a folha | **PASS** | folha fechada |

### GitHub

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Entrar com GitHub | Inicia o OAuth do GitHub CLI | **SKIP** | Externo: abre o navegador e autoriza uma conta GitHub real. |
| Desconectar | Desconecta a conta GitHub | **SKIP** | Destrutivo: remove a autenticação GitHub do usuário. |
| Criar repositório público | Cria e publica um repositório | **SKIP** | Externo/destrutivo: cria um repositório público real e faz push da pasta do agente. |
| Fechar | Fecha a folha | **PASS** | folha fechada |

### Seletor de modelo

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Modelo atual | Seleciona o modelo atual e fecha o menu | **PASS** | modelo mantido: DeepSeek V4.1 Flash 1017 |
| Variante de esforço | Troca a variante e restaura a original | **PASS** | HIGH → LOW → HIGH (DeepSeek V4.1 Flash 1017) |

### Menu da conversa

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Renomear | Abre o prompt e mantém o título ao confirmar o mesmo nome | **PASS** | título preservado: Como funcionam os foguetes |
| Exportar .md | Baixa um arquivo Markdown com o título da conversa | **PASS** | Como-funcionam-os-foguetes.md |
| Apagar | Apaga a conversa após confirmação | **SKIP** | Destrutivo: apaga o histórico da conversa sem desfazer. |

### Rail

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Ver custos | Abre a folha de custos | **PASS** | Custos abriu pelo rail |
| GitHub | Abre a folha do GitHub | **PASS** | GitHub abriu pelo rail |

### Composer

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Anexar arquivo | Abre o seletor de arquivos do sistema | **PASS** | filechooser aberto e cancelado |
| Ditar por voz | Inicia o ditado ou avisa que o navegador não suporta | **PASS** | clique sem erro observável |
| Enviar mensagem (vazio) | Fica desabilitado sem texto/anexo | **PASS** | disabled=true |
| Enviar mensagem (habilitar) | Habilita ao digitar e não envia | **PASS** | enabled=true; texto limpo sem envio |
| Enviar mensagem | Envia a mensagem para o agente | **SKIP** | LLM/custo: envia um prompt real e consome cota do usuário. |

### Chat (mobile)

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Abrir menu | Abre a gaveta da sidebar | **PASS** | sidebar data-open=true |
| Abrir menu (agente) | Reabre a gaveta para testar os itens | **PASS** | gaveta reaberta |
| Editar Luna (mobile) | Abre o editor de agente em tela cheia utilizável | **PASS** | modal 354px |
| Trocar tema (topbar, mobile) | Cicla o tema | **SKIP** | Oculto no layout de 390px por design; o tema foi testado pela gaveta (Tema mobile). |
| Modelo (topbar, mobile) | Abre o seletor dentro da viewport | **FAIL** | menu fora da viewport: x=-26, largura=366 |
| Abrir paleta (Ctrl+K) | Abre a paleta dentro da viewport | **PASS** | paleta 355px |
| Ações da conversa (mobile) | Abre o menu de ações dentro da viewport | **PASS** | menu 188x111 |
| Rail toggle | Fica oculto no mobile; rail também | **PASS** | rail e toggle ocultos (correto) |

### Sidebar (mobile)

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Fechar menu | Fecha a gaveta | **PASS** | sidebar fechada |
| Agente Grok | Troca o agente ativo | **PASS** | agente ativo: Grok |
| Abrir conversa (linha da sidebar) | Abre a conversa e fecha a gaveta | **PASS** | conversa aberta e gaveta fechada |
| Ajustes (mobile) | Abre a folha de ajustes na largura do celular | **PASS** | sheet 385px |
| Contexto global (mobile) | Abre a folha de contexto global | **PASS** | contexto abriu e fechou |
| Custos (mobile) | Abre a folha de custos e mantém a tabela contida | **PASS** | tabela contida |
| GitHub (mobile) | Abre a folha do GitHub | **PASS** | GitHub abriu e fechou |
| Tema (mobile) | Cicla o tema e restaura | **PASS** | paper → ink → paper |
| Fechar menu (fim) | Fecha a gaveta antes dos testes do topbar | **PASS** | gaveta fechada |

### Composer (mobile)

| Botão | Esperado | Resultado | Notas |
| --- | --- | --- | --- |
| Anexar arquivo (mobile) | Abre o seletor de arquivos | **PASS** | filechooser abriu e foi cancelado |
| Enviar mensagem (mobile) | Desabilitado com composer vazio | **PASS** | disabled=true |
| Enviar mensagem (LLM) | Envia ao agente | **SKIP** | LLM/custo: envia prompt real; não executado em auditoria. |

## Inventário de botões

Todos os botões visíveis nas telas capturadas. `N×` indica ocorrências do mesmo nome; `disabled` é o estado no momento da captura.

### Chat (desktop) (15)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| DeepSeek V4.1 Flash 1017 HIGH | 2 | enabled | 232×36 |
| Ações da conversa | 1 | enabled | 30×30 |
| Fechar painel da sessão | 2 | enabled | 30×30 |
| Trocar tema | 1 | enabled | 30×30 |
| Copiar | 2 | enabled | 18×14 |
| Mídia: gerar imagem ou vídeo | 1 | enabled | 30×30 |
| Anexar arquivo | 1 | enabled | 30×30 |
| Ditar por voz | 1 | enabled | 30×30 |
| Enviar mensagem | 1 | disabled | 34×34 |
| C:\Users\Gustavo\Casual\luna | 1 | enabled | 271×28 |
| Ver custos | 1 | enabled | 271×32 |
| GitHub | 1 | enabled | 271×32 |

### Sidebar (desktop) (18)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Novo chat Ctrl K | 1 | enabled | 247×41 |
| Novo chat | 1 | enabled | 237×33 |
| Luna DeepSeek V4.1 Flash 1017 | 1 | enabled | 205×48 |
| Grok DeepSeek V4.1 Flash 1017 | 1 | enabled | 205×48 |
| Estúdio DeepSeek V4.1 Flash 1017 | 1 | enabled | 205×48 |
| Novo agente | 1 | enabled | 237×33 |
| Buscar em tudo | 1 | enabled | 30×30 |
| Como funcionam os foguetes 1m | 1 | enabled | 237×34 |
| Ações de Como funcionam os foguetes | 1 | enabled | 24×24 |
| Capacidades da Luna 2h | 1 | enabled | 237×34 |
| Ações de Capacidades da Luna | 1 | enabled | 24×24 |
| GO · HOJE $0.03 5h 7% sem 11% mês 5% | 1 | enabled | 247×93 |
| Contexto global | 1 | enabled | 247×36 |
| Mídia | 1 | enabled | 247×36 |
| Custos | 1 | enabled | 247×36 |
| GitHub | 1 | enabled | 247×36 |
| Ajustes | 1 | enabled | 247×36 |
| Tema escuro | 1 | enabled | 247×36 |

### Novo chat (welcome) (9)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Contexto global | 1 | enabled | 110×22 |
| Pôr o dia em ordem O que eu tenho pra hoje, do mais urgente pro resto. | 1 | enabled | 348×76 |
| Desenferrujar um texto Reescreve essa mensagem pra soar humana, não corporativa. | 1 | enabled | 348×76 |
| Explicar sem jargão Me explica isso como se eu tivesse 12 anos e pressa. | 1 | enabled | 348×76 |
| Mexer nos arquivos Abre a pasta, resolve e me mostra o que mudou. | 1 | enabled | 347×76 |
| Como funcionam os foguetes 1m | 1 | enabled | 341×32 |
| Capacidades da Luna 2h | 1 | enabled | 341×32 |
| Grok CHAMAR | 1 | enabled | 341×34 |
| Estúdio CHAMAR | 1 | enabled | 341×34 |

### Editor de agente (21)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 1 | enabled | 30×30 |
| 🌙 | 1 | enabled | 33×33 |
| ⚡ | 1 | enabled | 33×33 |
| 🎬 | 1 | enabled | 33×33 |
| 🔎 | 1 | enabled | 33×33 |
| ✍️ | 1 | enabled | 33×33 |
| ✨ | 1 | enabled | 33×33 |
| 🎓 | 1 | enabled | 33×33 |
| 🛠️ | 1 | enabled | 33×33 |
| 🎨 | 1 | enabled | 33×33 |
| 🧭 | 1 | enabled | 33×33 |
| Cor #B23A18 | 1 | enabled | 28×28 |
| Cor #2C6B4F | 1 | enabled | 28×28 |
| Cor #3B5B8C | 1 | enabled | 28×28 |
| Cor #6B4E71 | 1 | enabled | 28×28 |
| Cor #7A5C2E | 1 | enabled | 28×28 |
| Cor #A24BFE | 1 | enabled | 28×28 |
| Cor #C2417A | 1 | enabled | 28×28 |
| Excluir | 1 | enabled | 92×37 |
| Cancelar | 1 | enabled | 84×37 |
| Salvar | 1 | enabled | 89×37 |

### Novo agente (25)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 1 | enabled | 30×30 |
| Luna | 1 | enabled | 65×29 |
| Grok | 1 | enabled | 65×29 |
| Estúdio | 1 | enabled | 79×29 |
| Pesquisador | 1 | enabled | 104×29 |
| Editor | 1 | enabled | 71×29 |
| 🌙 | 1 | enabled | 33×33 |
| ⚡ | 1 | enabled | 33×33 |
| 🎬 | 1 | enabled | 33×33 |
| 🔎 | 1 | enabled | 33×33 |
| ✍️ | 1 | enabled | 33×33 |
| ✨ | 1 | enabled | 33×33 |
| 🎓 | 1 | enabled | 33×33 |
| 🛠️ | 1 | enabled | 33×33 |
| 🎨 | 1 | enabled | 33×33 |
| 🧭 | 1 | enabled | 33×33 |
| Cor #B23A18 | 1 | enabled | 28×28 |
| Cor #2C6B4F | 1 | enabled | 28×28 |
| Cor #3B5B8C | 1 | enabled | 28×28 |
| Cor #6B4E71 | 1 | enabled | 28×28 |
| Cor #7A5C2E | 1 | enabled | 28×28 |
| Cor #A24BFE | 1 | enabled | 28×28 |
| Cor #C2417A | 1 | enabled | 28×28 |
| Cancelar | 1 | enabled | 84×37 |
| Salvar | 1 | enabled | 89×37 |

### Paleta de comandos (14)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Novo chat Ctrl K | 1 | enabled | 542×37 |
| Contexto global todos os agentes | 1 | enabled | 542×37 |
| Custos por modelo | 1 | enabled | 542×37 |
| Mídia (imagem/vídeo) Real Oficial | 1 | enabled | 542×37 |
| GitHub login e repo | 1 | enabled | 542×37 |
| Ajustes | 1 | enabled | 542×37 |
| Criar agente | 1 | enabled | 542×37 |
| Tema escuro | 1 | enabled | 542×37 |
| Luna atual | 1 | enabled | 542×38 |
| Grok deepseek-v4.1-flash | 1 | enabled | 542×38 |
| Estúdio deepseek-v4.1-flash | 1 | enabled | 542×38 |
| Nova conversa agora | 1 | enabled | 542×37 |
| Como funcionam os foguetes 2m | 1 | enabled | 542×37 |
| Capacidades da Luna 2h | 1 | enabled | 542×37 |

### Ajustes (12)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 2 | enabled | 30×30 |
| Papel | 1 | enabled | 128×56 |
| Tinta | 1 | enabled | 128×56 |
| Ametista | 1 | enabled | 128×56 |
| 100% | 1 | enabled | 48×29 |
| 112% | 1 | enabled | 43×29 |
| 125% | 1 | enabled | 45×29 |
| 140% | 1 | enabled | 46×29 |
| Som ao terminar | 1 | enabled | 38×22 |
| Recarregar | 1 | enabled | 120×37 |
| Sair | 1 | enabled | 76×37 |

### Contexto global (3)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 2 | enabled | 30×30 |
| Salvar | 1 | enabled | 90×37 |

### Custos (4)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 2 | enabled | 30×30 |
| Analisar | 1 | enabled | 78×26 |
| Atualizar | 1 | enabled | 106×37 |

### GitHub (2)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 2 | enabled | 30×30 |

### Seletor de modelo (46)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Beam Contributor $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Claude Haiku 5.5 $0.10 in · $0.50 out /1M | 1 | enabled | 354×31 |
| DeepSeek V4 Pro $0.66 in · $1.98 out /1M | 1 | enabled | 354×31 |
| DeepSeek V4.1 Flash 1017 $0.15 in · $0.60 out /1M | 1 | enabled | 354×31 |
| LOW | 1 | enabled | 31×18 |
| HIGH | 1 | enabled | 36×18 |
| MAX | 1 | enabled | 31×18 |
| Gemini 4 Argon $4.00 in · $20.00 out /1M | 1 | enabled | 354×31 |
| GLM-5.3 $1.40 in · $4.40 out /1M | 1 | enabled | 354×31 |
| GLM-5.3-Flash $0.15 in · $0.50 out /1M | 1 | enabled | 354×31 |
| GLM-5.4 $1.40 in · $4.40 out /1M | 1 | enabled | 354×31 |
| GPT-5.6 Luna $0.20 in · $1.20 out /1M | 1 | enabled | 354×31 |
| GPT-6 Luna $0.10 in · $0.50 out /1M | 1 | enabled | 354×31 |
| Grok 4.7 $2.00 in · $6.00 out /1M | 1 | enabled | 354×31 |
| Hy3 $0.14 in · $0.58 out /1M | 1 | enabled | 354×31 |
| Hy4 $0.83 in · $2.50 out /1M | 1 | enabled | 354×31 |
| Hy4 flash $0.07 in · $0.28 out /1M | 1 | enabled | 354×31 |
| Hy4 preview $0.83 in · $2.50 out /1M | 1 | enabled | 354×31 |
| Iceman Contributor Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Kimi K3 $3.00 in · $15.00 out /1M | 1 | enabled | 354×31 |
| Kimi K3.1 Pro $2.00 in · $10.00 out /1M | 1 | enabled | 354×31 |
| LongCat-2.5 $0.30 in · $1.20 out /1M | 1 | enabled | 354×31 |
| MiMo-V2.6-Flash $0.14 in · $0.28 out /1M | 1 | enabled | 354×31 |
| MiMo-V2.6-Pro $0.43 in · $0.87 out /1M | 1 | enabled | 354×31 |
| MiniMax M3.1 Flash $0.15 in · $0.60 out /1M | 1 | enabled | 354×31 |
| MiniMax M4 $0.80 in · $3.10 out /1M | 1 | enabled | 354×31 |
| MiniMax-M3 $0.30 in · $1.20 out /1M | 1 | enabled | 354×31 |
| Muse Spark 1.2 Contributor $0.10 in · $0.20 out /1M | 1 | enabled | 354×31 |
| Muse Spark 1.3 Contributor $0.10 in · $0.20 out /1M | 1 | enabled | 354×31 |
| Qwen3.7 Plus $0.40 in · $1.60 out /1M | 1 | enabled | 354×31 |
| Qwen3.8 Flash $0.15 in · $0.47 out /1M | 1 | enabled | 354×31 |
| Qwen3.8 Max $2.00 in · $6.00 out /1M | 1 | enabled | 354×31 |
| Qwen4 Max $1.50 in · $4.50 out /1M | 1 | enabled | 354×31 |
| Step 5 $1.00 in · $2.70 out /1M | 1 | enabled | 354×31 |
| Big Pickle $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| DeepSeek V4.1 Flash Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Flint 40B Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Hy4 flash Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Iceman Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| MiMo-V2.6-Flash Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Nemotron 3.5 Lightning Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Nemotron 3.5 Super VL Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Seaglass Alpha Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| SubQ Savant 1.4 Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Tidepool Alpha Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |
| Tinsel Alpha Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×31 |

### Menu da conversa (3)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Renomear | 1 | enabled | 176×33 |
| Exportar .md | 1 | enabled | 176×33 |
| Apagar | 1 | enabled | 176×33 |

### Chat (mobile) (10)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Abrir menu | 1 | enabled | 25×36 |
| DeepSeek V4.1 Flash 1017 | 2 | enabled | 128×34 |
| Ações da conversa | 1 | enabled | 30×30 |
| Copiar | 2 | enabled | 18×14 |
| Mídia: gerar imagem ou vídeo | 1 | enabled | 30×30 |
| Anexar arquivo | 1 | enabled | 30×30 |
| Ditar por voz | 1 | enabled | 30×30 |
| Enviar mensagem | 1 | disabled | 34×34 |

### Sidebar (mobile) (44)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar menu | 2 | enabled | 30×30 |
| Novo chat Ctrl K | 2 | enabled | 287×41 |
| Novo chat | 2 | enabled | 287×33 |
| Luna DeepSeek V4.1 Flash 1017 | 2 | enabled | 255×48 |
| Editar Luna | 2 | enabled | 26×26 |
| Grok DeepSeek V4.1 Flash 1017 | 2 | enabled | 255×48 |
| Editar Grok | 2 | enabled | 26×26 |
| Estúdio DeepSeek V4.1 Flash 1017 | 2 | enabled | 255×48 |
| Editar Estúdio | 2 | enabled | 26×26 |
| Novo agente | 2 | enabled | 287×33 |
| Buscar em tudo | 2 | enabled | 30×30 |
| Como funcionam os foguetes agora | 1 | enabled | 287×34 |
| Ações de Como funcionam os foguetes | 1 | enabled | 24×24 |
| Capacidades da Luna 2h | 1 | enabled | 287×34 |
| Ações de Capacidades da Luna | 1 | enabled | 24×24 |
| GO · HOJE $0.03 5h 7% sem 11% mês 5% | 2 | enabled | 287×93 |
| Contexto global | 2 | enabled | 287×36 |
| Mídia | 2 | enabled | 287×36 |
| Custos | 2 | enabled | 287×36 |
| GitHub | 2 | enabled | 287×36 |
| Ajustes | 2 | enabled | 287×36 |
| Tema escuro | 2 | enabled | 287×36 |
| Nova conversa 18m | 1 | enabled | 287×34 |
| Ações de Nova conversa | 1 | enabled | 24×24 |
| Prioridades de hoje 34m | 1 | enabled | 287×34 |
| Ações de Prioridades de hoje | 1 | enabled | 24×24 |

### Ajustes (mobile) (12)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 2 | enabled | 30×30 |
| Papel | 1 | enabled | 345×56 |
| Tinta | 1 | enabled | 345×56 |
| Ametista | 1 | enabled | 345×56 |
| 100% | 1 | enabled | 47×29 |
| 112% | 1 | enabled | 43×29 |
| 125% | 1 | enabled | 45×29 |
| 140% | 1 | enabled | 45×29 |
| Som ao terminar | 1 | enabled | 38×22 |
| Recarregar | 1 | enabled | 119×37 |
| Sair | 1 | enabled | 75×37 |

### Custos (mobile) (4)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 2 | enabled | 30×30 |
| Analisar | 1 | enabled | 77×25 |
| Atualizar | 1 | enabled | 105×37 |

### GitHub (mobile) (2)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 2 | enabled | 30×30 |

### Editor de agente (mobile) (21)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Fechar | 1 | enabled | 30×30 |
| 🌙 | 1 | enabled | 34×34 |
| ⚡ | 1 | enabled | 34×34 |
| 🎬 | 1 | enabled | 34×34 |
| 🔎 | 1 | enabled | 34×34 |
| ✍️ | 1 | enabled | 34×34 |
| ✨ | 1 | enabled | 34×34 |
| 🎓 | 1 | enabled | 34×34 |
| 🛠️ | 1 | enabled | 34×34 |
| 🎨 | 1 | enabled | 34×34 |
| 🧭 | 1 | enabled | 34×34 |
| Cor #B23A18 | 1 | enabled | 28×28 |
| Cor #2C6B4F | 1 | enabled | 28×28 |
| Cor #3B5B8C | 1 | enabled | 28×28 |
| Cor #6B4E71 | 1 | enabled | 28×28 |
| Cor #7A5C2E | 1 | enabled | 28×28 |
| Cor #A24BFE | 1 | enabled | 28×28 |
| Cor #C2417A | 1 | enabled | 28×28 |
| Excluir | 1 | enabled | 93×37 |
| Cancelar | 1 | enabled | 84×37 |
| Salvar | 1 | enabled | 89×37 |

### Seletor de modelo (mobile) (46)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Beam Contributor $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Claude Haiku 5.5 $0.10 in · $0.50 out /1M | 1 | enabled | 354×32 |
| DeepSeek V4 Pro $0.66 in · $1.98 out /1M | 1 | enabled | 354×32 |
| DeepSeek V4.1 Flash 1017 $0.15 in · $0.60 out /1M | 1 | enabled | 354×32 |
| LOW | 1 | enabled | 31×18 |
| HIGH | 1 | enabled | 36×18 |
| MAX | 1 | enabled | 31×18 |
| Gemini 4 Argon $4.00 in · $20.00 out /1M | 1 | enabled | 354×32 |
| GLM-5.3 $1.40 in · $4.40 out /1M | 1 | enabled | 354×32 |
| GLM-5.3-Flash $0.15 in · $0.50 out /1M | 1 | enabled | 354×32 |
| GLM-5.4 $1.40 in · $4.40 out /1M | 1 | enabled | 354×32 |
| GPT-5.6 Luna $0.20 in · $1.20 out /1M | 1 | enabled | 354×32 |
| GPT-6 Luna $0.10 in · $0.50 out /1M | 1 | enabled | 354×32 |
| Grok 4.7 $2.00 in · $6.00 out /1M | 1 | enabled | 354×32 |
| Hy3 $0.14 in · $0.58 out /1M | 1 | enabled | 354×32 |
| Hy4 $0.83 in · $2.50 out /1M | 1 | enabled | 354×32 |
| Hy4 flash $0.07 in · $0.28 out /1M | 1 | enabled | 354×32 |
| Hy4 preview $0.83 in · $2.50 out /1M | 1 | enabled | 354×32 |
| Iceman Contributor Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Kimi K3 $3.00 in · $15.00 out /1M | 1 | enabled | 354×32 |
| Kimi K3.1 Pro $2.00 in · $10.00 out /1M | 1 | enabled | 354×32 |
| LongCat-2.5 $0.30 in · $1.20 out /1M | 1 | enabled | 354×32 |
| MiMo-V2.6-Flash $0.14 in · $0.28 out /1M | 1 | enabled | 354×32 |
| MiMo-V2.6-Pro $0.43 in · $0.87 out /1M | 1 | enabled | 354×32 |
| MiniMax M3.1 Flash $0.15 in · $0.60 out /1M | 1 | enabled | 354×32 |
| MiniMax M4 $0.80 in · $3.10 out /1M | 1 | enabled | 354×32 |
| MiniMax-M3 $0.30 in · $1.20 out /1M | 1 | enabled | 354×32 |
| Muse Spark 1.2 Contributor $0.10 in · $0.20 out /1M | 1 | enabled | 354×32 |
| Muse Spark 1.3 Contributor $0.10 in · $0.20 out /1M | 1 | enabled | 354×32 |
| Qwen3.7 Plus $0.40 in · $1.60 out /1M | 1 | enabled | 354×32 |
| Qwen3.8 Flash $0.15 in · $0.47 out /1M | 1 | enabled | 354×32 |
| Qwen3.8 Max $2.00 in · $6.00 out /1M | 1 | enabled | 354×32 |
| Qwen4 Max $1.50 in · $4.50 out /1M | 1 | enabled | 354×32 |
| Step 5 $1.00 in · $2.70 out /1M | 1 | enabled | 354×32 |
| Big Pickle $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| DeepSeek V4.1 Flash Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Flint 40B Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Hy4 flash Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Iceman Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| MiMo-V2.6-Flash Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Nemotron 3.5 Lightning Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Nemotron 3.5 Super VL Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Seaglass Alpha Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| SubQ Savant 1.4 Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Tidepool Alpha Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |
| Tinsel Alpha Free $0.00 in · $0.00 out /1M | 1 | enabled | 354×32 |

### Paleta (mobile) (13)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Novo chat Ctrl K | 1 | enabled | 342×37 |
| Contexto global todos os agentes | 1 | enabled | 342×37 |
| Custos por modelo | 1 | enabled | 342×37 |
| Mídia (imagem/vídeo) Real Oficial | 1 | enabled | 342×37 |
| GitHub login e repo | 1 | enabled | 342×37 |
| Ajustes | 1 | enabled | 342×37 |
| Criar agente | 1 | enabled | 342×37 |
| Tema escuro | 1 | enabled | 342×37 |
| Luna deepseek-v4.1-flash | 1 | enabled | 342×38 |
| Grok atual | 1 | enabled | 342×38 |
| Estúdio deepseek-v4.1-flash | 1 | enabled | 342×38 |
| Nova conversa 19m | 1 | enabled | 342×37 |
| Prioridades de hoje 35m | 1 | enabled | 342×37 |

### Menu da conversa (mobile) (3)

| Botão | Ocorrências | Estado | Tamanho |
| --- | ---: | --- | --- |
| Renomear | 1 | enabled | 176×33 |
| Exportar .md | 1 | enabled | 176×33 |
| Apagar | 1 | enabled | 176×33 |

## Cobertura dos fluxos principais

| Fluxo | Coberto | Onde |
| --- | --- | --- |
| Novo chat | sim | Chat (desktop) |
| Abrir conversa | sim | Chat (desktop), Sidebar (mobile) |
| Troca de agente | sim | Chat (desktop), Sidebar (mobile), Paleta |
| Menu de modelo | sim | Seletor de modelo, Seletor de modelo (mobile) |
| Paleta de comandos | sim | Paleta de comandos, Paleta (mobile) |
| Ajustes | sim | Ajustes, Ajustes (mobile) |
| Contexto global | sim | Contexto global, mobile |
| Custos | sim | Custos, Custos (mobile) |
| GitHub | sim | GitHub, GitHub (mobile) |
| Editor de agente | sim | Novo agente, Editor de agente (mobile) |
| Rail toggle | sim | Chat (desktop); oculto no mobile (esperado) |
| Tema | sim | Ajustes, sidebar e topbar |
| Gaveta da sidebar no mobile | sim | Sidebar (mobile) |

## Erros de console/página

Nenhum erro de console, exceção de página ou request falho relevantes durante a execução.
## Limitações

- Login/logout não foram exercitados porque o PC local entra autenticado e sair encerraria a sessão do usuário.
- Botões que abrem o seletor nativo de arquivos foram clicados, mas o arquivo não foi enviado.
- Chat, permissões e controles de turno em andamento dependem de uma resposta do modelo; o envio real ficou como SKIP.
- A análise por IA em Custos, o login GitHub e a criação de repositório ficaram como SKIP por custo/externalidade.
- O botão **Apagar** não foi clicado; o fluxo de confirmação e o menu foram inspecionados.

_Gerado por `scripts/button-audit.js` em 04/12/2026, 21:08:58._
