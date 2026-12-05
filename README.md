# Casual

**Chat pessoal, self-hosted, em cima do [OpenCode](https://opencode.ai).** Uma interface web leve para conversar com agentes que executam ações de verdade — com memória compartilhada, permissões inline, ledger de ferramentas, cota do OpenCode Go e um painel de custos por modelo.

> Projeto pessoal, aberto para quem quiser rodar o seu. Não é afiliado ao OpenCode, à Nous Research ou ao Hermes.

![Interface do Casual no tema claro](docs/preview.jpg)

## O que tem

- **Agentes com nome, cor, persona, pasta própria, modelo e autonomia.**
- **Chats simples** com o contexto global, separados dos agentes — o modo “ChatGPT” do Casual.
- **Ações de chat** no botão direito ou no menu `...`: renomear, arquivar/desarquivar e excluir. Arquivadas ficam em uma seção recolhível.
- **Memória persistente por agente**: cada turno concluído vira memória recuperável por BM25 lexical, com resumo e rotação; o agente lembra de conversas antigas mesmo fora da janela de contexto.
- **Contexto global** compartilhado por todos os agentes (`~/Casual/_shared/GLOBAL.md`).
- **Chat com streaming**, markdown, código com highlight, raciocínio recolhível e ledger vertical de ferramentas.
- **Permissões inline**: leitura liberada; escrita, shell e acesso externo pedem aprovação com o recurso exato.
- **Modelo e variante por conversa** (ex.: DeepSeek `low/high/max`).
- **Interface tipográfica**: monogramas no lugar de emoji, controles em texto, dois temas (claro/escuro) e nenhum icon pack no chrome.
- **Detalhes da sessão** no seletor de agente, no custo do topo e no rodapé de cada resposta.
- **Mídia (Real Oficial)**: presets de prompt para imagem, thumbnail, vídeo e Xablau, com orçamento em créditos e confirmação antes de gastar. MCP remoto via OAuth.
- **Cota e dólares do OpenCode Go** no topo, e **custos por modelo** (input/output/cache) com conta real de tokens.
- **Anexos** (imagem, texto, PDF etc.) com menção `@arquivo`; o arquivo é salvo na pasta do agente.
- **Ditado por voz** em pt-BR, fila enquanto a agente trabalha, busca, command palette (`Ctrl+K`), exportar `.md`, temas claro/escuro, mobile.
- **24/7 no Windows**: tarefa agendada no logon, escondida, com reinício automático e watchdog do motor OpenCode.
- **GitHub**: login OAuth via GitHub CLI e criação de repositório público a partir da pasta de um agente.
- **Local-first**: sessões e ferramentas ficam no seu OpenCode; o Casual é o cliente.

## Requisitos

- Windows 10/11.
- Node.js 20+ (testado com 26).
- [OpenCode](https://opencode.ai) v2 rodando em `127.0.0.1:28894` (ou ajuste `OPENCODE_URL`).
- Git (para o painel de workspace e para publicar no GitHub).
- Opcional: [GitHub CLI](https://cli.github.com/) (`gh`) para o login OAuth e criação de repositórios.

## Instalar

```powershell
git clone https://github.com/<seu-usuario>/casual.git
cd casual

# instala dependências e gera o build da UI
powershell -ExecutionPolicy Bypass -File setup.ps1
```

Para rodar na hora:

```powershell
node server.mjs
```

Abra `http://localhost:8787`. A senha para acesso de fora do PC é gerada em `data/password.txt` na primeira execução.

### 24/7 no Windows

Em um PowerShell **como Administrador**:

```powershell
powershell -ExecutionPolicy Bypass -File install-task.ps1
```

Isso cria a tarefa **OpenCode Casual**: roda no logon, escondida, e reinicia se cair. Para remover:

```powershell
powershell -ExecutionPolicy Bypass -File remove-task.ps1
```

### Acesso de fora do PC

Na mesma rede: `http://<ip-do-pc>:8787` + senha.

Para internet, o caminho recomendado é **Tailscale** (HTTPS, sem abrir porta):

1. Instale o Tailscale no PC e no celular, mesma conta.
2. `tailscale ip -4` e abra `http://<ip-tailscale>:8787`.
3. Opcional: `tailscale serve --bg 8787` para HTTPS em `https://<maquina>.<tailnet>.ts.net`.

> A partir desta versão, o app só entra sem senha quando o `Host` é `localhost`/`127.0.0.1` **e** não há headers de proxy. Acesso por túnel/LAN sempre pede login.

## Configuração

| Caminho | O que é |
| --- | --- |
| `data/config.json` | segredo do cookie, senha, token do GitHub (se usado) |
| `data/password.txt` | senha para LAN/fora do PC |
| `data/agents.json` | definição dos agentes |
| `~/.config/opencode/service.json` | senha do servidor OpenCode (lida pelo proxy) |
| `~/Casual/_shared/GLOBAL.md` | memória compartilhada |
| `~/Casual/<agente>/` | pasta de trabalho do agente |

Variáveis:

```text
OPENCODE_URL=http://127.0.0.1:28894   # servidor do OpenCode
CASUAL_HOST=0.0.0.0                   # interface de rede
CASUAL_PORT=8787                      # porta
GH_CLI=C:\Program Files\GitHub CLI\gh.exe
```

`data/` **não** vai para o git. Ele contém segredos e dados pessoais.

## GitHub

O app usa o **GitHub CLI** para o login OAuth (device flow). Instale o `gh` e clique em **Entrar com GitHub** na aba GitHub: o navegador abre, o código é copiado para a área de transferência e a sessão é detectada automaticamente.

Com o GitHub conectado, dá para publicar a pasta de um agente como repositório **público**:

- cria o repo via API,
- faz `git init`, commit e push,
- adiciona um `.gitignore` básico (sem `.env`, chaves, logs).

> Confirme sempre o que está na pasta antes de publicar. O repo é público.

## Cota e custos

- A cota oficial vem de `GET /api/experimental/usage/limits` do OpenCode.
- Os dólares vêm do plugin `packages/opencode-go-usage`, que expõe `go.usage` via RPC no OpenCode. Sem ele, o app mostra só percentuais.
- O painel de custos calcula **preço de tabela** com os tokens reais de cada mensagem: `input × preço + (output+reasoning) × preço + cache read/write`. O valor “Go” pode ser zero porque a assinatura cobre o uso; o custo de tabela serve para comparar modelos.
- A estimativa com IA usa o **modelo mais barato disponível** (incluindo gratuitos) e só organiza os números; a conta base é determinística.

Instalar o plugin de cota:

```powershell
Copy-Item packages\opencode-go-usage "$env:USERPROFILE\.config\opencode\opencode-go-usage" -Recurse
```

E adicione ao `~/.config/opencode/opencode.json`:

```jsonc
{
  "plugins": ["./opencode-go-usage"]
}
```

Reinicie o OpenCode.

## Arquitetura

```text
server.mjs                # HTTP + proxy autenticado para o OpenCode + API do app
app/                      # React 19 + Vite + TypeScript
  src/components/         # Sidebar, Topbar, Thread, Composer, dialogs
  src/store.tsx           # estado, SSE, ações
public/                   # build gerado por setup.ps1 (ignorado no git)
packages/opencode-go-usage # plugin de cota/dólares para o OpenCode
start.ps1                 # inicia o servidor escondido
install-task.ps1          # tarefa agendada 24/7
```

- **Sessões, ferramentas, permissões e modelos** vivem no OpenCode; o Casual fala com ele por HTTP/SSE.
- **Agentes** são personas com pasta própria; o contexto global é injetado no `AGENTS.md`.
- **SSE** entrega texto, raciocínio, ferramentas, permissões, custo e status.
- **Segurança**: cookie HMAC, auto-login só em loopback com Host local, verificação de dono de sessão, escrita atômica de JSON.

## Desenvolvimento

```powershell
cd app
npm install
npm run dev     # http://127.0.0.1:5173 com proxy para :8787
npm run build   # gera ../public
```

O servidor precisa estar rodando (`node server.mjs`) para o proxy.

## Design

O Casual passou por um **deslop**: prosa em Newsreader, interface em Instrument Sans,
monogramas no lugar de avatares e **dois temas** — claro e escuro. Sem emoji, sem icon
pack no chrome, sem gradiente roxo, sem cards em tudo, sem pílulas e sem rail de dashboard.

- [`docs/DESIGN.md`](docs/DESIGN.md) — os tells de UI gerada por IA, o que foi removido,
  as regras de espaçamento/movimento e as referências do Reddit.

![Interface do Casual no tema escuro](docs/preview-ink.jpg)

Referências estudadas: Linear, Vercel, Claude, ChatGPT, Perplexity, Raycast, LobeHub,
Notion, Warp e Amie — mais as discussões do r/LocalLLaMA sobre UI “bloated”,
r/UI_Design sobre excesso de ícones e r/ClaudeAI sobre “AI slop”.

## Memória

A memória fica em `data/memory/<agente>.jsonl`, deduplicada e recuperada por BM25 antes de
cada prompt. O agente recebe até 8 memórias relevantes + um resumo, limitado a 4.000
caracteres. Detalhes e limites: [`docs/MEMORY.md`](docs/MEMORY.md).

## Mídia

A aba **Mídia** monta o prompt e o fluxo de créditos do [Real Oficial](https://realoficial.com.br):

- imagem, thumbnail, personagem, produto, cenário;
- vídeo cinematográfico, anúncio, canal dark e Xablau;
- padrão 9:16, modo econômico, orçamento antes de gastar;
- o agente usa o MCP `real-oficial` e só confirma depois do seu OK.

O MCP é remoto com OAuth 2.1 + PKCE. Configure uma vez no OpenCode:

```jsonc
"mcp": {
  "servers": {
    "real-oficial": {
      "type": "remote",
      "url": "https://api.realoficial.com.br/mcp",
      "oauth": {
        "redirect_uri": "http://127.0.0.1:19876/callback",
        "callback_port": 19876
      }
    }
  }
}
```

Depois rode `/mcps` no OpenCode e conclua o login. Detalhes, limites de créditos e
frameworks de prompt: [`docs/REAL-OFICIAL.md`](docs/REAL-OFICIAL.md).

## Segurança

- A senha dá acesso a shell e arquivos dentro das pastas dos agentes. Trate como a chave da máquina.
- Não exponha HTTP puro na internet; use Tailscale/Cloudflare com HTTPS.
- `data/` contém segredos; nunca comite.
- O app pede confirmação para escrita/shell e permite negar. Leia o recurso antes de aprovar.
- O login do GitHub usa o `gh` (token no cofre do sistema). O app não guarda a senha do GitHub.

## Licença

MIT — veja [LICENSE](LICENSE).

Feito para uso pessoal, com [OpenCode](https://opencode.ai), React, Vite, Newsreader e Instrument Sans.
