import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { api, normalizeMessages, openEventStream } from "./api"
import type {
  Agent,
  Bootstrap,
  Chat,
  EventEnvelope,
  Message,
  ModelInfo,
  ModelRef,
  Permission,
  Theme,
  ToolCall,
} from "./types"

type Status = "connecting" | "connected" | "offline"
type Toast = { id: number; message: string; kind: "info" | "error" | "success" }
type Live = {
  id: string
  text: string
  reasoning: string
  tools: Record<string, ToolCall>
  startedAt: number
}
export type Quota = {
  data?: {
    go?: {
      rolling?: { percent?: number; status?: string; resetsAt?: string }
      weekly?: { percent?: number; status?: string; resetsAt?: string }
      monthly?: { percent?: number; status?: string; resetsAt?: string }
    }
    budgets?: unknown
  } | null
  error?: string
}

export type Spend = {
  output?: {
    ok: boolean
    error?: string
    dollars?: { today: number; week: number; month: number; last30: number }
    limits?: { modelID: string; name: string; plan: string; monthly: number; weekly: number; rolling: number }
    rolling?: { percent: number; status: string }
    weekly?: { percent: number; status: string }
    monthly?: { percent: number; status: string }
  }
}

type Size = "100" | "112" | "125" | "140"

interface Store {
  ready: boolean
  bootError: string | null
  authed: boolean
  local: boolean
  status: Status
  agents: Agent[]
  plainAgent: Agent | null
  models: ModelInfo[]
  global: string
  agentId: string | null
  chats: Chat[]
  plainChats: Chat[]
  chatId: string | null
  messages: Message[]
  running: boolean
  loadingChat: boolean
  live: Live | null
  permissions: Permission[]
  quota: Quota | null
  spend: Spend | null
  toasts: Toast[]
  theme: Theme
  size: Size
  sound: boolean
  activeAgent: Agent | null
  activeChat: Chat | null
  boot: () => Promise<void>
  login: (password: string) => Promise<void>
  logout: () => Promise<void>
  selectAgent: (id: string, options?: { openLatest?: boolean; fresh?: boolean }) => Promise<void>
  newChat: () => Promise<void>
  newPlainChat: () => Promise<void>
  openChat: (id: string) => Promise<void>
  openPlainChat: (id: string) => Promise<void>
  send: (text: string, files?: AttachmentInput[]) => Promise<void>
  stop: () => Promise<void>
  setModel: (model: ModelRef) => Promise<void>
  renameChat: (id: string, title: string) => Promise<void>
  archiveChat: (id: string, archived: boolean) => Promise<void>
  deleteChat: (id: string) => Promise<void>
  replyPermission: (permission: Permission, decision: "once" | "always" | "reject") => Promise<void>
  createAgent: (input: AgentInput) => Promise<Agent>
  updateAgent: (id: string, input: AgentInput) => Promise<Agent>
  deleteAgent: (id: string) => Promise<void>
  saveGlobal: (global: string) => Promise<void>
  refreshQuota: () => Promise<void>
  setTheme: (theme: Theme) => void
  setSize: (size: Size) => void
  setSound: (sound: boolean) => void
  toast: (message: string, kind?: Toast["kind"]) => void
}

export type AttachmentInput = {
  name: string
  uri: string
  mime: string
  mention?: { start: number; end: number; text: string }
}
export type AgentInput = {
  name: string
  emoji: string
  color: string
  persona: string
  model: ModelRef
  autoApprove: boolean
}

const StoreContext = createContext<Store | null>(null)

const readLocal = (key: string, fallback: string) => {
  try {
    return localStorage.getItem(key) || fallback
  } catch {
    return fallback
  }
}

const initialTheme = (() => {
  const value = readLocal("casual.theme", "paper")
  if (value === "ink" || value === "amethyst") return "ink" as Theme
  return "paper" as Theme
})()

export function CasualProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)
  const [authed, setAuthed] = useState(false)
  const [local, setLocal] = useState(false)
  const [status, setStatus] = useState<Status>("connecting")
  const [agents, setAgents] = useState<Agent[]>([])
  const [plainAgent, setPlainAgent] = useState<Agent | null>(null)
  const [models, setModels] = useState<ModelInfo[]>([])
  const [global, setGlobal] = useState("")
  const [agentId, setAgentId] = useState<string | null>(null)
  const [chats, setChats] = useState<Chat[]>([])
  const [plainChats, setPlainChats] = useState<Chat[]>([])
  const [chatId, setChatId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [running, setRunning] = useState(false)
  const [loadingChat, setLoadingChat] = useState(false)
  const [live, setLive] = useState<Live | null>(null)
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [quota, setQuota] = useState<Quota | null>(null)
  const [spend, setSpend] = useState<Spend | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [theme, setThemeState] = useState<Theme>(initialTheme)
  const [size, setSizeState] = useState<Size>(() => readLocal("casual.size", "112") as Size)
  const [sound, setSoundState] = useState(() => readLocal("casual.sound", "1") === "1")

  const booted = useRef(false)
  const agentIdRef = useRef<string | null>(null)
  const plainAgentRef = useRef<Agent | null>(null)
  const chatIdRef = useRef<string | null>(null)
  const runningRef = useRef(false)
  const liveRef = useRef<Live | null>(null)
  const flushRef = useRef<number | undefined>(undefined)
  const audioRef = useRef<AudioContext | null>(null)
  const toastId = useRef(0)
  const memorySyncRef = useRef("")

  const toast = useCallback((message: string, kind: Toast["kind"] = "info") => {
    const id = ++toastId.current
    setToasts((prev) => [...prev.slice(-2), { id, message, kind }])
    setTimeout(() => setToasts((prev) => prev.filter((item) => item.id !== id)), kind === "error" ? 7000 : 4200)
  }, [])

  const setRunningSafe = useCallback((value: boolean) => {
    runningRef.current = value
    setRunning(value)
  }, [])

  const flushLive = useCallback(() => {
    if (flushRef.current) return
    flushRef.current = window.setTimeout(() => {
      flushRef.current = undefined
      const current = liveRef.current
      setLive(current ? { ...current, tools: { ...current.tools } } : null)
    }, 40)
  }, [])

  const finalizeLive = useCallback(() => {
    const current = liveRef.current
    liveRef.current = null
    setLive(null)
    setRunningSafe(false)
    if (!current) return
    const tools = Object.values(current.tools)
    if (!current.text.trim() && tools.length === 0) return
    const message: Message = {
      id: current.id,
      role: "assistant",
      text: current.text,
      reasoning: current.reasoning,
      tools,
      time: current.startedAt,
      firstToken: current.startedAt,
      completed: Date.now(),
      mode: "build",
    }
    setMessages((prev) => [...prev.filter((item) => item.id !== message.id), message])
  }, [setRunningSafe])

  const chime = useCallback(() => {
    if (!sound) return
    try {
      const context = audioRef.current || new AudioContext()
      audioRef.current = context
      const now = context.currentTime
      const gain = context.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
      gain.connect(context.destination)
      const first = context.createOscillator()
      first.type = "sine"
      first.frequency.value = 660
      first.connect(gain)
      first.start(now)
      first.stop(now + 0.25)
      const second = context.createOscillator()
      second.type = "sine"
      second.frequency.value = 990
      second.connect(gain)
      second.start(now + 0.12)
      second.stop(now + 0.5)
    } catch {
      // audio is a nicety
    }
  }, [sound])

  const loadChats = useCallback(async (id: string) => {
    const data = await api.chats.list(id)
    setChats(data.chats)
    if (plainAgentRef.current?.id === id) setPlainChats(data.chats)
    return data.chats
  }, [])

  const loadPlainChats = useCallback(async () => {
    const agent = plainAgentRef.current
    if (!agent) return []
    const data = await api.chats.list(agent.id)
    setPlainChats(data.chats)
    return data.chats
  }, [])

  const patchChat = useCallback((id: string, patch: Partial<Chat>) => {
    setChats((prev) => prev.map((chat) => (chat.id === id ? { ...chat, ...patch } : chat)))
    setPlainChats((prev) => prev.map((chat) => (chat.id === id ? { ...chat, ...patch } : chat)))
  }, [])

  const refreshQuota = useCallback(async () => {
    const id = agentIdRef.current
    if (!id) return
    try {
      const [quotaData, spendData] = await Promise.all([
        fetch(`/api/usage?agent=${encodeURIComponent(id)}`)
          .then((res) => res.json())
          .catch(() => null),
        fetch(`/api/spend?agent=${encodeURIComponent(id)}`)
          .then((res) => res.json())
          .catch(() => null),
      ])
      setQuota(quotaData)
      setSpend(spendData)
    } catch {
      setQuota(null)
      setSpend(null)
    }
  }, [])

  const syncCurrent = useCallback(async () => {
    const id = chatIdRef.current
    if (!id) return
    try {
      const [history, info] = await Promise.all([
        api.chats.messages(id),
        api.chats.get(id).catch(() => null),
      ])
      const server = normalizeMessages(history.data || [])
      setMessages((prev) => {
        const local = prev.filter((message) => {
          if (!message.id.startsWith("local-")) return false
          if (message.failed) return true
          // A queued bubble disappears as soon as the same text lands in the session.
          return !server.some(
            (item) =>
              item.role === "user" &&
              item.text.trim() === message.text.trim() &&
              Math.abs((item.time || 0) - (message.time || 0)) < 120_000,
          )
        })
        return local.length ? [...server, ...local] : server
      })
      const session = (info as { data?: { time?: { busy?: number; idle?: number } } } | null)?.data
      const busy = session?.time?.busy
      const idle = session?.time?.idle
      if (busy && (!idle || busy > idle)) {
        setRunningSafe(true)
      } else {
        setRunningSafe(false)
        if (liveRef.current) {
          liveRef.current = null
          setLive(null)
        }

        // Sessão ociosa: guarda o último par pergunta/resposta na memória de
        // longo prazo. O ref evita repetir a chamada a cada sync.
        let lastUser = -1
        let lastAssistant = -1
        for (let index = 0; index < server.length; index += 1) {
          if (server[index].role === "user") lastUser = index
          else if (server[index].role === "assistant") lastAssistant = index
        }
        const agentID = agentIdRef.current
        if (agentID && lastUser >= 0 && lastAssistant > lastUser) {
          const key = `${id}:${server[lastAssistant].id}`
          if (memorySyncRef.current !== key) {
            memorySyncRef.current = key
            void api.memory
              .ingest(agentID, {
                sessionID: id,
                userText: server[lastUser].text,
                assistantText: server[lastAssistant].text,
              })
              .catch(() => {
                if (memorySyncRef.current === key) memorySyncRef.current = ""
              })
          }
        }
      }
    } catch {
      // keep the last known state when the server is unreachable
    }
  }, [setRunningSafe])

  const boot = useCallback(async () => {
    setBootError(null)
    try {
      const me = await api.me()
      setAuthed(me.authed)
      setLocal(me.local)
      if (!me.authed) {
        setReady(true)
        return
      }
      const data: Bootstrap = await api.bootstrap()
      setAgents(data.agents)
      setModels(data.models)
      setGlobal(data.global)

      const plain = data.agents.find((agent) => agent.kind === "chat" && agent.hidden) || null
      setPlainAgent(plain)
      plainAgentRef.current = plain

      const preferred =
        data.agents.find((agent) => agent.id === readLocal("casual.agent", "")) ||
        data.agents.find((agent) => !agent.hidden) ||
        data.agents[0] ||
        null
      setAgentId(preferred?.id ?? null)
      agentIdRef.current = preferred?.id ?? null

      if (preferred) {
        const list = await loadChats(preferred.id)
        void refreshQuota()
        // Archived chats stay listed, but must not become the default recent chat.
        const latest = list.find((chat) => !chat.archived)
        if (latest) {
          setChatId(latest.id)
          chatIdRef.current = latest.id
          setLoadingChat(true)
          try {
            const history = await api.chats.messages(latest.id)
            setMessages(normalizeMessages(history.data || []))
          } finally {
            setLoadingChat(false)
          }
        }
      }
      if (plain && preferred?.id !== plain.id) {
        try {
          await loadPlainChats()
        } catch {
          setPlainChats([])
        }
      }
      setReady(true)
    } catch (error) {
      setBootError(error instanceof Error ? error.message : String(error))
      setReady(true)
    }
  }, [loadChats, loadPlainChats, refreshQuota])

  useEffect(() => {
    if (booted.current) return
    booted.current = true
    void boot()
  }, [boot])

  useEffect(() => {
    if (!authed) return
    const close = openEventStream(handleEvent, (state) => {
      setStatus(state)
      if (state === "connected") void syncCurrent()
    })
    return close
  }, [authed]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!authed) return
    const timer = window.setInterval(() => void refreshQuota(), 10_000)
    return () => window.clearInterval(timer)
  }, [authed, refreshQuota])

  useEffect(() => {
    if (!authed) return
    const resume = () => {
      if (document.visibilityState !== "visible") return
      void syncCurrent()
      void refreshQuota()
    }
    document.addEventListener("visibilitychange", resume)
    window.addEventListener("focus", resume)
    return () => {
      document.removeEventListener("visibilitychange", resume)
      window.removeEventListener("focus", resume)
    }
  }, [authed, refreshQuota, syncCurrent])

  useEffect(() => {
    if (!authed || !running) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void syncCurrent()
    }, 8_000)
    return () => window.clearInterval(timer)
  }, [authed, running, syncCurrent])

  const syncTool = useCallback(async (assistantMessageID: string, toolID: string) => {
    const session = chatIdRef.current
    if (!session) return
    try {
      const data = await api.chats.message(session, assistantMessageID)
      const message = (data as { data?: { content?: Record<string, unknown>[] } }).data || (data as unknown as { content?: Record<string, unknown>[] })
      const part = (message.content || []).find((item) => item.type === "tool" && item.id === toolID)
      const current = liveRef.current
      if (!part || !current) return
      const state = (part.state || {}) as Record<string, unknown>
      const tool = current.tools[toolID] || { id: toolID, name: "ferramenta", status: "running" }
      tool.name = String(part.name || tool.name)
      tool.status = String(state.status || tool.status)
      if (state.input !== undefined) tool.input = state.input
      if (state.content !== undefined) tool.content = state.content
      if (state.error !== undefined) tool.error = state.error
      if (state.metadata !== undefined) tool.metadata = state.metadata as Record<string, unknown>
      if (tool.status === "completed" || tool.status === "error") tool.completedAt = tool.completedAt || Date.now()
      current.tools[toolID] = tool
      flushLive()
    } catch {
      // the event already carries enough for a basic card
    }
  }, [flushLive])

  function handleEvent(event: EventEnvelope) {
    const data = event.data as Record<string, unknown>
    const sessionID = data.sessionID as string | undefined
    const isCurrent = !!sessionID && sessionID === chatIdRef.current

    switch (event.type) {
      case "session.text.started": {
        if (!isCurrent) return
        const current = liveRef.current
        if (!current) {
          liveRef.current = { id: String(data.assistantMessageID), text: "", reasoning: "", tools: {}, startedAt: Date.now() }
        }
        flushLive()
        break
      }
      case "session.text.delta": {
        if (!isCurrent) return
        const current = liveRef.current || {
          id: String(data.assistantMessageID),
          text: "",
          reasoning: "",
          tools: {},
          startedAt: Date.now(),
        }
        liveRef.current = current
        current.text += String(data.delta || "")
        flushLive()
        break
      }
      case "session.text.ended": {
        if (!isCurrent) return
        const current = liveRef.current
        if (current && typeof data.text === "string") current.text = String(data.text)
        flushLive()
        break
      }
      case "session.reasoning.started": {
        if (!isCurrent) return
        const current = liveRef.current || {
          id: String(data.assistantMessageID),
          text: "",
          reasoning: "",
          tools: {},
          startedAt: Date.now(),
        }
        liveRef.current = current
        break
      }
      case "session.reasoning.delta": {
        if (!isCurrent) return
        const current = liveRef.current
        if (current) current.reasoning += String(data.delta || "")
        flushLive()
        break
      }
      case "session.reasoning.ended": {
        if (!isCurrent) return
        const current = liveRef.current
        if (current && typeof data.text === "string") current.reasoning = String(data.text)
        flushLive()
        break
      }
      case "session.tool.called": {
        if (!isCurrent) return
        const current = liveRef.current || {
          id: String(data.assistantMessageID),
          text: "",
          reasoning: "",
          tools: {},
          startedAt: Date.now(),
        }
        liveRef.current = current
        const id = String(data.id)
        current.tools[id] = {
          id,
          name: "ferramenta",
          status: "running",
          input: data.input,
          startedAt: event.created || Date.now(),
        }
        flushLive()
        void syncTool(String(data.assistantMessageID), id)
        break
      }
      case "session.tool.success":
      case "session.tool.failed": {
        if (!isCurrent) return
        const current = liveRef.current
        if (!current) return
        const id = String(data.id)
        const tool = current.tools[id] || { id, name: "ferramenta", status: "running" }
        tool.status = event.type === "session.tool.success" ? "completed" : "error"
        if (data.content !== undefined) tool.content = data.content
        if (data.error !== undefined) tool.error = data.error
        tool.completedAt = event.created || Date.now()
        current.tools[id] = tool
        flushLive()
        void syncTool(String(data.assistantMessageID), id)
        break
      }
      case "permission.asked": {
        const permission = data as unknown as Permission
        setPermissions((prev) => [...prev.filter((item) => item.id !== permission.id), permission])
        if (!isCurrent) toast("Uma conversa está pedindo permissão")
        break
      }
      case "permission.replied": {
        setPermissions((prev) => prev.filter((item) => item.id !== data.requestID))
        break
      }
      case "session.execution.started": {
        if (isCurrent) setRunningSafe(true)
        break
      }
      case "session.status": {
        if (!isCurrent) return
        const next = String(data.status || "idle")
        if (next === "idle") {
          finalizeLive()
          chime()
          void syncCurrent()
          void refreshQuota()
          void loadChats(agentIdRef.current || "")
        } else {
          setRunningSafe(true)
        }
        break
      }
      case "session.execution.succeeded":
      case "session.execution.failed":
      case "session.execution.interrupted":
      case "session.idle": {
        if (!isCurrent) return
        if (event.type === "session.execution.failed") {
          const error = data.error as { message?: string } | undefined
          toast(error?.message || "A execução falhou", "error")
        }
        if (!liveRef.current && event.type === "session.idle") {
          setRunningSafe(false)
          void syncCurrent()
          void refreshQuota()
          break
        }
        finalizeLive()
        if (event.type === "session.execution.succeeded") chime()
        void syncCurrent()
        void loadChats(agentIdRef.current || "")
        void refreshQuota()
        break
      }
      case "session.renamed": {
        const id = String(data.sessionID)
        patchChat(id, { title: String(data.title), updated: Date.now() })
        break
      }
      case "session.created": {
        if (agentIdRef.current) void loadChats(agentIdRef.current)
        if (plainAgentRef.current && plainAgentRef.current.id !== agentIdRef.current) void loadPlainChats()
        break
      }
      case "session.usage.updated": {
        const id = String(data.sessionID)
        const cost = Number(data.cost)
        if (cost) patchChat(id, { cost })
        break
      }
      case "session.model.selected": {
        const id = String(data.sessionID)
        const raw = data.model as { id?: string; modelID?: string; providerID: string; variant?: string } | undefined
        if (raw) {
          const model: ModelRef = {
            providerID: raw.providerID,
            modelID: raw.modelID || raw.id || "",
            ...(raw.variant ? { variant: raw.variant } : {}),
          }
          patchChat(id, { model })
        }
        break
      }
    }
  }

  const login = useCallback(
    async (password: string) => {
      await api.login(password)
      setAuthed(true)
      await boot()
    },
    [boot],
  )

  const logout = useCallback(async () => {
    await api.logout()
    setAuthed(false)
    setAgents([])
    setPlainAgent(null)
    plainAgentRef.current = null
    setChats([])
    setPlainChats([])
    setMessages([])
    setReady(true)
  }, [])

  const openChatInternal = useCallback(
    async (id: string) => {
      setChatId(id)
      chatIdRef.current = id
      setMessages([])
      setPermissions([])
      setRunningSafe(false)
      liveRef.current = null
      setLive(null)
      setLoadingChat(true)
      try {
        const [history, info] = await Promise.all([api.chats.messages(id), api.chats.get(id).catch(() => null)])
        setMessages(normalizeMessages(history.data || []))
        const session = (info as { data?: Record<string, unknown> } | null)?.data as
          | { time?: { busy?: number; idle?: number } }
          | undefined
        const busy = session?.time?.busy
        const idle = session?.time?.idle
        if (busy && (!idle || busy > idle)) setRunningSafe(true)
      } catch (error) {
        toast(error instanceof Error ? error.message : String(error), "error")
      } finally {
        setLoadingChat(false)
      }
    },
    [setRunningSafe, toast],
  )

  const selectAgent = useCallback(
    async (id: string, options?: { openLatest?: boolean; fresh?: boolean }) => {
      setAgentId(id)
      agentIdRef.current = id
      localStorage.setItem("casual.agent", id)
      setPermissions([])
      const list = await loadChats(id)
      void refreshQuota()
      if (options?.fresh) {
        setChatId(null)
        chatIdRef.current = null
        setMessages([])
        setRunningSafe(false)
        liveRef.current = null
        setLive(null)
        setLoadingChat(false)
        return
      }
      if (options?.openLatest) {
        const latest = list.find((chat) => !chat.archived)
        if (latest) {
          await openChatInternal(latest.id)
          return
        }
      }
      if (chatIdRef.current && !list.some((chat) => chat.id === chatIdRef.current)) {
        setChatId(null)
        chatIdRef.current = null
        setMessages([])
      }
    },
    [loadChats, openChatInternal, refreshQuota, setRunningSafe],
  )

  const openChat = useCallback(
    async (id: string) => {
      if (id === chatIdRef.current) return
      await openChatInternal(id)
    },
    [openChatInternal],
  )

  const newChat = useCallback(async () => {
    if (chatIdRef.current && messages.length === 0) return
    const agent = agents.find((item) => item.id === agentIdRef.current) || agents[0]
    if (!agent) return
    try {
      const data = await api.chats.create(agent.id)
      setChats((prev) => [data.chat, ...prev.filter((chat) => chat.id !== data.chat.id)])
      if (plainAgentRef.current?.id === agent.id) {
        setPlainChats((prev) => [data.chat, ...prev.filter((chat) => chat.id !== data.chat.id)])
      }
      setChatId(data.chat.id)
      chatIdRef.current = data.chat.id
      setMessages([])
      setPermissions([])
      setRunningSafe(false)
      liveRef.current = null
      setLive(null)
      setLoadingChat(false)
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error), "error")
    }
  }, [agents, messages.length, setRunningSafe, toast])

  const newPlainChat = useCallback(async () => {
    const agent = plainAgentRef.current
    if (!agent) return
    if (agentIdRef.current === agent.id && chatIdRef.current && messages.length === 0) return
    try {
      if (agentIdRef.current !== agent.id) await selectAgent(agent.id, { fresh: true })
      const data = await api.chats.create(agent.id)
      setChats((prev) => [data.chat, ...prev.filter((chat) => chat.id !== data.chat.id)])
      setPlainChats((prev) => [data.chat, ...prev.filter((chat) => chat.id !== data.chat.id)])
      setChatId(data.chat.id)
      chatIdRef.current = data.chat.id
      setMessages([])
      setPermissions([])
      setRunningSafe(false)
      liveRef.current = null
      setLive(null)
      setLoadingChat(false)
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error), "error")
    }
  }, [messages.length, selectAgent, setRunningSafe, toast])

  const openPlainChat = useCallback(
    async (id: string) => {
      const agent = plainAgentRef.current
      if (!agent) return
      try {
        if (agentIdRef.current !== agent.id) await selectAgent(agent.id, { fresh: true })
        if (id === chatIdRef.current) return
        await openChatInternal(id)
      } catch (error) {
        toast(error instanceof Error ? error.message : String(error), "error")
      }
    },
    [openChatInternal, selectAgent, toast],
  )

  const send = useCallback(
    async (text: string, files?: AttachmentInput[]) => {
      const trimmed = text.trim()
      if (!trimmed && (!files || files.length === 0)) return
      let id = chatIdRef.current
      if (!id) {
        const agent = agents.find((item) => item.id === agentIdRef.current) || agents[0]
        if (!agent) return
        const data = await api.chats.create(agent.id)
        setChats((prev) => [data.chat, ...prev.filter((chat) => chat.id !== data.chat.id)])
        if (plainAgentRef.current?.id === agent.id) {
          setPlainChats((prev) => [data.chat, ...prev.filter((chat) => chat.id !== data.chat.id)])
        }
        id = data.chat.id
        setChatId(id)
        chatIdRef.current = id
        setMessages([])
        setLoadingChat(false)
      }
      const queued = runningRef.current
      const localID = `local-${Date.now()}`
      setMessages((prev) => [
        ...prev,
        {
          id: localID,
          role: "user",
          text: trimmed,
          tools: [],
          time: Date.now(),
          queued,
        },
      ])
      if (!queued) {
        setRunningSafe(true)
        liveRef.current = null
        setLive(null)
      }
      try {
        await api.chats.prompt(
          id,
          trimmed,
          files?.map((file) => ({ uri: file.uri, name: file.name, mention: file.mention })),
          queued ? "queue" : "steer",
        )
        if (queued) toast("Mensagem na fila")
      } catch (error) {
        toast(error instanceof Error ? error.message : String(error), "error")
        setMessages((prev) =>
          prev.map((message) => (message.id === localID ? { ...message, failed: true } : message)),
        )
        if (!queued) setRunningSafe(false)
      }
    },
    [agents, setRunningSafe, toast],
  )

  const stop = useCallback(async () => {
    if (!chatIdRef.current) return
    try {
      await api.chats.interrupt(chatIdRef.current)
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error), "error")
    }
  }, [toast])

  const setModel = useCallback(
    async (model: ModelRef) => {
      const id = chatIdRef.current
      if (id) {
        await api.chats.setModel(id, model)
        patchChat(id, { model })
        toast("Modelo atualizado")
        return
      }
      const agent = agents.find((item) => item.id === agentIdRef.current)
      if (!agent) return
      if (plainAgentRef.current?.id === agent.id) {
        try {
          const data = await api.chats.create(agent.id)
          setChats((prev) => [data.chat, ...prev.filter((chat) => chat.id !== data.chat.id)])
          setPlainChats((prev) => [data.chat, ...prev.filter((chat) => chat.id !== data.chat.id)])
          setChatId(data.chat.id)
          chatIdRef.current = data.chat.id
          setMessages([])
          setPermissions([])
          setRunningSafe(false)
          liveRef.current = null
          setLive(null)
          setLoadingChat(false)
          await api.chats.setModel(data.chat.id, model)
          patchChat(data.chat.id, { model })
          toast("Modelo atualizado")
        } catch (error) {
          toast(error instanceof Error ? error.message : String(error), "error")
        }
        return
      }
      const data = await api.agents.update(agent.id, { model })
      setAgents((prev) => prev.map((item) => (item.id === agent.id ? data.agent : item)))
      toast("Modelo padrão do agente atualizado")
    },
    [agents, patchChat, setRunningSafe, toast],
  )

  const renameChat = useCallback(
    async (id: string, title: string) => {
      await api.chats.rename(id, title)
      patchChat(id, { title })
    },
    [patchChat],
  )

  const archiveChat = useCallback(async (id: string, archived: boolean) => {
    const data = archived ? await api.chats.archive(id) : await api.chats.unarchive(id)
    setChats((prev) => prev.map((chat) => (chat.id === id ? { ...chat, archived: data.archived } : chat)))
    setPlainChats((prev) => prev.map((chat) => (chat.id === id ? { ...chat, archived: data.archived } : chat)))
  }, [])

  const deleteChat = useCallback(
    async (id: string) => {
      await api.chats.remove(id)
      setChats((prev) => prev.filter((chat) => chat.id !== id))
      setPlainChats((prev) => prev.filter((chat) => chat.id !== id))
      if (chatIdRef.current === id) {
        setChatId(null)
        chatIdRef.current = null
        setMessages([])
        liveRef.current = null
        setLive(null)
        setRunningSafe(false)
      }
    },
    [setRunningSafe],
  )

  const replyPermission = useCallback(
    async (permission: Permission, decision: "once" | "always" | "reject") => {
      try {
        await api.chats.permission(permission.sessionID, permission.id, decision)
        setPermissions((prev) => prev.filter((item) => item.id !== permission.id))
      } catch (error) {
        toast(error instanceof Error ? error.message : String(error), "error")
      }
    },
    [toast],
  )

  const createAgent = useCallback(async (input: AgentInput) => {
    const data = await api.agents.create(input)
    setAgents((prev) => [...prev, data.agent])
    return data.agent
  }, [])

  const updateAgent = useCallback(async (id: string, input: AgentInput) => {
    const data = await api.agents.update(id, input)
    setAgents((prev) => prev.map((agent) => (agent.id === id ? data.agent : agent)))
    return data.agent
  }, [])

  const deleteAgent = useCallback(
    async (id: string) => {
      await api.agents.remove(id)
      setAgents((prev) => prev.filter((agent) => agent.id !== id))
      if (agentIdRef.current === id) {
        const next =
          agents.find((agent) => agent.id !== id && !agent.hidden) ||
          agents.find((agent) => agent.id !== id) ||
          null
        if (next) await selectAgent(next.id, { openLatest: true })
      }
    },
    [agents, selectAgent],
  )

  const saveGlobal = useCallback(async (value: string) => {
    const data = await api.saveGlobal(value)
    setGlobal(data.global)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.size = size
    localStorage.setItem("casual.theme", theme)
    localStorage.setItem("casual.size", size)
  }, [theme, size])

  useEffect(() => {
    localStorage.setItem("casual.sound", sound ? "1" : "0")
  }, [sound])

  const setTheme = useCallback((value: Theme) => setThemeState(value), [])
  const setSize = useCallback((value: Size) => setSizeState(value), [])
  const setSound = useCallback((value: boolean) => setSoundState(value), [])

  const activeAgent = useMemo(() => agents.find((agent) => agent.id === agentId) || null, [agents, agentId])
  const activeChat = useMemo(() => chats.find((chat) => chat.id === chatId) || null, [chats, chatId])

  const value: Store = {
    ready,
    bootError,
    authed,
    local,
    status,
    agents,
    plainAgent,
    models,
    global,
    agentId,
    chats,
    plainChats,
    chatId,
    messages,
    running,
    loadingChat,
    live,
    permissions,
    quota,
    spend,
    toasts,
    theme,
    size,
    sound,
    activeAgent,
    activeChat,
    boot,
    login,
    logout,
    selectAgent,
    newChat,
    newPlainChat,
    openChat,
    openPlainChat,
    send,
    stop,
    setModel,
    renameChat,
    archiveChat,
    deleteChat,
    replyPermission,
    createAgent,
    updateAgent,
    deleteAgent,
    saveGlobal,
    refreshQuota,
    setTheme,
    setSize,
    setSound,
    toast,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useCasual() {
  const value = useContext(StoreContext)
  if (!value) throw new Error("useCasual fora do provider")
  return value
}
