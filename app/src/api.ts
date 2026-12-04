import type {
  Agent,
  Bootstrap,
  Chat,
  EventEnvelope,
  MemoryPage,
  Message,
  ModelRef,
  Permission,
  ToolCall,
} from "./types"

type RequestOptions = {
  method?: string
  body?: unknown
  headers?: Record<string, string>
}

async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers } = init
  const response = await fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(headers || {}),
    },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  })
  const text = await response.text()
  let data: unknown = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { raw: text }
  }
  if (!response.ok) {
    const message =
      (data as { error?: string; message?: string })?.error ||
      (data as { message?: string })?.message ||
      `Erro ${response.status}`
    const error = new Error(message) as Error & { status?: number }
    error.status = response.status
    throw error
  }
  return data as T
}

export const api = {
  me: () => request<{ authed: boolean; local: boolean }>("/api/me"),

  login: (password: string) => request<{ ok: true }>("/api/login", { method: "POST", body: { password } }),

  logout: () => request<{ ok: true }>("/api/logout", { method: "POST" }),

  bootstrap: () => request<Bootstrap>("/api/bootstrap"),

  saveGlobal: (global: string) =>
    request<{ ok: true; global: string }>("/api/global", { method: "PUT", body: { global } }),

  agents: {
    create: (input: Partial<Agent>) =>
      request<{ agent: Agent }>("/api/agents", { method: "POST", body: input }),
    update: (id: string, input: Partial<Agent>) =>
      request<{ agent: Agent }>(`/api/agents/${encodeURIComponent(id)}`, { method: "PATCH", body: input }),
    remove: (id: string) =>
      request<{ ok: true }>(`/api/agents/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },

  memory: {
    ingest: (
      agent: string,
      input: { sessionID: string; userText: string; assistantText: string; tags?: string[]; facts?: boolean },
    ) =>
      request<{ ok: true; agent: string; added: number; duplicates: number; entries: number }>(
        `/api/memory/${encodeURIComponent(agent)}/ingest`,
        { method: "POST", body: input },
      ),
    list: (agent: string, query = "", limit = 20) => {
      const params = new URLSearchParams({ limit: String(limit) })
      if (query.trim()) params.set("query", query)
      return request<MemoryPage>(`/api/memory/${encodeURIComponent(agent)}?${params.toString()}`)
    },
  },

  chats: {
    list: (agent: string) =>
      request<{ chats: Chat[] }>(`/api/chats?agent=${encodeURIComponent(agent)}`),
    create: (agent: string) => request<{ chat: Chat }>("/api/chats", { method: "POST", body: { agent } }),
    get: (id: string) => request<{ data: Record<string, unknown> }>(`/api/chats/${encodeURIComponent(id)}`),
    messages: (id: string) =>
      request<{ data: unknown[] }>(`/api/chats/${encodeURIComponent(id)}/messages`),
    message: (id: string, messageID: string) =>
      request<{ data: unknown }>(
        `/api/chats/${encodeURIComponent(id)}/message/${encodeURIComponent(messageID)}`,
      ),
    prompt: (id: string, text: string, files?: unknown[], delivery?: "steer" | "queue") =>
      request<unknown>(`/api/chats/${encodeURIComponent(id)}/prompt`, {
        method: "POST",
        body: { text, files, delivery },
      }),
    rename: (id: string, title: string) =>
      request<unknown>(`/api/chats/${encodeURIComponent(id)}`, { method: "PATCH", body: { title } }),
    archive: (id: string) =>
      request<{ ok: true; archived: boolean }>(`/api/chats/${encodeURIComponent(id)}/archive`, {
        method: "POST",
        body: {},
      }),
    unarchive: (id: string) =>
      request<{ ok: true; archived: boolean }>(`/api/chats/${encodeURIComponent(id)}/unarchive`, {
        method: "POST",
        body: {},
      }),
    remove: (id: string) =>
      request<{ ok: true }>(`/api/chats/${encodeURIComponent(id)}`, { method: "DELETE" }),
    setModel: (id: string, model: ModelRef) =>
      request<unknown>(`/api/chats/${encodeURIComponent(id)}/model`, {
        method: "POST",
        body: { providerID: model.providerID, modelID: model.modelID, variant: model.variant },
      }),
    permission: (id: string, requestID: string, decision: "once" | "always" | "reject") =>
      request<unknown>(`/api/chats/${encodeURIComponent(id)}/permission`, {
        method: "POST",
        body: { requestID, decision },
      }),
    interrupt: (id: string) =>
      request<unknown>(`/api/chats/${encodeURIComponent(id)}/interrupt`, { method: "POST", body: {} }),
  },
}

// ---------- message normalization ----------

const MEMORY_HEADER = "## Memória relevante (recuperada)"
const MEMORY_FOOTER = "<!-- fim da memória -->"

// O servidor injeta memória no texto enviado ao OpenCode. Ela não deve
// reaparecer como se o usuário tivesse digitado tudo aquilo.
export function stripMemoryBlock(value: string): string {
  const text = String(value || "")
  const start = text.indexOf(MEMORY_HEADER)
  if (start < 0) return text
  const end = text.indexOf(MEMORY_FOOTER, start)
  if (end < 0) return text.slice(0, start).trim()
  return (text.slice(0, start) + text.slice(end + MEMORY_FOOTER.length))
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function stringify(value: unknown): string {
  if (value === undefined || value === null) return ""
  if (typeof value === "string") return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

export function toolFromPart(part: Record<string, unknown>): ToolCall {
  const state = (part.state || {}) as Record<string, unknown>
  return {
    id: String(part.id || ""),
    name: String(part.name || "ferramenta"),
    status: String(state.status || "completed"),
    input: state.input,
    content: state.content,
    error: state.error,
    metadata: state.metadata as Record<string, unknown> | undefined,
    startedAt: (part.time as { created?: number } | undefined)?.created,
    completedAt: (part.time as { completed?: number } | undefined)?.completed,
  }
}

export function normalizeMessages(raw: unknown[]): Message[] {
  const out: Message[] = []

  function pushAssistant(message: Message) {
    const last = out[out.length - 1]
    if (last && last.role === "assistant") {
      if (message.text) last.text = last.text ? `${last.text}\n\n${message.text}` : message.text
      if (message.reasoning) {
        last.reasoning = last.reasoning ? `${last.reasoning}\n\n${message.reasoning}` : message.reasoning
      }
      if (message.tools.length) {
        const seen = new Set(last.tools.map((tool) => tool.id))
        last.tools = [...last.tools, ...message.tools.filter((tool) => !seen.has(tool.id))]
      }
      if (message.cost) last.cost = (last.cost || 0) + message.cost
      if (message.tokens) last.tokens = message.tokens
      if (message.model) last.model = message.model
      if (message.mode) last.mode = message.mode
      if (message.completed) last.completed = message.completed
      if (message.firstToken) last.firstToken = message.firstToken
      return
    }
    out.push(message)
  }

  for (const item of raw as Record<string, unknown>[]) {
    const type = item.type
    if (type === "user") {
      out.push({
        id: String(item.id),
        role: "user",
        text: stripMemoryBlock(String(item.text || (item.payload as { text?: string })?.text || "")),
        tools: [],
        time: (item.time as { created?: number })?.created,
      })
    } else if (type === "assistant") {
      const content = (item.content || []) as Record<string, unknown>[]
      const text = content
        .filter((part) => part.type === "text")
        .map((part) => String(part.text || ""))
        .join("")
      const reasoning = content
        .filter((part) => part.type === "reasoning")
        .map((part) => String(part.text || ""))
        .join("")
      const tools = content.filter((part) => part.type === "tool").map(toolFromPart)
      if (!text && !reasoning && tools.length === 0) continue
      const rawModel = item.model as
        | { id?: string; modelID?: string; providerID?: string; variant?: string }
        | undefined
      pushAssistant({
        id: String(item.id),
        role: "assistant",
        text,
        reasoning,
        tools,
        time: (item.time as { created?: number })?.created,
        completed: (item.time as { completed?: number })?.completed,
        firstToken: (item.time as { firstToken?: number })?.firstToken,
        mode: String(item.agent || item.mode || "build"),
        cost: item.cost as number | undefined,
        tokens: item.tokens as Message["tokens"],
        model: rawModel
          ? {
              providerID: rawModel.providerID || "",
              modelID: rawModel.modelID || rawModel.id || "",
              ...(rawModel.variant ? { variant: rawModel.variant } : {}),
            }
          : undefined,
      })
    } else if (type === "shell" && item.command) {
      const exit = item.exit
      const ok = exit === 0 || exit === "0"
      pushAssistant({
        id: String(item.id),
        role: "assistant",
        text: "",
        tools: [
          {
            id: String(item.id),
            name: "shell",
            status: item.status === "running" ? "running" : ok ? "completed" : "error",
            input: { command: item.command },
            content: item.output ? [{ type: "text", text: (item.output as { output?: string }).output || "" }] : [],
            error: ok ? undefined : { message: `exit ${stringify(exit)}` },
          },
        ],
        time: (item.time as { created?: number })?.created,
      })
    }
  }
  return out
}

export function toolOutput(tool: ToolCall): string {
  const chunks: string[] = []
  const content = tool.content
  if (Array.isArray(content)) {
    for (const item of content as Record<string, unknown>[]) {
      if (typeof item === "string") chunks.push(item)
      else if (item.type === "text" && item.text) chunks.push(String(item.text))
      else if (item.type === "file" && item.path) chunks.push(`[arquivo] ${item.path}`)
      else chunks.push(stringify(item))
    }
  } else if (content) {
    chunks.push(stringify(content))
  }
  if (tool.error) {
    const error = tool.error as { message?: string }
    chunks.push(error.message || stringify(tool.error))
  }
  return chunks.join("\n").trim()
}

export function toolInputText(tool: ToolCall): string {
  if (typeof tool.input === "string") return tool.input
  const input = tool.input as Record<string, unknown> | undefined
  if (!input) return ""
  if (typeof input.command === "string") return input.command
  if (typeof input.filePath === "string") return input.filePath
  if (typeof input.path === "string") return input.path
  return stringify(input)
}

export type { Permission, EventEnvelope }

// ---------- event stream ----------

export function openEventStream(
  onEvent: (event: EventEnvelope) => void,
  onState?: (state: "connecting" | "connected" | "offline") => void,
) {
  let controller: AbortController | null = null
  let stopped = false
  let attempt = 0

  async function run() {
    while (!stopped) {
      controller = new AbortController()
      try {
        onState?.("connecting")
        const response = await fetch("/api/events", {
          signal: controller.signal,
          headers: { Accept: "text/event-stream" },
        })
        if (!response.ok || !response.body) throw new Error(`stream ${response.status}`)
        onState?.("connected")
        attempt = 0
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ""
        while (!stopped) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          let index
          while ((index = buffer.indexOf("\n\n")) >= 0) {
            const chunk = buffer.slice(0, index)
            buffer = buffer.slice(index + 2)
            const line = chunk.split("\n").find((entry) => entry.startsWith("data:"))
            if (!line) continue
            try {
              onEvent(JSON.parse(line.slice(5).trim()) as EventEnvelope)
            } catch {
              // ignore malformed frames
            }
          }
        }
      } catch {
        if (stopped) return
        onState?.("offline")
      }
      attempt += 1
      await new Promise((resolve) => setTimeout(resolve, Math.min(1000 * attempt, 5000)))
    }
  }

  void run()

  return () => {
    stopped = true
    controller?.abort()
  }
}
