import http from "node:http"
import fs from "node:fs"
import fsp from "node:fs/promises"
import path from "node:path"
import os from "node:os"
import crypto from "node:crypto"
import { spawn, execFile } from "node:child_process"
import { promisify } from "node:util"
import { fileURLToPath } from "node:url"
import { memory } from "./memory.mjs"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC = path.join(HERE, "public")
const DATA = path.join(HERE, "data")
const HOME = os.homedir()
const WORKSPACE = path.join(HOME, "Casual")
const SHARED = path.join(WORKSPACE, "_shared")
const GLOBAL_FILE = path.join(SHARED, "GLOBAL.md")

const PORT = Number(process.env.CASUAL_PORT || 8788)
const HOST = process.env.CASUAL_HOST || "0.0.0.0"
const OPENCODE_URL = process.env.OPENCODE_URL || "http://127.0.0.1:28894"
const OPENCODE_CLI =
  process.env.OPENCODE_CLI ||
  path.join(
    process.env.LOCALAPPDATA || path.join(HOME, "AppData", "Local"),
    "Programs",
    "ai.opencode.desktop",
    "resources",
    "opencode-cli.exe",
  )

fs.mkdirSync(DATA, { recursive: true })
fs.mkdirSync(SHARED, { recursive: true })
fs.mkdirSync(WORKSPACE, { recursive: true })

function readJSON(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"))
  } catch (error) {
    if (!fs.existsSync(file)) return fallback
    try {
      const corrupt = path.join(DATA, "corrupt")
      fs.mkdirSync(corrupt, { recursive: true })
      fs.copyFileSync(file, path.join(corrupt, `${path.basename(file)}.${Date.now()}`))
      console.error("[casual] JSON corrompido:", file, error.message)
      const backup = `${file}.bak`
      if (fs.existsSync(backup)) return JSON.parse(fs.readFileSync(backup, "utf8"))
    } catch {}
    if (path.basename(file) === "config.json") throw error
    return fallback
  }
}

function writeJSON(file, value) {
  const temporary = `${file}.${process.pid}.tmp`
  const text = JSON.stringify(value, null, 2) + "\n"
  fs.writeFileSync(temporary, text)
  try {
    const descriptor = fs.openSync(temporary, "r+")
    fs.fsyncSync(descriptor)
    fs.closeSync(descriptor)
  } catch {}
  try {
    if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.bak`)
  } catch {}
  fs.renameSync(temporary, file)
}

// ---------- config ----------

const CONFIG_FILE = path.join(DATA, "config.json")
const config = readJSON(CONFIG_FILE, {})
if (!config.secret) config.secret = crypto.randomBytes(32).toString("hex")
if (!config.password) {
  config.password = process.env.CASUAL_PASSWORD || crypto.randomBytes(5).toString("hex")
}
writeJSON(CONFIG_FILE, config)
fs.writeFileSync(path.join(DATA, "password.txt"), config.password + "\n")

const OC_PASSWORD = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(HOME, ".config/opencode/service.json"), "utf8")).password
  } catch {
    return process.env.OPENCODE_PASSWORD || ""
  }
})()
const OC_AUTH = "Basic " + Buffer.from(`opencode:${OC_PASSWORD}`).toString("base64")

const GH_CLI =
  process.env.GH_CLI ||
  [
    "C:\\Program Files\\GitHub CLI\\gh.exe",
    path.join(process.env.LOCALAPPDATA || "", "Programs", "GitHub CLI", "gh.exe"),
  ].find((candidate) => candidate && fs.existsSync(candidate)) ||
  "gh"

const GIT_CLI = ["C:\\Program Files\\Git\\cmd\\git.exe", "git"].find(
  (candidate) => candidate === "git" || fs.existsSync(candidate),
)

const execFileAsync = promisify(execFile)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function cheapestChatModel() {
  const data = await oc("GET", "/api/model")
  const list = (data?.data ?? []).filter(
    (model) => model.type === "chat" && model.enabled !== false && Array.isArray(model.cost) && model.cost[0],
  )
  list.sort((a, b) => {
    const costA = (a.cost[0].input || 0) + (a.cost[0].output || 0)
    const costB = (b.cost[0].input || 0) + (b.cost[0].output || 0)
    return costA - costB || (b.limit?.context || 0) - (a.limit?.context || 0)
  })
  return list[0]
}

async function runGh(args) {
  return execFileAsync(GH_CLI, args, {
    windowsHide: true,
    timeout: 120_000,
    maxBuffer: 8 * 1024 * 1024,
  })
}

async function githubUser() {
  try {
    const { stdout } = await runGh(["api", "user"])
    const user = JSON.parse(stdout)
    return { connected: true, login: user.login, name: user.name, avatar: user.avatar_url }
  } catch {
    return { connected: false }
  }
}

let githubLogin = {
  status: "idle",
  code: null,
  url: "https://github.com/login/device",
  error: null,
  user: null,
  process: null,
  timer: null,
  log: "",
}

function publicGithubLogin() {
  return {
    status: githubLogin.status,
    code: githubLogin.code,
    url: githubLogin.url,
    error: githubLogin.error,
    user: githubLogin.user,
  }
}

async function markGithubConnected(timer) {
  const user = await githubUser()
  if (!user.connected) return false
  githubLogin.status = "connected"
  githubLogin.user = user
  githubLogin.error = null
  if (timer) clearInterval(timer)
  if (githubLogin.timer) clearInterval(githubLogin.timer)
  githubLogin.timer = null
  try {
    githubLogin.process?.kill()
  } catch {}
  githubLogin.process = null
  await runGh(["auth", "setup-git", "--hostname", "github.com"]).catch(() => {})
  return true
}

async function startGithubLogin() {
  if (githubLogin.status === "pending" && githubLogin.process) return publicGithubLogin()
  if (!fs.existsSync(GH_CLI) && GH_CLI !== "gh") {
    githubLogin = { ...githubLogin, status: "failed", error: "GitHub CLI não encontrado." }
    return publicGithubLogin()
  }

  const child = spawn(
    GH_CLI,
    ["auth", "login", "--hostname", "github.com", "--git-protocol", "https", "--web", "--clipboard", "--scopes", "repo"],
    { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
  )

  githubLogin = {
    status: "pending",
    code: null,
    url: "https://github.com/login/device",
    error: null,
    user: null,
    process: child,
    timer: null,
    log: "",
  }

  const append = (chunk) => {
    githubLogin.log = (githubLogin.log + chunk).slice(-8000)
    const code = /One-time code \(([A-Z0-9-]+)\)/i.exec(githubLogin.log)
    if (code) githubLogin.code = code[1]
    const url = /(https:\/\/github\.com\/login\/device)/i.exec(githubLogin.log)
    if (url) githubLogin.url = url[1]
  }
  child.stdout.on("data", (chunk) => append(String(chunk)))
  child.stderr.on("data", (chunk) => append(String(chunk)))
  setTimeout(() => {
    try {
      child.stdin.write("\n")
    } catch {}
  }, 1200)

  const timer = setInterval(() => {
    if (githubLogin.status !== "pending") return
    void markGithubConnected(timer)
  }, 2500)
  githubLogin.timer = timer
  timer.unref?.()

  child.on("close", async () => {
    if (githubLogin.status === "connected") return
    const connected = await markGithubConnected(timer)
    if (!connected && githubLogin.status === "pending") {
      githubLogin.status = "failed"
      githubLogin.error = githubLogin.log.trim().slice(-500) || "O login não foi concluído."
      clearInterval(timer)
      githubLogin.process = null
    }
  })

  return publicGithubLogin()
}

// ---------- agents ----------

const AGENTS_FILE = path.join(DATA, "agents.json")

const DEFAULT_GLOBAL = `# Contexto global

- Idioma: português do Brasil.
- Estilo: direto, sem enrolação, com personalidade.
- Prefira respostas curtas; aprofunde quando o assunto pedir.
- Nunca finja ter executado algo: se não executou, diga.
`

if (!fs.existsSync(GLOBAL_FILE)) fs.writeFileSync(GLOBAL_FILE, DEFAULT_GLOBAL)

function slugify(name) {
  return (
    String(name)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "agente"
  )
}

function defaultAgent() {
  return {
    id: "nana",
    name: "Nana",
    emoji: "🌙",
    color: "#B23A18",
    persona:
      "Você é a Nana, uma assistente pessoal casual e afiada.\n" +
      "Fale como uma amiga inteligente: direta, calorosa e sem formalidade excessiva.\n" +
      "Você pode executar ações de verdade (ler e escrever arquivos, rodar comandos) quando isso ajudar.\n" +
      "Prefira respostas curtas; aprofunde quando o assunto pedir.\n" +
      "Nunca finja ter executado algo: se não executou, diga.",
    model: { providerID: "opencode-go", modelID: "deepseek-v4.1-flash" },
    autoApprove: false,
    createdAt: Date.now(),
  }
}

let agents = readJSON(AGENTS_FILE, [])
if (!Array.isArray(agents) || agents.length === 0) {
  agents = [defaultAgent()]
  writeJSON(AGENTS_FILE, agents)
}

const CHAT_AGENT_ID = "casual"
const CHATS_DIR = path.join(WORKSPACE, "_chats")

function isChatAgent(agent) {
  return !!agent && agent.kind === "chat" && agent.hidden === true
}

function defaultChatAgent() {
  const fallback =
    agents.find((agent) => !isChatAgent(agent) && agent.model?.providerID && agent.model?.modelID)?.model ||
    defaultAgent().model
  return {
    id: CHAT_AGENT_ID,
    name: "Chats",
    emoji: "💬",
    color: "#6B7280",
    persona: "",
    model: fallback,
    autoApprove: false,
    kind: "chat",
    hidden: true,
    createdAt: Date.now(),
  }
}

// Built-in, non-editable agent behind the plain "Chats" section. It has no
// persona: its AGENTS.md contains only the shared global context.
function ensureChatAgent() {
  let agent = agents.find((item) => isChatAgent(item))
  if (!agent) {
    const clash = agents.some((item) => item.id === CHAT_AGENT_ID)
    agent = { ...defaultChatAgent(), ...(clash ? { id: `${CHAT_AGENT_ID}-chat` } : {}) }
    agents.push(agent)
  }
  agent.name = "Chats"
  agent.kind = "chat"
  agent.hidden = true
  agent.persona = ""
  if (!agent.model?.providerID || !agent.model?.modelID) agent.model = defaultChatAgent().model
  return agent
}

ensureChatAgent()

function saveAgents() {
  writeJSON(AGENTS_FILE, agents)
}

saveAgents()

function readGlobal() {
  try {
    return fs.readFileSync(GLOBAL_FILE, "utf8")
  } catch {
    return ""
  }
}

function agentDir(agent) {
  if (isChatAgent(agent)) return CHATS_DIR
  return path.join(WORKSPACE, agent.id)
}

function agentPrompt(agent) {
  const source = readGlobal()
  const global = source.trim()
  if (isChatAgent(agent)) return source
  return [
    `# ${agent.name}`,
    "",
    agent.persona.trim(),
    "",
    global ? "## Contexto global (compartilhado)\n\n" + global : "",
    "",
    "## Operação",
    "",
    `- Seu diretório de trabalho é \`${agentDir(agent)}\`.`,
    "- Use as ferramentas disponíveis quando a tarefa pedir ação, não só texto.",
    "- Se algo falhar, mostre o erro e o próximo passo — sem inventar resultado.",
  ]
    .filter(Boolean)
    .join("\n")
}

async function writeAgentFiles(agent) {
  const dir = agentDir(agent)
  await fsp.mkdir(dir, { recursive: true })
  await fsp.writeFile(path.join(dir, "AGENTS.md"), agentPrompt(agent))
  const model = agent.model ? `${agent.model.providerID}/${agent.model.modelID}` : undefined
  const config = { $schema: "https://opencode.ai/config.json" }
  if (model) config.model = model
  await fsp.writeFile(path.join(dir, "opencode.json"), JSON.stringify(config, null, 2) + "\n")
  return dir
}

for (const agent of agents) {
  await writeAgentFiles(agent)
}

// ---------- opencode client ----------

async function oc(method, pathname, body) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  try {
    const response = await fetch(OPENCODE_URL + pathname, {
      method,
      headers: {
        Authorization: OC_AUTH,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        Accept: "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
    const text = await response.text()
    let data
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
    if (!response.ok) {
      const message =
        (data && (data.message || data.error?.message || data.type)) || `OpenCode respondeu HTTP ${response.status}`
      const error = new Error(message)
      error.status = response.status
      error.data = data
      throw error
    }
    return data
  } finally {
    clearTimeout(timer)
  }
}

// ---------- engine watchdog ----------

let engineStarting = false
let lastEngineAttempt = 0
let engineCliLogged = false

async function ensureEngine() {
  try {
    await oc("GET", "/api/info")
    return
  } catch {
    // offline or starting
  }
  if (engineStarting || Date.now() - lastEngineAttempt < 120_000) return
  if (!fs.existsSync(OPENCODE_CLI)) {
    if (!engineCliLogged) {
      console.error("[casual] OpenCode offline e CLI não encontrada em:", OPENCODE_CLI)
      engineCliLogged = true
    }
    return
  }
  engineStarting = true
  lastEngineAttempt = Date.now()
  console.log("[casual] OpenCode offline; tentando iniciar o serviço…")
  try {
    const child = spawn(OPENCODE_CLI, ["service", "start"], {
      windowsHide: true,
      detached: true,
      stdio: "ignore",
    })
    child.unref()
  } catch (error) {
    console.error("[casual] falha ao iniciar OpenCode:", error.message)
  }
  setTimeout(() => {
    engineStarting = false
  }, 20_000)
}

setInterval(() => void ensureEngine(), 60_000).unref()

// ---------- auth ----------

function sign(exp) {
  return crypto.createHmac("sha256", config.secret).update(String(exp)).digest("hex")
}

function makeToken() {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000
  return `${exp}.${sign(exp)}`
}

function validToken(token) {
  if (!token) return false
  const [exp, sig] = String(token).split(".")
  if (!exp || !sig) return false
  if (Number(exp) < Date.now()) return false
  const expected = sign(exp)
  return expected.length === sig.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
}

function parseCookies(req) {
  const out = {}
  for (const part of String(req.headers.cookie || "").split(";")) {
    const index = part.indexOf("=")
    if (index < 0) continue
    out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim())
  }
  return out
}

function isLocal(req) {
  const host = String(req.headers.host || "").split(":")[0].toLowerCase()
  const hostOk = host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]"
  const proxied =
    req.headers["x-forwarded-for"] ||
    req.headers["forwarded"] ||
    req.headers["tailscale-user-login"] ||
    req.headers["cf-connecting-ip"]
  if (!hostOk || proxied) return false
  const address = req.socket.remoteAddress || ""
  return address === "127.0.0.1" || address === "::1" || address === "::ffff:127.0.0.1"
}

function isAuthed(req) {
  if (isLocal(req)) return true
  return validToken(parseCookies(req).casual)
}

// ---------- helpers ----------

function json(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" })
  res.end(body)
}

function fail(res, status, message) {
  json(res, status, { error: message })
}

async function body(req, maxBytes = 4_000_000) {
  return new Promise((resolve, reject) => {
    let data = ""
    req.on("data", (chunk) => {
      data += chunk
      if (data.length > maxBytes) {
        reject(new Error("Corpo grande demais"))
        req.destroy()
      }
    })
    req.on("end", () => {
      if (!data) return resolve({})
      try {
        resolve(JSON.parse(data))
      } catch {
        reject(new Error("JSON inválido"))
      }
    })
    req.on("error", reject)
  })
}

function publicAgent(agent) {
  return {
    id: agent.id,
    name: agent.name,
    emoji: agent.emoji,
    color: agent.color,
    persona: agent.persona,
    model: agent.model,
    autoApprove: !!agent.autoApprove,
    kind: agent.kind === "chat" ? "chat" : "agent",
    hidden: !!agent.hidden,
    directory: agentDir(agent),
  }
}

function findAgent(id) {
  return agents.find((agent) => agent.id === id)
}

function chatModel(model, fallback) {
  if (!model) return fallback
  return {
    providerID: model.providerID,
    modelID: model.modelID || model.id,
    ...(model.variant ? { variant: model.variant } : {}),
  }
}

const ARCHIVED_FILE = path.join(DATA, "archived.json")
const archivedData = readJSON(ARCHIVED_FILE, [])
const archivedSet = new Set(
  Array.isArray(archivedData) ? archivedData.filter((id) => typeof id === "string") : [],
)

function saveArchivedChats() {
  writeJSON(ARCHIVED_FILE, [...archivedSet])
}

function setChatArchived(sessionID, archived) {
  if (archived) archivedSet.add(sessionID)
  else archivedSet.delete(sessionID)
  saveArchivedChats()
  return archived
}

async function listChats(agent) {
  const directory = path.resolve(agentDir(agent))
  const data = await oc(
    "GET",
    "/api/session?limit=200&order=desc&parentID=null&directory=" + encodeURIComponent(agentDir(agent)),
  )
  const sessions = (data?.data ?? []).filter(
    (session) => !session.parentID && session.location?.directory && path.resolve(session.location.directory) === directory,
  )
  sessions.sort((a, b) => (b.time?.updated || 0) - (a.time?.updated || 0))
  return sessions.map((session) => ({
    id: session.id,
    title: session.title || "Nova conversa",
    updated: session.time?.updated || session.time?.created || 0,
    created: session.time?.created || 0,
    cost: session.cost || 0,
    agent: agent.id,
    model: chatModel(session.model, agent.model),
    archived: archivedSet.has(session.id),
  }))
}

const sessionAgentCache = new Map()

async function siteChatAgent(sessionID) {
  const cached = sessionAgentCache.get(sessionID)
  if (cached && Date.now() - cached.at < 60_000) return cached.agent
  try {
    const data = await oc("GET", "/api/session/" + encodeURIComponent(sessionID))
    const directory = data?.data?.location?.directory
    if (!directory) return undefined
    const agent = agents.find((item) => path.resolve(agentDir(item)) === path.resolve(directory))
    if (agent) sessionAgentCache.set(sessionID, { agent, at: Date.now() })
    return agent
  } catch {
    return undefined
  }
}

async function assertChatAccess(sessionID) {
  const agent = await siteChatAgent(sessionID)
  if (!agent) {
    const error = new Error("Sessão fora dos agentes do Casual")
    error.status = 403
    throw error
  }
  return agent
}

async function materializeFiles(sessionID, files) {
  if (!Array.isArray(files) || files.length === 0) return undefined
  const agent = await siteChatAgent(sessionID)
  if (!agent) throw new Error("Não encontrei a pasta do agente para salvar o anexo")
  const directory = path.join(agentDir(agent), ".attachments")
  await fsp.mkdir(directory, { recursive: true })
  const out = []
  for (const file of files) {
    const uri = String(file?.uri || "")
    if (!uri.startsWith("data:")) {
      out.push(file)
      continue
    }
    const match = /^data:([^;,]*)?(;base64)?,([\s\S]*)$/.exec(uri)
    if (!match) throw new Error("Anexo inválido")
    const mime = match[1] || file.mime || "application/octet-stream"
    const raw = match[2] ? Buffer.from(match[3], "base64") : Buffer.from(decodeURIComponent(match[3]))
    if (raw.length > 20 * 1024 * 1024) throw new Error(`${file.name || "Anexo"} passa de 20 MB`)
    const base =
      path
        .basename(String(file.name || "anexo"))
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
        .slice(0, 80) || "anexo"
    const saved = `${Date.now()}-${crypto.randomBytes(2).toString("hex")}-${base}`
    const full = path.join(directory, saved)
    await fsp.writeFile(full, raw)
    out.push({
      ...file,
      uri: encodeURI("file:///" + full.replace(/\\/g, "/")),
      name: base,
      mime,
    })
  }
  return out
}

// ---------- static ----------

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
}

async function staticFile(req, res, pathname) {
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "")
  const file = path.resolve(PUBLIC, rel)
  if (!file.startsWith(PUBLIC)) return fail(res, 403, "Forbidden")
  try {
    const stat = await fsp.stat(file)
    if (stat.isDirectory()) throw new Error("dir")
    const data = await fsp.readFile(file)
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": file.endsWith("index.html") ? "no-store" : "public, max-age=3600",
    })
    res.end(data)
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" })
    res.end("Not found")
  }
}

// ---------- server ----------

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost")
  const pathname = url.pathname

  try {
    if (pathname === "/api/health" || pathname === "/api/ready") {
      const started = Date.now()
      try {
        const info = await oc("GET", "/api/info")
        return json(res, 200, {
          ok: true,
          engine: true,
          latency: Date.now() - started,
          version: info?.version,
          url: OPENCODE_URL,
        })
      } catch (error) {
        return json(res, 503, {
          ok: false,
          engine: false,
          latency: Date.now() - started,
          error: error.message,
          url: OPENCODE_URL,
        })
      }
    }

    if (pathname === "/api/login" && req.method === "POST") {
      const input = await body(req)
      if (String(input.password || "") !== config.password) return fail(res, 401, "Senha incorreta")
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Set-Cookie": `casual=${encodeURIComponent(makeToken())}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`,
      })
      return res.end(JSON.stringify({ ok: true }))
    }

    if (pathname === "/api/logout" && req.method === "POST") {
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Set-Cookie": "casual=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
      })
      return res.end(JSON.stringify({ ok: true }))
    }

    if (pathname === "/api/me") {
      return json(res, 200, { authed: isAuthed(req), local: isLocal(req) })
    }

    if (pathname === "/api/events") {
      if (!isAuthed(req)) return fail(res, 401, "Não autenticado")
      const controller = new AbortController()
      let upstream
      try {
        upstream = await fetch(OPENCODE_URL + "/api/event", {
          headers: { Authorization: OC_AUTH, Accept: "text/event-stream" },
          signal: controller.signal,
        })
      } catch (error) {
        return fail(res, 502, "OpenCode indisponível: " + error.message)
      }
      if (!upstream.ok || !upstream.body) return fail(res, 502, "OpenCode recusou o stream")
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      })
      res.write(": connected\n\n")
      const reader = upstream.body.getReader()
      const pump = (async () => {
        try {
          while (true) {
            const { value, done } = await reader.read()
            if (done) break
            res.write(Buffer.from(value))
          }
        } catch {}
        res.end()
      })()
      req.on("close", () => {
        controller.abort()
        reader.cancel().catch(() => {})
      })
      await pump
      return
    }

    if (pathname.startsWith("/api/")) {
      if (!isAuthed(req)) return fail(res, 401, "Não autenticado")

      // ----- bootstrap -----
      if (pathname === "/api/bootstrap" && req.method === "GET") {
        const models = await oc("GET", "/api/model").catch(() => ({ data: [] }))
        const list = (models?.data ?? [])
          .filter((model) => model.type === "chat" && model.enabled !== false)
          .map((model) => ({
            id: model.id,
            modelID: model.modelID,
            providerID: model.providerID,
            name: model.name || model.modelID,
            variants: (model.variants ?? []).map((variant) => variant.id ?? variant),
            context: model.limit?.context,
            limit: model.limit ?? null,
            cost: model.cost?.[0] ?? null,
          }))
          .sort((a, b) => {
            if (a.providerID !== b.providerID) return a.providerID === "opencode-go" ? -1 : 1
            return a.name.localeCompare(b.name)
          })
        return json(res, 200, {
          agents: agents.map(publicAgent),
          global: readGlobal(),
          models: list,
          opencode: OPENCODE_URL,
        })
      }

      // ----- status / usage / commands -----
      if (pathname === "/api/status") {
        try {
          const info = await oc("GET", "/api/info")
          return json(res, 200, { ok: true, info })
        } catch (error) {
          return json(res, 200, { ok: false, error: error.message })
        }
      }

      if (pathname === "/api/usage") {
        const agent = findAgent(url.searchParams.get("agent")) || agents[0]
        if (!agent) return json(res, 200, { data: null })
        try {
          const data = await oc(
            "GET",
            "/api/experimental/usage/limits?location[directory]=" + encodeURIComponent(agentDir(agent)),
          )
          return json(res, 200, data)
        } catch (error) {
          return json(res, 200, { data: null, error: error.message })
        }
      }

      if (pathname === "/api/spend") {
        const agent = findAgent(url.searchParams.get("agent")) || agents[0]
        try {
          const data = await oc("POST", "/api/rpc/go.usage/get", {
            input: agent ? { model: agent.model.modelID } : {},
          })
          return json(res, 200, data)
        } catch (error) {
          return json(res, 200, { output: { ok: false, error: error.message } })
        }
      }

      if (pathname === "/api/approvals" && req.method === "GET") {
        const agent = findAgent(url.searchParams.get("agent"))
        if (!agent) return json(res, 200, { data: [] })
        try {
          const data = await oc(
            "GET",
            "/api/permission/request?location[directory]=" + encodeURIComponent(agentDir(agent)),
          )
          return json(res, 200, data)
        } catch (error) {
          return json(res, 200, { data: [], error: error.message })
        }
      }

      // ----- github (OAuth via GitHub CLI) -----
      if (pathname === "/api/github/status" && req.method === "GET") {
        const installed = GH_CLI === "gh" || fs.existsSync(GH_CLI)
        const user = installed ? await githubUser() : { connected: false }
        return json(res, 200, { installed, ...user })
      }

      if (pathname === "/api/github/login" && req.method === "POST") {
        return json(res, 200, await startGithubLogin())
      }

      if (pathname === "/api/github/login/status" && req.method === "GET") {
        return json(res, 200, publicGithubLogin())
      }

      if (pathname === "/api/github/logout" && req.method === "POST") {
        try {
          await runGh(["auth", "logout", "--hostname", "github.com", "--yes"])
        } catch (error) {
          return fail(res, 502, String(error.stderr || error.message).slice(0, 500))
        }
        githubLogin = { status: "idle", code: null, url: "https://github.com/login/device", error: null, user: null, process: null, timer: null, log: "" }
        return json(res, 200, { ok: true })
      }

      if (pathname === "/api/github/repo" && req.method === "POST") {
        const input = await body(req)
        const agent = findAgent(input.agent)
        if (!agent) return fail(res, 404, "Agente não encontrado")
        const user = await githubUser()
        if (!user.connected) return fail(res, 401, "Conecte o GitHub primeiro")

        const name =
          String(input.name || `casual-${agent.id}`)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9._-]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 80) || `casual-${agent.id}`
        const description = String(input.description || `Casual — ${agent.name}`).slice(0, 350)

        let repo
        try {
          const { stdout } = await runGh([
            "api",
            "user/repos",
            "-f",
            `name=${name}`,
            "-f",
            `description=${description}`,
            "-F",
            "private=false",
          ])
          repo = JSON.parse(stdout)
        } catch (error) {
          return fail(res, 502, `GitHub: ${String(error.stderr || error.message).slice(0, 600)}`)
        }

        const directory = agentDir(agent)
        await fsp.mkdir(directory, { recursive: true })
        const gitignore = path.join(directory, ".gitignore")
        if (!fs.existsSync(gitignore)) {
          await fsp.writeFile(
            gitignore,
            ["node_modules/", ".attachments/", "*.log", ".env", ".env.*", "*.pem", "*.key", ""].join("\n"),
          )
        }

        const git = (args) =>
          execFileAsync(GIT_CLI, ["-C", directory, ...args], {
            windowsHide: true,
            timeout: 120_000,
            maxBuffer: 8 * 1024 * 1024,
          })

        try {
          if (!fs.existsSync(path.join(directory, ".git"))) {
            await git(["init", "-b", "main"])
          }
          await git(["add", "-A"])
          try {
            await git([
              "-c",
              `user.name=${user.name || user.login}`,
              "-c",
              `user.email=${user.login}@users.noreply.github.com`,
              "commit",
              "-m",
              `Casual: ${agent.name} workspace`,
            ])
          } catch (error) {
            const output = String(error.stdout || "") + String(error.stderr || "")
            if (!/nothing to commit|no changes added/i.test(output)) throw error
          }

          await runGh(["auth", "setup-git", "--hostname", "github.com"]).catch(() => {})
          const remote = `https://github.com/${repo.owner.login}/${repo.name}.git`
          try {
            await git(["remote", "add", "origin", remote])
          } catch {
            await git(["remote", "set-url", "origin", remote])
          }
          await git(["push", "-u", "origin", "HEAD:main"])
          return json(res, 200, { repo: { url: repo.html_url, fullName: repo.full_name, name: repo.name } })
        } catch (error) {
          return fail(
            res,
            502,
            `Repositório criado em ${repo.html_url}, mas o push falhou: ${String(error.stderr || error.message).slice(0, 600)}`,
          )
        }
      }

      if (pathname === "/api/commands") {
        const agent = findAgent(url.searchParams.get("agent")) || agents[0]
        if (!agent) return json(res, 200, { data: [] })
        try {
          const data = await oc(
            "GET",
            "/api/command?location[directory]=" + encodeURIComponent(agentDir(agent)),
          )
          return json(res, 200, data)
        } catch (error) {
          return json(res, 200, { data: [], error: error.message })
        }
      }

      if (pathname === "/api/attachments" && req.method === "POST") {
        const input = await body(req, 24_000_000)
        const agent = findAgent(url.searchParams.get("agent"))
        if (!agent) return fail(res, 404, "Agente não encontrado")
        const dataUrl = String(input.dataUrl || "")
        const match = /^data:([^;,]*)?(;base64)?,([\s\S]*)$/.exec(dataUrl)
        if (!match) return fail(res, 400, "Anexo inválido")
        const mime = match[1] || input.mime || "application/octet-stream"
        const raw = match[2] ? Buffer.from(match[3], "base64") : Buffer.from(decodeURIComponent(match[3]))
        if (raw.length > 20 * 1024 * 1024) return fail(res, 400, "Anexo passa de 20 MB")
        const original = String(input.name || "anexo")
        const base =
          path
            .basename(original)
            .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
            .slice(0, 80) || "anexo"
        const ext = path.extname(base)
        const stem = path.basename(base, ext).slice(0, 60) || "anexo"
        const saved = `${stem}-${crypto.randomBytes(2).toString("hex")}${ext}`
        const directory = agentDir(agent)
        await fsp.mkdir(directory, { recursive: true })
        const full = path.join(directory, saved)
        await fsp.writeFile(full, raw)
        return json(res, 200, {
          name: saved,
          displayName: original,
          uri: encodeURI("file:///" + full.replace(/\\/g, "/")),
          mime,
          size: raw.length,
        })
      }

      // ----- cost advisor (cheapest model) -----
      if (pathname === "/api/cost/advice" && req.method === "POST") {
        const input = await body(req, 200_000)
        try {
          const model = await cheapestChatModel()
          if (!model) return json(res, 200, { ok: false, error: "Nenhum modelo disponível" })
          const directory = path.join(DATA, "cost-advisor")
          await fsp.mkdir(directory, { recursive: true })
          const created = await oc("POST", "/api/session", {
            title: "Cost advisor",
            model: { id: model.modelID, providerID: model.providerID },
            location: { directory },
          })
          const sessionID = created?.data?.id
          if (!sessionID) throw new Error("Não consegui abrir a sessão de análise")
          const text = [
            "Você é um analista de custo de LLM. Responda em português, em no máximo 4 bullets. Não repita a tabela; seja específico.",
            "1) Onde o gasto está: separe o preço de tabela da sessão do Go oficial. Se o Go não tiver breakdown por modelo, diga isso e não invente.",
            "2) Modelo por tipo de tarefa: rotina, entrada pesada, saída pesada e código. Cite os preços por 1M e o custo por resposta do mix informado.",
            "3) Economia: se trocar o modelo atual pelo mais barato para o mix, calcule o valor por 100 respostas e por mês (assuma ~100 respostas/mês se não houver dado melhor). Compare com o Go.",
            "4) Veredito: se a economia for menor que $0.01 por 100 respostas, diga que trocar de modelo é irrelevante e que o caminho é cortar tokens/chamadas ou usar o Go.",
            "Use apenas os números abaixo. Se faltar dado, diga 'sem dado' em vez de estimar.",
            "",
            String(input.summary || "").slice(0, 16000),
          ].join("\n")
          await oc("POST", `/api/session/${encodeURIComponent(sessionID)}/prompt`, { text })
          const deadline = Date.now() + 75_000
          while (Date.now() < deadline) {
            const info = await oc("GET", `/api/session/${encodeURIComponent(sessionID)}`)
            if (!info?.data?.time?.busy) break
            await sleep(1200)
          }
          const messages = await oc("GET", `/api/session/${encodeURIComponent(sessionID)}/message?order=desc&limit=10`)
          const assistant = (messages?.data ?? [])
            .filter((message) => message.type === "assistant")
            .map((message) =>
              (message.content ?? [])
                .filter((part) => part.type === "text")
                .map((part) => part.text)
                .join(""),
            )
            .filter(Boolean)
            .join("\n\n")
          await oc("DELETE", `/api/session/${encodeURIComponent(sessionID)}`).catch(() => {})
          if (!assistant) throw new Error("A IA não retornou texto")
          return json(res, 200, {
            ok: true,
            model: { providerID: model.providerID, modelID: model.modelID, name: model.name },
            advice: assistant.slice(0, 6000),
          })
        } catch (error) {
          return json(res, 200, { ok: false, error: error.message })
        }
      }

      // ----- global context -----
      if (pathname === "/api/global" && req.method === "GET") {
        return json(res, 200, { global: readGlobal() })
      }      if (pathname === "/api/global" && req.method === "PUT") {
        const input = await body(req)
        await fsp.writeFile(GLOBAL_FILE, String(input.global ?? ""))
        for (const agent of agents) await writeAgentFiles(agent)
        return json(res, 200, { ok: true, global: readGlobal() })
      }

      // ----- agents -----
      if (pathname === "/api/agents" && req.method === "GET") {
        return json(res, 200, { agents: agents.map(publicAgent) })
      }

      if (pathname === "/api/agents" && req.method === "POST") {
        const input = await body(req)
        const name = String(input.name || "").trim() || "Agente"
        let id = slugify(name)
        while (agents.some((agent) => agent.id === id)) id = id + "-" + crypto.randomBytes(2).toString("hex")
        const agent = {
          id,
          name,
          emoji: String(input.emoji || "✨").slice(0, 8),
          color: String(input.color || "#8FD3A8"),
          persona: String(input.persona || "").trim() || `Você é ${name}, um assistente casual e direto.`,
          model: input.model?.modelID
            ? {
                providerID: input.model.providerID,
                modelID: input.model.modelID,
                ...(input.model.variant ? { variant: input.model.variant } : {}),
              }
            : defaultAgent().model,
          autoApprove: !!input.autoApprove,
          createdAt: Date.now(),
        }
        agents.push(agent)
        saveAgents()
        await writeAgentFiles(agent)
        return json(res, 200, { agent: publicAgent(agent) })
      }

      const agentMatch = pathname.match(/^\/api\/agents\/([^/]+)$/)
      if (agentMatch) {
        const agent = findAgent(decodeURIComponent(agentMatch[1]))
        if (!agent) return fail(res, 404, "Agente não encontrado")
        if (isChatAgent(agent)) return fail(res, 403, "O agente interno de Chats não pode ser alterado")
        if (req.method === "PATCH") {
          const input = await body(req)
          if (input.name !== undefined) agent.name = String(input.name).trim() || agent.name
          if (input.emoji !== undefined) agent.emoji = String(input.emoji).slice(0, 8)
          if (input.color !== undefined) agent.color = String(input.color)
          if (input.persona !== undefined) agent.persona = String(input.persona)
          if (input.model?.modelID)
            agent.model = {
              providerID: input.model.providerID,
              modelID: input.model.modelID,
              ...(input.model.variant ? { variant: input.model.variant } : {}),
            }
          if (input.autoApprove !== undefined) agent.autoApprove = !!input.autoApprove
          saveAgents()
          await writeAgentFiles(agent)
          return json(res, 200, { agent: publicAgent(agent) })
        }
        if (req.method === "DELETE") {
          agents = agents.filter((item) => item.id !== agent.id)
          saveAgents()
          return json(res, 200, { ok: true })
        }
      }

      // ----- long-term memory -----
      const memoryMatch = pathname.match(/^\/api\/memory\/([^/]+)(\/ingest)?$/)
      if (memoryMatch) {
        const agent = findAgent(decodeURIComponent(memoryMatch[1]))
        if (!agent) return fail(res, 404, "Agente não encontrado")

        if (memoryMatch[2] === "/ingest") {
          if (req.method !== "POST") return fail(res, 405, "Use POST")
          const input = await body(req, 500_000)
          const sessionID = String(input.sessionID || "").trim()
          if (!sessionID) return fail(res, 400, "sessionID é obrigatório")
          const owner = await siteChatAgent(sessionID)
          if (!owner) return fail(res, 403, "Sessão fora dos agentes do Casual")
          if (owner.id !== agent.id) return fail(res, 403, "Sessão não pertence a este agente")
          if (!String(input.userText || "").trim() && !String(input.assistantText || "").trim()) {
            return fail(res, 400, "Nada para guardar")
          }
          const result = memory.ingest(agent.id, {
            sessionID,
            userText: input.userText,
            assistantText: input.assistantText,
            tags: input.tags,
            facts: !!input.facts,
          })
          return json(res, 200, { ok: true, ...result })
        }

        if (req.method !== "GET") return fail(res, 405, "Use GET")
        const query = url.searchParams.get("query") || ""
        const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 20, 1), 100)
        try {
          return json(res, 200, {
            agent: agent.id,
            summary: memory.summary(agent.id),
            stats: memory.stats(agent.id),
            entries: memory.list(agent.id, { query, limit }),
          })
        } catch (error) {
          return fail(res, error.status || 500, error.message)
        }
      }

      // ----- chats -----
      if (pathname === "/api/chats" && req.method === "GET") {
        const agent = findAgent(url.searchParams.get("agent"))
        if (!agent) return fail(res, 404, "Agente não encontrado")
        return json(res, 200, { chats: await listChats(agent) })
      }

      if (pathname === "/api/chats" && req.method === "POST") {
        const input = await body(req)
        const agent = findAgent(input.agent)
        if (!agent) return fail(res, 404, "Agente não encontrado")
        await writeAgentFiles(agent)
        const payload = {
          agent: "build",
          model: {
            id: agent.model.modelID,
            providerID: agent.model.providerID,
            ...(agent.model.variant ? { variant: agent.model.variant } : {}),
          },
          location: { directory: agentDir(agent) },
          metadata: { casualAgent: agent.id },
        }
        if (agent.autoApprove) {
          payload.permissions = [{ action: "*", resource: "*", effect: "allow" }]
        } else {
          payload.permissions = [
            { action: "read", resource: "*", effect: "allow" },
            { action: "glob", resource: "*", effect: "allow" },
            { action: "grep", resource: "*", effect: "allow" },
            { action: "webfetch", resource: "*", effect: "allow" },
            { action: "websearch", resource: "*", effect: "allow" },
            { action: "edit", resource: "*", effect: "ask" },
            { action: "shell", resource: "*", effect: "ask" },
            { action: "external_directory", resource: "*", effect: "ask" },
          ]
        }
        const created = await oc("POST", "/api/session", payload)
        const session = created?.data
        return json(res, 200, {
          chat: {
            id: session.id,
            title: session.title || "Nova conversa",
            created: session.time?.created || Date.now(),
            updated: session.time?.updated || Date.now(),
            cost: 0,
            agent: agent.id,
            model: chatModel(session.model, agent.model),
            archived: false,
          },
        })
      }

      const chatMatch = pathname.match(
        /^\/api\/chats\/([^/]+)(?:\/(messages|prompt|permission|model|interrupt|archive|unarchive))?$/,
      )
      const messageMatch = pathname.match(/^\/api\/chats\/([^/]+)\/message\/([^/]+)$/)
      if (messageMatch && req.method === "GET") {
        const sessionID = decodeURIComponent(messageMatch[1])
        await assertChatAccess(sessionID)
        const data = await oc(
          "GET",
          `/api/session/${encodeURIComponent(sessionID)}/message/${encodeURIComponent(decodeURIComponent(messageMatch[2]))}`,
        )
        return json(res, 200, data)
      }
      if (chatMatch) {
        const sessionID = decodeURIComponent(chatMatch[1])
        const action = chatMatch[2]
        const owner = await assertChatAccess(sessionID)

        if ((action === "archive" || action === "unarchive") && req.method === "POST") {
          const archived = setChatArchived(sessionID, action === "archive")
          return json(res, 200, { ok: true, archived })
        }

        if (!action && req.method === "GET") {
          const data = await oc("GET", "/api/session/" + encodeURIComponent(sessionID))
          return json(res, 200, data)
        }

        if (!action && req.method === "PATCH") {
          const input = await body(req)
          const data = await oc("PATCH", "/api/session/" + encodeURIComponent(sessionID), {
            ...(input.title !== undefined ? { title: input.title } : {}),
          })
          return json(res, 200, data)
        }

        if (!action && req.method === "DELETE") {
          await oc("DELETE", "/api/session/" + encodeURIComponent(sessionID))
          sessionAgentCache.delete(sessionID)
          if (archivedSet.delete(sessionID)) saveArchivedChats()
          return json(res, 200, { ok: true })
        }

        if (action === "messages" && req.method === "GET") {
          const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 200, 1), 500)
          const before = url.searchParams.get("before")
          const params = new URLSearchParams({ order: "desc", limit: String(limit) })
          if (before) params.set("before", before)
          const data = await oc(
            "GET",
            `/api/session/${encodeURIComponent(sessionID)}/message?${params.toString()}`,
          )
          if (Array.isArray(data?.data)) data.data.reverse()
          if (data && typeof data === "object") data.hasMore = Array.isArray(data.data) && data.data.length >= limit
          return json(res, 200, data)
        }

        if (action === "prompt" && req.method === "POST") {
          const input = await body(req, 24_000_000)
          const text = String(input.text || "")
          let promptText = text
          if (text.trim()) {
            try {
              const page = memory.format(owner.id, text, { limit: 8, maxChars: 4000 })
              if (page) promptText = page + "\n\n" + text
            } catch (error) {
              console.error("[casual] memória:", error.message)
            }
          }
          const payload = { text: promptText }
          if (Array.isArray(input.files) && input.files.length) {
            payload.files = await materializeFiles(sessionID, input.files)
          }
          if (Array.isArray(input.agents) && input.agents.length) payload.agents = input.agents
          if (Array.isArray(input.skills) && input.skills.length) payload.skills = input.skills
          if (input.delivery) payload.delivery = input.delivery
          const data = await oc("POST", `/api/session/${encodeURIComponent(sessionID)}/prompt`, payload)
          return json(res, 200, data)
        }

        if (action === "permission" && req.method === "POST") {
          const input = await body(req)
          const data = await oc(
            "POST",
            `/api/session/${encodeURIComponent(sessionID)}/permission/${encodeURIComponent(input.requestID)}/reply`,
            { decision: input.decision || "once" },
          )
          return json(res, 200, data || { ok: true })
        }

        if (action === "model" && req.method === "POST") {
          const input = await body(req)
          const data = await oc("POST", `/api/session/${encodeURIComponent(sessionID)}/model`, {
            model: {
              id: input.modelID,
              providerID: input.providerID,
              ...(input.variant ? { variant: input.variant } : {}),
            },
          })
          return json(res, 200, data || { ok: true })
        }

        if (action === "interrupt" && req.method === "POST") {
          const data = await oc("POST", `/api/session/${encodeURIComponent(sessionID)}/interrupt`, { resume: false })
          return json(res, 200, data || { ok: true })
        }
      }

      return fail(res, 404, "Rota não encontrada")
    }

    return staticFile(req, res, pathname)
  } catch (error) {
    console.error("[casual]", req.method, pathname, error.message)
    const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 500
    return fail(res, status, error.message || "Erro interno")
  }
})

server.listen(PORT, HOST, () => {
  console.log("")
  console.log("  Casual está no ar")
  console.log(`  Local:   http://localhost:${PORT}`)
  if (HOST === "0.0.0.0") {
    const nets = os.networkInterfaces()
    for (const list of Object.values(nets)) {
      for (const net of list || []) {
        if (net.family === "IPv4" && !net.internal) console.log(`  Rede:    http://${net.address}:${PORT}`)
      }
    }
  }
  console.log(`  Senha (fora deste PC): ${config.password}`)
  console.log(`  OpenCode: ${OPENCODE_URL}`)
  console.log("")
  setTimeout(() => void ensureEngine(), 4_000).unref()
})
