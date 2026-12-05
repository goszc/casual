import type { Chat, ModelInfo, TokenUsage } from "./types"

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ")
}

export function formatMoney(value: number | undefined) {
  if (!value) return "$0.00"
  if (value < 0.01) return "$" + value.toFixed(4)
  return "$" + value.toFixed(2)
}

export function formatTokens(value: number | undefined) {
  if (!value) return "0"
  if (value < 1000) return String(value)
  if (value < 1_000_000) return (value / 1000).toFixed(value < 10_000 ? 1 : 0) + "k"
  return (value / 1_000_000).toFixed(2) + "M"
}

export function tokenCost(tokens: TokenUsage | undefined, cost: ModelInfo["cost"] | null | undefined) {
  if (!tokens || !cost) return 0
  const input = (tokens.input || 0) * (cost.input || 0)
  const output = ((tokens.output || 0) + (tokens.reasoning || 0)) * (cost.output || 0)
  const cacheRead = (tokens.cache?.read || 0) * (cost.cache?.read ?? cost.input ?? 0)
  const cacheWrite = (tokens.cache?.write || 0) * (cost.cache?.write ?? cost.input ?? 0)
  return (input + output + cacheRead + cacheWrite) / 1_000_000
}

export function formatSpeed(value: number | undefined) {
  if (!value || !Number.isFinite(value) || value <= 0) return ""
  return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value)} tok/s`
}

export function capitalize(value: string | undefined) {
  if (!value) return ""
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function formatDuration(start?: number, end?: number) {
  if (!start || !end || end <= start) return ""
  const ms = end - start
  if (ms < 1000) return `${ms}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}s`
  const minutes = Math.floor(ms / 60_000)
  const seconds = Math.round((ms % 60_000) / 1000)
  return `${minutes}m${seconds ? ` ${seconds}s` : ""}`
}

export function relativeTime(timestamp: number | undefined) {
  if (!timestamp) return ""
  const diff = Date.now() - timestamp
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return "agora"
  if (minutes < 60) return `${minutes}m`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d`
  return new Date(timestamp).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
}

export function clock(timestamp: number | undefined) {
  if (!timestamp) return ""
  return new Date(timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}

export function dayBucket(timestamp: number) {
  const date = new Date(timestamp)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfYesterday = startOfToday - 86400000
  if (timestamp >= startOfToday) return "Hoje"
  if (timestamp >= startOfYesterday) return "Ontem"
  if (Date.now() - timestamp < 7 * 86400000) return "Últimos 7 dias"
  if (date.getFullYear() === now.getFullYear()) return date.toLocaleDateString("pt-BR", { month: "long" })
  return String(date.getFullYear())
}

export function groupChats(chats: Chat[]) {
  const groups = new Map<string, Chat[]>()
  for (const chat of chats) {
    const bucket = dayBucket(chat.updated || chat.created)
    const list = groups.get(bucket) || []
    list.push(chat)
    groups.set(bucket, list)
  }
  return Array.from(groups.entries())
}

export function truncate(value: string, max = 80) {
  const text = String(value || "").replace(/\s+/g, " ").trim()
  return text.length > max ? text.slice(0, max - 1) + "…" : text
}

export function fuzzy(query: string, value: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return value.toLowerCase().includes(q)
}

export function agentTagline(id: string, name: string) {
  switch (id) {
    case "luna":
    case "nana":
      return "Papo reto e ferramenta na mão."
    case "grok":
      return "Opinião sem filtro. Execução sem frescura."
    case "estudio":
      return "Do roteiro ao render, sem sair da conversa."
    default:
      return `${name} responde direto e resolve o que dá.`
  }
}

export function pick<T>(list: T[], index: number): T {
  return list[(index + list.length) % list.length]
}
