import { useMemo } from "react"
import {
  Activity,
  AgentGlyph,
  ArrowUpRight,
  Coins,
  FileText,
  FolderOpen,
  Github,
  MessageSquare,
  ShieldCheck,
  X,
  Zap,
} from "./Glyphs"
import { useCasual } from "../store"
import { formatMoney, formatTokens, relativeTime, truncate } from "../lib"
import type { Message, ModelRef, ToolCall } from "../types"

function costOfMessage(message: Message, models: ReturnType<typeof useCasual>["models"], fallback: ModelRef | null) {
  if (typeof message.cost === "number" && message.cost > 0) return message.cost
  const ref = message.model || fallback
  if (!ref) return 0
  const info = models.find((model) => model.providerID === ref.providerID && model.modelID === ref.modelID)
  if (!info?.cost || !message.tokens) return 0
  const price = info.cost
  const input = (message.tokens.input || 0) * (price.input || 0)
  const output = ((message.tokens.output || 0) + (message.tokens.reasoning || 0)) * (price.output || 0)
  const cacheRead = (message.tokens.cache?.read || 0) * (price.cache?.read ?? price.input ?? 0)
  const cacheWrite = (message.tokens.cache?.write || 0) * (price.cache?.write ?? price.input ?? 0)
  return (input + output + cacheRead + cacheWrite) / 1_000_000
}

function baseName(path: string) {
  const parts = path.split(/[\\/]/).filter(Boolean)
  return parts[parts.length - 1] || path
}

function filePaths(tools: ToolCall[]) {
  const found = new Set<string>()
  for (const tool of tools) {
    const input = tool.input as Record<string, unknown> | undefined
    if (!input) continue
    const name = tool.name.toLowerCase()
    const mutates = /(write|edit|patch|create|delete|move|copy|rename|upload)/.test(name)
    const path = typeof input.filePath === "string" && input.filePath ? input.filePath : mutates && typeof input.path === "string" ? input.path : ""
    if (path.trim()) found.add(path)
  }
  return [...found]
}

export function SessionRail({
  open,
  onClose,
  onOpenCosts,
  onOpenGithub,
}: {
  open: boolean
  onClose: () => void
  onOpenCosts: () => void
  onOpenGithub: () => void
}) {
  const {
    activeAgent,
    activeChat,
    messages,
    models,
    live,
    running,
    status,
    permissions,
    spend,
    quota,
  } = useCasual()

  const modelRef = activeChat?.model || activeAgent?.model || null
  const model = models.find(
    (item) => item.providerID === modelRef?.providerID && item.modelID === modelRef?.modelID,
  )
  const price = model?.cost || null

  const totals = useMemo(() => {
    const result = { input: 0, output: 0, cost: 0 }
    for (const message of messages) {
      if (message.role !== "assistant") continue
      result.input += message.tokens?.input || 0
      result.output += (message.tokens?.output || 0) + (message.tokens?.reasoning || 0)
      result.cost += costOfMessage(message, models, modelRef)
    }
    return result
  }, [messages, models, modelRef])

  const toolCalls = useMemo(
    () => [...messages.flatMap((message) => message.tools || []), ...Object.values(live?.tools || {})],
    [messages, live],
  )
  const files = useMemo(() => filePaths(toolCalls), [toolCalls])
  const lastTool = toolCalls[toolCalls.length - 1]

  const lastTokens = [...messages].reverse().find((message) => message.tokens && message.role === "assistant")?.tokens
  const contextUsed = lastTokens ? (lastTokens.input || 0) + (lastTokens.output || 0) : 0
  const contextLimit = model?.limit?.context || model?.context || 0
  const contextPercent = contextLimit ? Math.min(100, (contextUsed / contextLimit) * 100) : 0

  const detail = spend?.output
  const go = quota?.data?.go
  const hasGo = Boolean(detail?.ok || go)
  const meters = [
    { label: "5 horas", percent: detail?.rolling?.percent ?? go?.rolling?.percent ?? 0 },
    { label: "semana", percent: detail?.weekly?.percent ?? go?.weekly?.percent ?? 0 },
    { label: "mês", percent: detail?.monthly?.percent ?? go?.monthly?.percent ?? 0 },
  ]
  const today = detail?.dollars?.today ?? 0
  const pending = permissions.filter((permission) => permission.sessionID === activeChat?.id).length

  if (!open || !activeAgent) return null

  return (
    <aside className="rail" aria-label="Detalhes da sessão">
      <div className="rail__head">
        <span className="rail__eyebrow">Nesta conversa</span>
        <span className="rail__state" data-running={running || undefined} data-status={status}>
          <i aria-hidden="true" />
          {running ? "ao vivo" : status === "connected" ? "no ar" : status === "connecting" ? "conectando" : "offline"}
        </span>
        <button type="button" className="icon-btn icon-btn--sm" onClick={onClose} aria-label="Fechar painel da sessão">
          <X />
        </button>
      </div>

      <div className="rail__scroll">
        <section className="rail__agent">
          <span className="rail__avatar" style={{ ["--agent-color" as string]: activeAgent.color }} aria-hidden="true">
            <AgentGlyph id={activeAgent.id} emoji={activeAgent.emoji} />
          </span>
          <div className="rail__agent-meta">
            <strong>{activeAgent.name}</strong>
            <span>@{activeAgent.id} · {activeAgent.autoApprove ? "sem perguntar" : "pergunta antes"}</span>
          </div>
        </section>
        {activeAgent.persona ? <p className="rail__persona">{truncate(activeAgent.persona, 150)}</p> : null}
        <button type="button" className="rail__dir" title={activeAgent.directory}>
          <FolderOpen />
          <span>{activeAgent.directory}</span>
        </button>

        <section className="rail__section">
          <div className="rail__section-head">
            <span>Modelo</span>
            <span className="rail__mono">{model?.providerID || modelRef?.providerID || "—"}</span>
          </div>
          <div className="rail__model">
            {model?.name || modelRef?.modelID || "Nenhum modelo"}
            {modelRef?.variant ? <em>{modelRef.variant}</em> : null}
          </div>
          <div className="rail__prices">
            <span><b>${(price?.input ?? 0).toFixed(2)}</b> entrada</span>
            <span><b>${(price?.output ?? 0).toFixed(2)}</b> saída</span>
            <span className="rail__prices-note">por 1M</span>
          </div>
          {contextLimit > 0 ? (
            <div className="rail__bar">
              <div className="rail__bar-head">
                <span>Contexto</span>
                <span>{formatTokens(contextUsed)} / {formatTokens(contextLimit)}</span>
              </div>
              <div className="rail__track">
                <i style={{ width: `${contextPercent}%` }} data-tone={contextPercent > 85 ? "warn" : undefined} />
              </div>
            </div>
          ) : null}
        </section>

        <section className="rail__section">
          <div className="rail__section-head"><span>Números</span><MessageSquare /></div>
          <div className="rail__stats">
            <div><span>Mensagens</span><strong>{messages.length}</strong></div>
            <div><span>Tokens</span><strong>{formatTokens(totals.input + totals.output)}</strong></div>
            <div><span>Ferramentas</span><strong>{toolCalls.length}</strong></div>
            <div><span>Custo</span><strong>{formatMoney(totals.cost)}</strong></div>
          </div>
          <p className="rail__note">
            {formatTokens(totals.input)} entrada · {formatTokens(totals.output)} saída · preço de tabela
          </p>
        </section>

        <section className="rail__section">
          <div className="rail__section-head">
            <span><Zap style={{ width: 12, height: 12 }} /> Go</span>
            <span className="rail__mono">{hasGo ? `${formatMoney(today)} hoje` : "indisponível"}</span>
          </div>
          {hasGo ? meters.map((meter) => {
            const percent = Math.min(100, Math.max(0, meter.percent))
            return (
              <div className="rail__meter" key={meter.label}>
                <span>{meter.label}</span>
                <div className="rail__track">
                  <i
                    style={{ width: `${percent}%` }}
                    data-tone={percent >= 100 ? "danger" : percent >= 80 ? "warn" : undefined}
                  />
                </div>
                <em>{Math.round(percent)}%</em>
              </div>
            )
          }) : (
            <p className="rail__empty">A quota do Go não respondeu.</p>
          )}
        </section>

        <section className="rail__section">
          <div className="rail__section-head">
            <span><Activity style={{ width: 12, height: 12 }} /> Atividade</span>
            {lastTool ? <span className="rail__mono">{relativeTime(lastTool.completedAt || lastTool.startedAt)}</span> : null}
          </div>
          {pending > 0 ? (
            <div className="rail__alert">
              <ShieldCheck />
              {pending === 1 ? "1 pedido esperando você" : `${pending} pedidos esperando você`}
            </div>
          ) : null}
          {files.length > 0 ? (
            <div className="rail__files">
              {files.slice(-4).reverse().map((file) => (
                <span key={file} title={file}>
                  <FileText />
                  {baseName(file)}
                </span>
              ))}
            </div>
          ) : (
            <p className="rail__empty">Nenhum arquivo mexido ainda.</p>
          )}
          {lastTool ? (
            <p className="rail__note">
              Último passo: <b>{lastTool.name}</b>
              {lastTool.status === "error" ? " · falhou" : lastTool.status === "completed" ? " · concluído" : " · em andamento"}
            </p>
          ) : null}
        </section>

        <div className="rail__links">
          <button type="button" onClick={onOpenCosts}>
            <Coins /> Ver custos <ArrowUpRight />
          </button>
          <button type="button" onClick={onOpenGithub}>
            <Github /> GitHub <ArrowUpRight />
          </button>
        </div>
      </div>
    </aside>
  )
}
