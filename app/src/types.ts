export type ModelRef = {
  providerID: string
  modelID: string
  variant?: string
}

export type Agent = {
  id: string
  name: string
  emoji: string
  color: string
  persona: string
  model: ModelRef
  autoApprove: boolean
  kind: "agent" | "chat"
  hidden: boolean
  directory: string
}

export type ModelInfo = {
  id: string
  modelID: string
  providerID: string
  name: string
  variants: string[]
  context?: number
  cost?: {
    input: number
    output: number
    cache?: { read?: number; write?: number }
  } | null
  limit?: { context: number; output: number } | null
}

export type Chat = {
  id: string
  title: string
  created: number
  updated: number
  cost: number
  agent: string
  model: ModelRef
  archived?: boolean
}

export type TokenUsage = {
  input: number
  output: number
  reasoning: number
  cache: { read: number; write: number }
}

export type ToolCall = {
  id: string
  name: string
  status: "streaming" | "running" | "completed" | "error" | string
  input?: unknown
  content?: unknown
  error?: unknown
  metadata?: Record<string, unknown>
  startedAt?: number
  completedAt?: number
}

export type Message = {
  id: string
  role: "user" | "assistant"
  text: string
  reasoning?: string
  tools: ToolCall[]
  time?: number
  completed?: number
  firstToken?: number
  mode?: string
  cost?: number
  tokens?: TokenUsage
  model?: ModelRef
  queued?: boolean
  failed?: boolean
}

export type Permission = {
  id: string
  sessionID: string
  action: string
  resources: string[]
  save?: string[]
  metadata?: Record<string, unknown>
  source?: { type: string; messageID?: string; id?: string }
  message?: string
}

export type Attachment = {
  id: string
  name: string
  mime: string
  dataUrl: string
  size: number
}

export type Bootstrap = {
  agents: Agent[]
  global: string
  models: ModelInfo[]
  opencode: string
}

export type MemoryEntry = {
  id: string
  ts: number
  sessionID: string
  role: "user" | "assistant"
  text: string
  tags: string[]
  score?: number
}

export type MemoryStats = {
  entries: number
  bytes: number
  archives: number
  limits: {
    maxEntries: number
    maxBytes: number
    maxArchives: number
  }
}

export type MemoryPage = {
  agent: string
  summary: string
  stats: MemoryStats
  entries: MemoryEntry[]
}

export type EventEnvelope<T = Record<string, unknown>> = {
  id: string
  created: number
  type: string
  data: T & { sessionID?: string }
}

export type LiveMessage = {
  id: string
  text: string
  reasoning: string
  tools: Map<string, ToolCall>
  startedAt: number
}

export type LiveState = {
  id: string
  text: string
  reasoning: string
  tools: Record<string, ToolCall>
  startedAt: number
}

export type Theme = "paper" | "ink" | "amethyst"
