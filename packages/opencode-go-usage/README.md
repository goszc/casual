# opencode-go-usage

Mostra, em tempo real, o quanto da cota do **OpenCode Go** você já usou.

Janelas exibidas: `5h` (limite rolante), `7d` (semanal) e `30d` (mensal), com a
porcentagem usada e o horário de reset. Também mostra o **consumo em dólares**
(hoje, semana, mês e últimos 30 dias) e os **limites em dólar do modelo atual**
(5h / semana / mês), com o plano detectado automaticamente (Go, Go Plus ou Go Teams).

## O que tem aqui

| Parte | Arquivo | Onde aparece |
| --- | --- | --- |
| Servidor | `src/index.ts` | Busca `GET https://opencode.ai/inference/go/v1/usage` (percentuais), `GET https://opencode.ai/console/api/v2/usage/export?range=30d` (dólares) e `GET https://opencode.ai/inference/go/v1/models` (limites por modelo/plano), usando a credencial OAuth já salva pelo OpenCode. Cache de 20s / 60s / 10min. |
| RPC | `src/rpc.ts` | Contrato entre servidor, TUI e Desktop. |
| TUI | `src/tui.tsx` | Rodapé do prompt (`Go 5h 1% · 7d 8% · 30d 4%`) + comando `/gousage`. |
| Desktop | `src/gui.tsx` | Pill acima do composer + comando `OpenCode Go: ver cota` na paleta. |

## Como carrega

O plugin é um diretório local registrado no `opencode.json` global:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./go-usage-plugin"]
}
```

O arquivo de configuração fica em `~/.config/opencode/opencode.json`.

## Parte Desktop

`dist/gui-experimental.cjs` é um CommonJS escrito à mão. Ele usa apenas os
módulos que o app já injeta (`@opencode/plugin/gui`, `@opencode/plugin/rpc` e
`solid-js`), então não precisa de `npm install` nem de bundler.

`src/gui.tsx` e `vite.config.ts` ficam como versão-fonte equivalente para
quem quiser migrar para o preset oficial (`vite build`) no futuro.

## Requisitos

- Estar logado no OpenCode com uma assinatura Go ativa (`opencode-go`).
- O endpoint oficial `/v1/usage` responde `401` sem chave válida e `403` se a
  conta não tiver Go ativo.

## Notas

- A credencial nunca sai do servidor do OpenCode; a interface só recebe as
  porcentagens.
- O valor é atualizado a cada 30s e logo após cada execução concluída.
- O plano (Go, Go Plus, Go Teams) é detectado comparando o gasto do período com
  os limites do modelo. Para fixar, use `options.plan` no config:
  `{ "package": "./opencode-go-usage", "options": { "plan": "go-plus" } }`.

## Alertas de cota

Quando a janela de **5h**, **7d** ou **30d** cruza **70%**, **90%** ou **100%**,
o plugin mostra um toast e manda uma notificação do sistema (com som). Cada
alerta dispara uma vez por janela: a chave inclui o `resetsAt`, então quando a
cota reseta ele pode avisar de novo. O histórico fica no `localStorage`, para
não repetir o aviso a cada reload da janela.

Limiares e intervalo configuráveis no `opencode.json`:

```jsonc
{
  "plugins": [
    { "package": "./opencode-go-usage", "options": { "alertAt": [60, 85, 100], "refreshSeconds": 30 } }
  ]
}
```

- `alertAt` aceita qualquer lista de porcentagens; o padrão é `[70, 90, 100]`.
- `refreshSeconds` é o intervalo de atualização (mínimo 10).
- Em 100% o toast/notificação usam a variante de erro; abaixo disso, a normal.

