import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import {
  MEMORY_FOOTER,
  MEMORY_HEADER,
  createMemory,
  formatMemories,
  splitFacts,
  stripMemoryBlock,
} from "./memory.mjs"

const FIXED_NOW = 1_765_000_000_000

function tempStore(limits = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "casual-memory-"))
  const store = createMemory({ dir: directory, limits, now: () => FIXED_NOW })
  return {
    directory,
    store,
    cleanup: () => fs.rmSync(directory, { recursive: true, force: true }),
  }
}

function ingestPair(store, sessionID, userText, assistantText, extra = {}) {
  return store.ingest("luna", { sessionID, userText, assistantText, ...extra })
}

test("retrieve ranqueia a lembrança mais relevante primeiro", () => {
  const { store, cleanup } = tempStore()
  try {
    ingestPair(
      store,
      "ses_cat",
      "Meu gato se chama Mingau e gosta de dormir no sofá.",
      "O Mingau parece um gato muito tranquilo.",
    )
    ingestPair(
      store,
      "ses_ball",
      "O Flamengo ganhou o jogo de futebol ontem à noite.",
      "Que vitória do Flamengo no futebol!",
    )
    ingestPair(store, "ses_wifi", "A senha do Wi-Fi é azul quarenta e dois.", "Anotado.")

    const cat = store.retrieve("luna", "qual é o nome do meu gato?", 5)
    assert.ok(cat.length > 0)
    assert.match(cat[0].text, /Mingau/)

    const football = store.retrieve("luna", "como foi o jogo do Flamengo?", 5)
    assert.ok(football.length > 0)
    assert.match(football[0].text, /Flamengo/)

    const wifi = store.retrieve("luna", "senha do wi-fi", 5)
    assert.ok(wifi.length > 0)
    assert.match(wifi[0].text, /azul quarenta/)

    assert.deepEqual(store.retrieve("luna", "assunto completamente sem relação", 5), [])
  } finally {
    cleanup()
  }
})

test("ingestão deduplica pelo hash do conteúdo", () => {
  const { store, cleanup } = tempStore()
  try {
    const first = ingestPair(store, "ses_1", "Prefiro café sem açúcar.", "Boa, café puro.")
    assert.equal(first.added, 2)

    const again = ingestPair(store, "ses_1", "Prefiro café sem açúcar.", "Boa, café puro.")
    assert.equal(again.added, 0)
    assert.equal(again.duplicates, 2)

    const otherSession = ingestPair(store, "ses_2", "Prefiro café sem açúcar.", "Boa, café puro.")
    assert.equal(otherSession.added, 0)
    assert.equal(otherSession.duplicates, 2)
    assert.equal(store.stats("luna").entries, 2)
  } finally {
    cleanup()
  }
})

test("rotação limita entradas por arquivo e quantidade de arquivos", () => {
  const { directory, store, cleanup } = tempStore({
    maxEntries: 2,
    maxBytes: 10 * 1024 * 1024,
    maxArchives: 2,
    summaryEntries: 2,
  })
  try {
    const words = ["alicate", "bussola", "caderno", "diamante", "envelope"]
    for (let index = 0; index < words.length; index += 1) {
      ingestPair(
        store,
        `ses_${index}`,
        `Guarde esta palavra única: ${words[index]}.`,
        `Palavra ${words[index]} guardada na memória.`,
      )
    }

    const active = path.join(directory, "luna.jsonl")
    const activeLines = fs
      .readFileSync(active, "utf8")
      .split("\n")
      .filter(Boolean)
    assert.ok(activeLines.length <= 2, "arquivo ativo deve respeitar maxEntries")

    const archives = fs
      .readdirSync(directory)
      .filter((name) => name.startsWith("luna.archive-") && name.endsWith(".jsonl"))
    assert.equal(archives.length, 2, "deve manter apenas maxArchives")

    const stats = store.stats("luna")
    assert.equal(stats.archives, 2)
    assert.equal(stats.entries, 6)
    assert.ok(stats.bytes > 0)

    // A palavra mais antiga já saiu da janela retida.
    assert.deepEqual(store.retrieve("luna", "alicate", 5), [])
    assert.ok(store.retrieve("luna", "envelope", 5).length > 0)
  } finally {
    cleanup()
  }
})

test("rotação também respeita maxBytes", () => {
  const { directory, store, cleanup } = tempStore({
    maxEntries: 100,
    maxBytes: 700,
    maxArchives: 3,
    maxUserChars: 300,
    maxAssistantChars: 300,
  })
  try {
    for (let index = 0; index < 6; index += 1) {
      ingestPair(
        store,
        `ses_bytes_${index}`,
        `Registro ${index} com ${"texto ".repeat(30)}`,
        `Resposta ${index} com ${"conteúdo ".repeat(30)}`,
      )
    }
    const archives = fs
      .readdirSync(directory)
      .filter((name) => name.startsWith("luna.archive-") && name.endsWith(".jsonl"))
    assert.ok(archives.length >= 1, "deve ter rotacionado por tamanho")
    const activeSize = fs.statSync(path.join(directory, "luna.jsonl")).size
    assert.ok(activeSize <= 700 + 2_000, "arquivo ativo não deve crescer sem limite")
  } finally {
    cleanup()
  }
})

test("formata bloco de injeção delimitado, com resumo e limite de caracteres", () => {
  const { store, cleanup } = tempStore()
  try {
    ingestPair(
      store,
      "ses_mem",
      "Meu projeto se chama Casual e usa React com Vite.",
      "O Casual também tem um servidor Node em server.mjs.",
    )
    const entries = store.retrieve("luna", "qual o nome do projeto e a stack?", 8)
    const summary = store.summary("luna")
    const block = formatMemories(entries, { summary, maxChars: 4_000 })

    assert.ok(block.startsWith(MEMORY_HEADER))
    assert.match(block, /### Resumo rolante/)
    assert.match(block, /### Lembranças/)
    assert.match(block, /Casual/)
    assert.ok(block.endsWith(MEMORY_FOOTER))
    assert.ok(block.length <= 4_000)

    const bounded = formatMemories(entries, { summary, maxChars: 300 })
    assert.ok(bounded.length <= 300)

    assert.equal(formatMemories([], { summary: "", maxChars: 400 }), "")
  } finally {
    cleanup()
  }
})

test("stripMemoryBlock devolve o texto original depois do bloco", () => {
  const original = "Qual é a minha stack mesmo?"
  const block = formatMemories(
    [{ ts: FIXED_NOW, role: "user", text: "A stack é React + Vite.", tags: [], sessionID: "ses_x" }],
    { summary: "Temas recentes:\n- stack", maxChars: 1_000 },
  )
  const injected = `${block}\n\n${original}`
  assert.equal(stripMemoryBlock(injected), original)
  assert.equal(stripMemoryBlock(`texto normal ${MEMORY_HEADER} sem fim`), "texto normal")
})

test("fatos opcionais dividem a resposta longa em entradas", () => {
  const { store, cleanup } = tempStore()
  try {
    const result = store.ingest("luna", {
      sessionID: "ses_facts",
      userText: "Me conte as regras do projeto.",
      assistantText:
        "A primeira regra é manter o código simples. A segunda regra é rodar os testes sempre. A terceira regra é documentar as limitações.",
      facts: true,
    })
    assert.equal(result.added, 4)
    const facts = store.list("luna", { limit: 10 }).filter((entry) => entry.tags.includes("fato"))
    assert.equal(facts.length, 3)
    assert.deepEqual(splitFacts("Curto."), ["Curto."])
  } finally {
    cleanup()
  }
})
