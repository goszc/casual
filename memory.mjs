import fs from "node:fs"
import path from "node:path"
import crypto from "node:crypto"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))

export const MEMORY_HEADER = "## Memória relevante (recuperada)"
export const MEMORY_FOOTER = "<!-- fim da memória -->"

export const DEFAULT_LIMITS = Object.freeze({
  // Per active file. Older files rotate to <agent>.archive-*.jsonl.
  maxEntries: 8_000,
  maxBytes: 16 * 1024 * 1024,
  maxArchives: 8,
  maxUserChars: 1_200,
  maxAssistantChars: 2_000,
  maxTags: 8,
  maxTagChars: 32,
  summaryEntries: 14,
  summaryChars: 1_400,
  injectChars: 4_000,
})

// Palavras funcionais do português (e alguns termos de conversa) que não
// ajudam a distinguir uma lembrança de outra.
const STOPWORDS = new Set(
  `
  a acho agora ai ainda algo alguma algumas alguns ali ano anos antes ao aos
  apenas apos aquela aquelas aquele aqueles aqui as assim ate atras bem bom
  cada cara certo com como contra coisa coisas da dai das de dela delas dele
  deles demais depois desde dessa desse desta deste deve devem devia dia dias
  disse diz dizer do dos e ela elas ele eles em embora entre era eram essa
  essas esse esses esta estas este estes estou eu fazer fez fica ficar foi
  foram ha hoje hora horas isso isto ja la lado mais mas me mesmo meu meus
  minha minhas momento muito muita muitas muitos na nao nas nem nenhum nessa
  nesse nesta neste ninguem no nos nossa nosso nossos nossa nossas num numa
  nunca o os ou outra outras outro outros para pela pelas pelo pelos per
  pode podem poder pois por porque pra preciso pq qual quais quando quanto
  quanta quantos quantas que quem sabe sao se sem ser sera seu seus si sido
  so sobre sou sua suas talvez tambem tanto tao te tem tempo tenho ter teu
  teus tipo tive to todo todos toda todas tudo um uma umas uns vai vamos vao
  vc vcs ver vez voce voces vocês vou ainda agora tipo coisa coisas
  the and for with you your this that from are was were have has had not but
  `.split(/\s+/).filter(Boolean),
)

const K1 = 1.5
const B = 0.75

function compact(value) {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\s+/g, " ")
    .trim()
}

function truncate(value, max) {
  const text = String(value ?? "")
  if (text.length <= max) return text
  if (max <= 1) return text.slice(0, Math.max(0, max))
  return text.slice(0, max - 1).trimEnd() + "…"
}

export function stripMemoryBlock(value) {
  const text = String(value ?? "")
  const start = text.indexOf(MEMORY_HEADER)
  if (start < 0) return text.trim()
  const end = text.indexOf(MEMORY_FOOTER, start)
  if (end < 0) return text.slice(0, start).trim()
  return (text.slice(0, start) + text.slice(end + MEMORY_FOOTER.length))
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function safeAgent(agent) {
  const id = String(agent ?? "")
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id)) {
    const error = new Error("Agente inválido para memória")
    error.status = 400
    throw error
  }
  return id
}

function contentHash(role, text) {
  return crypto.createHash("sha256").update(role).update("\u0000").update(text).digest("hex")
}

function normalizeTags(value, limits = DEFAULT_LIMITS) {
  if (!Array.isArray(value)) return []
  const out = []
  for (const item of value) {
    const tag = compact(item).toLowerCase().slice(0, limits.maxTagChars)
    if (!tag || out.includes(tag)) continue
    out.push(tag)
    if (out.length >= limits.maxTags) break
  }
  return out
}

// Stemming leve para aproximar plural/singular e algumas terminações comuns.
function stem(token) {
  if (token.length <= 4) return token
  if (token.endsWith("oes")) return token.slice(0, -3) + "ao"
  if (token.endsWith("aes")) return token.slice(0, -3) + "ao"
  if (token.endsWith("ais")) return token.slice(0, -3) + "al"
  if (token.endsWith("eis")) return token.slice(0, -3) + "el"
  if (token.endsWith("ois")) return token.slice(0, -3) + "ol"
  if (token.endsWith("ns")) return token.slice(0, -2) + "m"
  if (token.endsWith("s")) return token.slice(0, -1)
  return token
}

export function tokenize(value) {
  const text = String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
  if (!text) return []
  const tokens = []
  for (const raw of text.split(/\s+/)) {
    if (raw.length < 2 || /^\d+$/.test(raw) || STOPWORDS.has(raw)) continue
    const token = stem(raw)
    if (token.length < 2 || STOPWORDS.has(token)) continue
    tokens.push(token)
  }
  return tokens
}

export function splitFacts(value, maxFacts = 4) {
  const text = String(value ?? "").trim()
  if (!text) return []
  const parts = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => compact(part.replace(/^[•*\-–—]\s*/, "")))
    .filter((part) => part.length >= 16)
  const unique = [...new Set(parts)]
  if (unique.length === 0) return [compact(text)]
  return unique.slice(0, Math.max(1, maxFacts))
}

function entryFor(role, text, sessionID, tags, now) {
  const clean = compact(text)
  const hash = contentHash(role, clean)
  return {
    v: 1,
    id: crypto.randomBytes(8).toString("hex"),
    ts: now,
    sessionID: String(sessionID ?? "").slice(0, 200),
    role,
    text: clean,
    ...(tags.length ? { tags } : {}),
    hash,
  }
}

function storedEntry(raw, limits) {
  if (!raw || typeof raw !== "object") return null
  const role = raw.role === "assistant" ? "assistant" : raw.role === "user" ? "user" : ""
  if (!role) return null
  const text = truncate(compact(raw.text), Math.max(limits.maxUserChars, limits.maxAssistantChars))
  if (!text) return null
  const tags = normalizeTags(raw.tags, limits)
  return {
    v: 1,
    id: String(raw.id || crypto.randomBytes(8).toString("hex")).slice(0, 40),
    ts: Number.isFinite(Number(raw.ts)) ? Number(raw.ts) : 0,
    sessionID: String(raw.sessionID ?? "").slice(0, 200),
    role,
    text,
    ...(tags.length ? { tags } : {}),
    hash: /^[a-f0-9]{64}$/.test(String(raw.hash || "")) ? raw.hash : contentHash(role, text),
  }
}

function readJsonl(file, limits) {
  let data
  try {
    data = fs.readFileSync(file, "utf8")
  } catch {
    return { entries: [], bytes: 0, needsNewline: false }
  }
  const entries = []
  for (const line of data.split("\n")) {
    if (!line.trim()) continue
    try {
      const entry = storedEntry(JSON.parse(line), limits)
      if (entry) entries.push(entry)
    } catch {
      // Linha parcial/corrompida no fim do arquivo é ignorada.
    }
  }
  return {
    entries,
    bytes: Buffer.byteLength(data),
    needsNewline: data.length > 0 && !data.endsWith("\n"),
  }
}

function appendLine(file, line) {
  const descriptor = fs.openSync(file, "a")
  try {
    fs.writeSync(descriptor, line)
    try {
      fs.fsyncSync(descriptor)
    } catch {
      // fsync é melhor esforço; o append já foi feito.
    }
  } finally {
    fs.closeSync(descriptor)
  }
}

function writeAtomic(file, text) {
  const temporary = `${file}.${process.pid}.tmp`
  fs.writeFileSync(temporary, text)
  try {
    fs.renameSync(temporary, file)
  } catch {
    fs.writeFileSync(file, text)
    try {
      fs.unlinkSync(temporary)
    } catch {}
  }
}

function formatDate(ts) {
  const date = new Date(Number(ts) || 0)
  return Number.isNaN(date.getTime()) ? "—" : date.toISOString().slice(0, 10)
}

function roleLabel(role) {
  return role === "assistant" ? "assistente" : "usuário"
}

function memoryLine(entry) {
  const tags = Array.isArray(entry.tags) && entry.tags.length ? ` · ${entry.tags.join(", ")}` : ""
  const session = entry.sessionID ? ` · ${String(entry.sessionID).slice(0, 8)}` : ""
  return `- [${formatDate(entry.ts)} · ${roleLabel(entry.role)}${session}${tags}] ${truncate(entry.text, 420)}`
}

export function formatMemories(entries, options = {}) {
  const list = Array.isArray(entries) ? entries.filter((entry) => entry && entry.text) : []
  const summary = compact(options.summary)
  const maxChars = Math.max(120, Number(options.maxChars) || DEFAULT_LIMITS.injectChars)
  if (!list.length && !summary) return ""

  const header = String(options.title || MEMORY_HEADER)
  const footer = MEMORY_FOOTER
  let budget = maxChars - Buffer.byteLength(header) - Buffer.byteLength(footer) - 8
  if (budget < 40) return truncate(header, maxChars)

  const blocks = []

  if (summary) {
    const text = truncate(summary, Math.min(1_000, Math.max(20, budget - 24)))
    const block = `### Resumo rolante\n${text}`
    if (Buffer.byteLength(block) <= budget) {
      blocks.push(block)
      budget -= Buffer.byteLength(block) + 2
    }
  }

  const heading = "### Lembranças"
  let entryBlock = heading
  let added = 0
  for (const entry of list) {
    const line = memoryLine(entry)
    const candidate = `${entryBlock}\n${line}`
    if (Buffer.byteLength(candidate) > budget) break
    entryBlock = candidate
    added += 1
    if (added >= 8) break
  }

  if (added === 0 && list.length) {
    const room = budget - Buffer.byteLength(heading) - 1
    if (room > 30) {
      entryBlock = `${heading}\n${truncate(memoryLine(list[0]), room)}`
      added = 1
    }
  }
  if (added > 0) blocks.push(entryBlock)

  const body = blocks.join("\n\n")
  let out = `${header}\n\n${body}${body ? "\n\n" : ""}${footer}`
  if (Buffer.byteLength(out) > maxChars) {
    out = Buffer.from(out).subarray(0, maxChars).toString("utf8").replace(/\uFFFD/g, "")
  }
  return out
}

export function createMemory(options = {}) {
  const directory = path.resolve(options.dir || path.join(HERE, "data", "memory"))
  const limits = { ...DEFAULT_LIMITS, ...(options.limits || {}) }
  const now = typeof options.now === "function" ? options.now : Date.now
  const states = new Map()

  const activePath = (agent) => path.join(directory, `${agent}.jsonl`)
  const summaryPath = (agent) => path.join(directory, `${agent}.summary.md`)

  function archiveFiles(agent) {
    let names = []
    try {
      names = fs.readdirSync(directory)
    } catch {
      return []
    }
    const prefix = `${agent}.archive-`
    return names
      .filter((name) => name.startsWith(prefix) && name.endsWith(".jsonl"))
      .sort()
      .map((name) => path.join(directory, name))
  }

  function ensureDirectory() {
    fs.mkdirSync(directory, { recursive: true })
  }

  function addDocument(state, entry) {
    if (state.seen.has(entry.hash)) return false
    state.seen.add(entry.hash)
    state.entries.push(entry)
    const tokens = tokenize(`${entry.text} ${(entry.tags || []).join(" ")}`)
    const tf = new Map()
    for (const token of tokens) tf.set(token, (tf.get(token) || 0) + 1)
    state.docs.push({ entry, tf, len: tokens.length })
    state.totalLen += tokens.length
    for (const token of tf.keys()) state.df.set(token, (state.df.get(token) || 0) + 1)
    return true
  }

  function load(agent) {
    ensureDirectory()
    const state = {
      entries: [],
      docs: [],
      df: new Map(),
      seen: new Set(),
      totalLen: 0,
      activeEntries: 0,
      activeBytes: 0,
      activeNeedsNewline: false,
      archives: 0,
    }

    for (const file of archiveFiles(agent)) {
      const read = readJsonl(file, limits)
      state.archives += 1
      for (const entry of read.entries) addDocument(state, entry)
    }

    const active = activePath(agent)
    if (fs.existsSync(active)) {
      const read = readJsonl(active, limits)
      state.activeEntries = read.entries.length
      state.activeBytes = read.bytes
      state.activeNeedsNewline = read.needsNewline
      for (const entry of read.entries) addDocument(state, entry)
    }

    states.set(agent, state)
    return state
  }

  function stateFor(agent) {
    return states.get(agent) || load(agent)
  }

  function uniqueArchive(agent) {
    ensureDirectory()
    const stamp = String(Date.now()).padStart(14, "0")
    let suffix = 0
    while (true) {
      const name = `${agent}.archive-${stamp}${suffix ? `-${suffix}` : ""}.jsonl`
      const full = path.join(directory, name)
      if (!fs.existsSync(full)) return full
      suffix += 1
    }
  }

  function pruneArchives(agent) {
    const files = archiveFiles(agent)
    const keep = Math.max(0, Number(limits.maxArchives) || 0)
    const excess = files.length - keep
    for (let index = 0; index < excess; index += 1) {
      try {
        fs.unlinkSync(files[index])
      } catch {}
    }
    return archiveFiles(agent).length
  }

  function rotate(agent, state) {
    const active = activePath(agent)
    if (!fs.existsSync(active)) {
      state.activeEntries = 0
      state.activeBytes = 0
      state.activeNeedsNewline = false
      return false
    }
    if (state.activeBytes === 0) return false
    fs.renameSync(active, uniqueArchive(agent))
    pruneArchives(agent)
    // Relê os arquivos para que entradas de arquivos descartados também
    // desapareçam do índice em memória. Mantemos o mesmo objeto no cache para
    // que o ingest continue atualizando os contadores vivos.
    const fresh = load(agent)
    Object.assign(state, fresh)
    states.set(agent, state)
    return true
  }

  function writeSummary(agent, state) {
    const users = state.entries
      .filter((entry) => entry.role === "user")
      .sort((a, b) => a.ts - b.ts)
      .slice(-Math.max(1, limits.summaryEntries))
    const lines = users.map(
      (entry) =>
        `- ${formatDate(entry.ts)}${entry.sessionID ? ` (${entry.sessionID.slice(0, 8)})` : ""}: ${truncate(entry.text, 170)}`,
    )
    const text = lines.length
      ? truncate(`Temas recentes:\n${lines.join("\n")}`, limits.summaryChars)
      : ""
    if (text) writeAtomic(summaryPath(agent), text + "\n")
    else {
      try {
        fs.unlinkSync(summaryPath(agent))
      } catch {}
    }
    return text
  }

  function ingest(agent, input = {}) {
    const id = safeAgent(agent)
    const sessionID = String(input.sessionID ?? "").trim()
    if (!sessionID) {
      const error = new Error("sessionID é obrigatório")
      error.status = 400
      throw error
    }

    const userText = truncate(
      compact(stripMemoryBlock(input.userText)),
      limits.maxUserChars,
    )
    const assistantText = truncate(
      compact(stripMemoryBlock(input.assistantText)),
      limits.maxAssistantChars,
    )
    const timestamp = Number(input.ts) || now()
    const session = sessionID.slice(0, 200)
    const tags = normalizeTags(input.tags, limits)
    const candidates = []

    if (userText) candidates.push(entryFor("user", userText, session, tags, timestamp))
    if (assistantText) {
      if (input.facts) {
        const facts = splitFacts(assistantText, 4)
        for (const fact of facts) {
          candidates.push(entryFor("assistant", truncate(fact, 900), session, [...tags, "fato"], timestamp))
        }
      } else {
        candidates.push(entryFor("assistant", assistantText, session, tags, timestamp))
      }
    }

    ensureDirectory()
    const state = stateFor(id)
    const active = activePath(id)
    let added = 0
    let duplicates = 0

    for (const candidate of candidates) {
      if (state.seen.has(candidate.hash)) {
        duplicates += 1
        continue
      }
      const line = JSON.stringify(candidate) + "\n"
      const lineBytes = Buffer.byteLength(line)

      if (
        state.activeEntries > 0 &&
        (state.activeEntries + 1 > Math.max(1, limits.maxEntries) ||
          state.activeBytes + lineBytes > Math.max(1, Number(limits.maxBytes) || DEFAULT_LIMITS.maxBytes))
      ) {
        rotate(id, state)
      }

      if (state.activeNeedsNewline) {
        appendLine(active, "\n")
        state.activeBytes += 1
        state.activeNeedsNewline = false
      }

      appendLine(active, line)
      state.activeEntries += 1
      state.activeBytes += lineBytes
      addDocument(state, candidate)
      added += 1
    }

    if (added > 0) {
      try {
        writeSummary(id, state)
      } catch {
        // resumo é conveniência; não falha a ingestão
      }
    }

    return {
      agent: id,
      sessionID: session,
      added,
      duplicates,
      entries: state.entries.length,
    }
  }

  function retrieve(agent, query, limit = 8) {
    const id = safeAgent(agent)
    const state = stateFor(id)
    const safeLimit = Math.min(Math.max(Number(limit) || 8, 1), 50)
    const terms = [...new Set(tokenize(query))]
    if (!terms.length || !state.docs.length) return []

    const count = state.docs.length
    const average = state.totalLen / count || 1
    const timestamp = now()
    const ranked = []

    for (const doc of state.docs) {
      let score = 0
      for (const term of terms) {
        const tf = doc.tf.get(term) || 0
        if (!tf) continue
        const df = state.df.get(term) || 0
        const idf = Math.log(1 + (count - df + 0.5) / (df + 0.5))
        score += idf * ((tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * doc.len) / average)))
      }
      if (score <= 0) continue
      // Um empurrãozinho para o que é recente sem soterrar uma boa correspondência.
      const ageDays = Math.max(0, (timestamp - (doc.entry.ts || 0)) / 86_400_000)
      score *= 1 + 0.12 * Math.exp(-ageDays / 45)
      ranked.push({ entry: doc.entry, score })
    }

    ranked.sort((a, b) => b.score - a.score || (b.entry.ts || 0) - (a.entry.ts || 0))
    return ranked.slice(0, safeLimit).map(({ entry, score }) => ({
      id: entry.id,
      ts: entry.ts,
      sessionID: entry.sessionID,
      role: entry.role,
      text: entry.text,
      tags: entry.tags || [],
      score: Math.round(score * 10_000) / 10_000,
    }))
  }

  function list(agent, options = {}) {
    const id = safeAgent(agent)
    const limit = Math.min(Math.max(Number(options.limit) || 20, 1), 100)
    const query = compact(options.query)
    if (query) return retrieve(id, query, limit)
    return stateFor(id)
      .entries.slice()
      .sort((a, b) => (b.ts || 0) - (a.ts || 0))
      .slice(0, limit)
      .map((entry) => ({
        id: entry.id,
        ts: entry.ts,
        sessionID: entry.sessionID,
        role: entry.role,
        text: entry.text,
        tags: entry.tags || [],
      }))
  }

  function summary(agent) {
    const id = safeAgent(agent)
    try {
      const text = fs.readFileSync(summaryPath(id), "utf8").trim()
      if (text) return truncate(text, limits.summaryChars)
    } catch {}
    const state = stateFor(id)
    if (!state.entries.length) return ""
    try {
      return writeSummary(id, state)
    } catch {
      return ""
    }
  }

  function stats(agent) {
    const id = safeAgent(agent)
    const state = stateFor(id)
    const files = [activePath(id), ...archiveFiles(id)]
    let bytes = 0
    for (const file of files) {
      try {
        bytes += fs.statSync(file).size
      } catch {}
    }
    return {
      entries: state.entries.length,
      bytes,
      archives: state.archives,
      limits: {
        maxEntries: limits.maxEntries,
        maxBytes: limits.maxBytes,
        maxArchives: limits.maxArchives,
      },
    }
  }

  function format(agent, query, options = {}) {
    const id = safeAgent(agent)
    const entries = retrieve(id, query, options.limit || 8)
    const rolling = summary(id)
    return formatMemories(entries, {
      summary: rolling,
      maxChars: options.maxChars || limits.injectChars,
    })
  }

  return { ingest, retrieve, list, summary, stats, format, directory, limits }
}

export const memory = createMemory()
