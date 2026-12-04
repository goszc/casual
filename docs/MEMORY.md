# Memória dos agentes

Cada agente tem memória persistente entre sessões. O objetivo é lembrar de decisões,
preferências e conversas antigas sem carregar o histórico inteiro no contexto.

## Como funciona

1. Quando uma execução termina, o cliente envia o último par usuário/assistente para
   `POST /api/memory/:agent/ingest`.
2. O servidor grava uma entrada compacta em `data/memory/<agent>.jsonl`:
   `ts`, `sessionID`, `role`, `text`, `hash`.
3. Antes de um novo prompt, o servidor tokeniza o texto, remove stopwords pt-BR e ranqueia
   as entradas com um BM25 lexical.
4. As 8 melhores entradas + um resumo extrativo entram em um bloco
   `## Memória relevante (recuperada)`, limitado a 4.000 caracteres.
5. O bloco é removido da mensagem exibida na UI para o chat continuar limpo.

## O que fica guardado

- Texto do usuário e do assistente, truncado por entrada.
- Hash SHA-256 para deduplicar o mesmo conteúdo.
- Nenhum segredo é extraído de propósito; evite colar chaves no chat.

## Limites

- Retenção padrão: ~8k entradas por arquivo ativo + 8 arquivos rotacionados.
- Busca lexical, não semântica: paráfrases distantes podem não ser encontradas.
- O ingest é disparado pelo cliente; se a aba fechar no meio, o último turno pode não ser
  salvo.
- Memória é local (`data/memory`), não sai do PC.

## Próximo passo

- SQLite FTS5 para manter todo o histórico em disco com BM25 real.
- Embeddings + `sqlite-vec`/LanceDB para busca híbrida.
- Consolidação por LLM: fatos, preferências e decisões com importância e expiração.
- Ingest no servidor, ouvindo o evento de idle, sem depender do navegador.

## API

```text
POST /api/memory/:agent/ingest   { sessionID, userText, assistantText }
GET  /api/memory/:agent?query=...&limit=...
```
