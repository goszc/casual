import { Fragment, useEffect, useRef, useState } from "react"
import {
  AgentGlyph,
  ArrowDown,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Command,
  Compass,
  Globe2,
  GraduationCap,
  ListTree,
  MessageSquare,
  PenLine,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
  XCircle,
} from "./Glyphs"
import { useCasual } from "../store"
import { toolInputText, toolOutput } from "../api"
import {
  agentTagline,
  capitalize,
  clock,
  dayBucket,
  formatDuration,
  formatMoney,
  formatSpeed,
  formatTokens,
  relativeTime,
  truncate,
} from "../lib"
import type { Agent, Chat, LiveState, Message, Permission, ToolCall } from "../types"
import { CopyButton, Markdown } from "./Markdown"

function statusIcon(status: string) {
  if (status === "completed") return <CheckCircle2 />
  if (status === "error") return <XCircle />
  return <span className="spinner" />
}

function stepSummary(tool: ToolCall) {
  const input = tool.input as Record<string, unknown> | undefined
  if (input) {
    if (typeof input.command === "string") return input.command
    if (typeof input.filePath === "string") return input.filePath
    if (typeof input.path === "string") return input.path
    if (typeof input.pattern === "string") return input.pattern
    if (typeof input.query === "string") return input.query
  }
  const output = toolOutput(tool)
  if (output) return output.split("\n")[0]
  return ""
}

function Step({ tool }: { tool: ToolCall }) {
  const [open, setOpen] = useState(false)
  const input = toolInputText(tool)
  const output = toolOutput(tool)
  const duration = formatDuration(tool.startedAt, tool.completedAt)
  return (
    <li className="step" data-status={tool.status === "error" ? "error" : tool.status === "completed" ? "completed" : "running"}>
      <span className="step__node" aria-hidden="true" />
      <button
        type="button"
        className="step__head"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span className="step__name">{tool.name}</span>
        <span className="step__summary">{truncate(stepSummary(tool), 96)}</span>
        <span className="step__status">
          {statusIcon(tool.status)}
          {duration || (tool.status === "completed" ? "ok" : tool.status === "error" ? "erro" : "rodando")}
        </span>
      </button>
      {open ? (
        <div className="step__body">
          <div className="step__section">
            <div className="step__label">entrada</div>
            <pre>{input || "—"}</pre>
          </div>
          <div className="step__section">
            <div className="step__label">{tool.status === "error" ? "erro" : "saída"}</div>
            <pre>{output || (tool.status === "running" ? "executando…" : "—")}</pre>
          </div>
        </div>
      ) : null}
    </li>
  )
}

function Ledger({ tools, live }: { tools: ToolCall[]; live: boolean }) {
  const [expanded, setExpanded] = useState(live || tools.length <= 2)
  useEffect(() => {
    if (live) setExpanded(true)
  }, [live])
  if (tools.length === 0) return null
  const completed = tools.filter((tool) => tool.status === "completed").length
  const running = tools.some((tool) => tool.status === "running" || tool.status === "streaming")
  const failed = tools.some((tool) => tool.status === "error")
  const duration = formatDuration(
    Math.min(...tools.map((tool) => tool.startedAt || Date.now())),
    running ? undefined : Math.max(...tools.map((tool) => tool.completedAt || tool.startedAt || Date.now())),
  )

  return (
    <div className="ledger">
      <button
        type="button"
        className="ledger__summary"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <ChevronRight />
        <ListTree style={{ width: 13, height: 13 }} />
        <span>
          {live && running
            ? `trabalhando · ${completed}/${tools.length}`
            : failed
              ? `${tools.length} passos · 1 falhou`
              : `${tools.length} ${tools.length === 1 ? "passo" : "passos"}`}
          {duration ? ` · ${duration}` : ""}
        </span>
      </button>
      {expanded ? (
        <ol className="ledger__list">
          {tools.map((tool) => (
            <Step key={tool.id || tool.name} tool={tool} />
          ))}
        </ol>
      ) : null}
    </div>
  )
}

function Reasoning({ text, live, startedAt }: { text: string; live: boolean; startedAt?: number }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (!live) return
    const start = startedAt || Date.now()
    const timer = setInterval(() => setElapsed(Date.now() - start), 500)
    return () => clearInterval(timer)
  }, [live, startedAt])
  if (!text.trim()) return null
  return (
    <details className="reason">
      <summary className="reason__summary">
        <ChevronRight />
        {live ? `pensando · ${formatDuration(startedAt, Date.now()) || "0s"}` : "raciocínio"}
      </summary>
      <div className="reason__body">{text}</div>
    </details>
  )
}

function PermissionCard({ permission }: { permission: Permission }) {
  const { replyPermission, activeAgent } = useCasual()
  const [busy, setBusy] = useState<string | null>(null)
  const resources = (permission.resources || []).join("\n")
  const risky = /shell|bash|edit|write|external/i.test(permission.action)

  async function reply(decision: "once" | "always" | "reject") {
    setBusy(decision)
    try {
      await replyPermission(permission, decision)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="permission" role="group" aria-label="Pedido de permissão">
      <div className="permission__title">
        <ShieldAlert />
        A {activeAgent?.name || "agente"} precisa de permissão
      </div>
      <div className="permission__detail">
        Ação <strong>{permission.action}</strong>
        {permission.message ? ` — ${permission.message}` : ""}
      </div>
      {resources ? <pre className="permission__code">{resources}</pre> : null}
      <div className="permission__actions">
        <button className="btn btn--primary" type="button" onClick={() => reply("once")} disabled={!!busy}>
          {busy === "once" ? <span className="spinner" /> : <Check />}
          Permitir
        </button>
        <button className="btn btn--ghost" type="button" onClick={() => reply("always")} disabled={!!busy}>
          {busy === "always" ? <span className="spinner" /> : null}
          Sempre neste projeto
        </button>
        <button className="btn btn--ghost btn--danger" type="button" onClick={() => reply("reject")} disabled={!!busy}>
          {busy === "reject" ? <span className="spinner" /> : <X />}
          Negar
        </button>
        <span className="permission__scope">
          {risky ? "ação sensível" : "o pedido expira ao fechar"}
        </span>
      </div>
    </div>
  )
}

function Suggestions({
  agent,
  onPick,
  onOpenContext,
}: {
  agent: Agent
  onPick: (text: string) => void
  onOpenContext: () => void
}) {
  const { agents, selectAgent, openChat, chats, plainChats } = useCasual()
  const visibleAgents = agents.filter((item) => !item.hidden)
  const plain = agent.kind === "chat"
  const recent = (plain ? plainChats : chats).filter(
    (chat) => !chat.archived && chat.title.trim().toLowerCase() !== "nova conversa",
  )
  const now = new Date()
  const greeting = now.getHours() < 12 ? "Bom dia" : now.getHours() < 18 ? "Boa tarde" : "Boa noite"
  const dateLabel = now.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })
  const ideas = [
    {
      icon: Compass,
      title: "Pôr o dia em ordem",
      detail: "O que eu tenho pra hoje, do mais urgente pro resto.",
    },
    {
      icon: PenLine,
      title: "Desenferrujar um texto",
      detail: "Reescreve essa mensagem pra soar humana, não corporativa.",
    },
    {
      icon: GraduationCap,
      title: "Explicar sem jargão",
      detail: "Me explica isso como se eu tivesse 12 anos e pressa.",
    },
    {
      icon: Wrench,
      title: "Mexer nos arquivos",
      detail: "Abre a pasta, resolve e me mostra o que mudou.",
    },
  ]

  return (
    <div className="welcome" style={{ ["--agent-color" as string]: agent.color }}>
      <div className="welcome__eyebrow">
        <span>{greeting}</span>
        <span className="welcome__dot" aria-hidden="true" />
        <span className="welcome__date">
          <CalendarDays /> {dateLabel}
        </span>
        <button type="button" className="welcome__ctx" onClick={onOpenContext}>
          <Globe2 /> Contexto global
        </button>
      </div>

      <div className="welcome__head">
        <div className="welcome__stamp" aria-hidden="true">
          <AgentGlyph id={agent.id} emoji={agent.emoji} />
        </div>
        <div className="welcome__intro">
          {plain ? (
            <>
              <h1 className="welcome__title">
                Conversa <em>direta</em>.
              </h1>
              <p className="welcome__lead">Chat sem persona, com o contexto global.</p>
            </>
          ) : (
            <>
              <h1 className="welcome__title">
                Oi, sou <em>{agent.name}</em>.
              </h1>
              <p className="welcome__lead">{agentTagline(agent.id, agent.name)}</p>
            </>
          )}
        </div>
      </div>

      <div className="welcome__label">Por onde começar</div>
      <div className="suggestions">
        {ideas.map((idea) => {
          const Icon = idea.icon
          return (
            <button
              key={idea.title}
              type="button"
              className="suggestion"
              onClick={() => onPick(idea.detail)}
              data-kubai-trigger
            >
              <span className="suggestion__icon" aria-hidden="true">
                <Icon variant="line-duo" strokeWidth={1.9} />
              </span>
              <span className="suggestion__text">
                <strong>{idea.title}</strong>
                <span>{idea.detail}</span>
              </span>
              <ArrowUpRight className="suggestion__arrow" aria-hidden="true" />
            </button>
          )
        })}
      </div>

      {recent.length > 0 || visibleAgents.length > 1 ? (
        <div className="welcome__lower">
          {recent.length > 0 ? (
            <section className="welcome__recent" aria-label="Conversas recentes">
              <div className="welcome__label">
                Retomar <span>{recent.length}</span>
              </div>
              {recent.slice(0, 3).map((chat) => (
                <button key={chat.id} type="button" className="recent-row" onClick={() => void openChat(chat.id)}>
                  <MessageSquare />
                  <span className="recent-row__title">{truncate(chat.title, 38)}</span>
                  <time>{relativeTime(chat.updated)}</time>
                  <ArrowUpRight />
                </button>
              ))}
            </section>
          ) : null}

          {visibleAgents.length > 1 ? (
            <section className="welcome__switch" aria-label="Trocar de agente">
              <div className="welcome__label">Chamar outro agente</div>
              {visibleAgents
                .filter((item) => item.id !== agent.id)
                .slice(0, 3)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="recent-row"
                    onClick={() => void selectAgent(item.id, { openLatest: true })}
                    data-kubai-trigger
                  >
                    <span className="avatar" style={{ ["--agent-color" as string]: item.color }} aria-hidden="true">
                      <AgentGlyph id={item.id} emoji={item.emoji} />
                    </span>
                    <span className="recent-row__title">{item.name}</span>
                    <span className="recent-row__hint">chamar</span>
                  </button>
                ))}
            </section>
          ) : null}
        </div>
      ) : null}

      <p className="welcome__hint">
        <Command /> <kbd>Ctrl K</kbd> pra tudo · <kbd>Ctrl B</kbd> pra barra · Enter envia
      </p>
    </div>
  )
}

function UserTurn({ message }: { message: Message }) {
  return (
    <div className="turn turn--user">
      <div className="user-turn">
        <div className="user-turn__meta">
          <span>Você</span>
          <span>{clock(message.time)}</span>
        </div>
        <div className="user-bubble" data-queued={message.queued || undefined} data-failed={message.failed || undefined}>
          {message.text}
          {message.queued || message.failed ? (
            <div className="user-bubble__meta">
              {message.queued ? <span>na fila</span> : null}
              {message.failed ? <span style={{ color: "var(--danger)" }}>não enviada</span> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function AssistantTurn({
  agent,
  message,
  live,
}: {
  agent: Agent
  message: Message
  live: boolean
}) {
  const { models } = useCasual()
  const ref = message.model || agent.model
  const info = models.find((model) => model.providerID === ref?.providerID && model.modelID === ref?.modelID)
  const modelName = info?.name || ref?.modelID || ""
  const tokens = message.tokens
  const variant = capitalize(ref?.variant)
  const mode = capitalize(message.mode || "build")
  const end = message.completed || (live ? Date.now() : undefined)
  const duration = formatDuration(message.time, end)
  const outTokens = (tokens?.output || 0) + (tokens?.reasoning || 0)
  const streamSeconds =
    message.completed && message.firstToken ? (message.completed - message.firstToken) / 1000 : 0
  const speed = streamSeconds > 0.2 && outTokens > 0 ? outTokens / streamSeconds : 0

  return (
    <div className="turn turn--assistant">
      <div className="gutter">
        <span className="stamp" style={{ ["--agent-color" as string]: agent.color }} aria-hidden="true">
          <AgentGlyph id={agent.id} emoji={agent.emoji} />
        </span>
      </div>
      <div className="assistant">
        <div className="assistant__meta">
          <span className="assistant__name">{agent.name}</span>
          <span className="assistant__time">{clock(message.time)}</span>
          {live ? (
            <span className="assistant__live">
              <i aria-hidden="true" /> ao vivo
            </span>
          ) : null}
        </div>
        <Reasoning text={message.reasoning || ""} live={live} startedAt={message.time} />
        <Ledger tools={message.tools || []} live={live} />
        {message.text ? <Markdown live={live}>{message.text}</Markdown> : null}
        {live && !message.text && (!message.tools || message.tools.length === 0) ? (
          <div className="typing" aria-label="pensando">
            <i />
            <i />
            <i />
          </div>
        ) : null}
        <div className={live ? "assistant__foot assistant__foot--live" : "assistant__foot"}>
          {!live && message.text ? <CopyButton text={message.text} compact /> : null}
          <span className="assistant__mode">{mode}</span>
          {modelName ? (
            <span>
              {modelName}
              {variant ? ` ${variant}` : ""}
            </span>
          ) : null}
          {duration ? (
            <>
              <span className="assistant__foot-sep">·</span>
              <span>{duration}</span>
            </>
          ) : null}
          {speed ? (
            <>
              <span className="assistant__foot-sep">·</span>
              <span>{formatSpeed(speed)}</span>
            </>
          ) : live ? (
            <>
              <span className="assistant__foot-sep">·</span>
              <span>gerando…</span>
            </>
          ) : null}
          {tokens ? (
            <>
              <span className="assistant__foot-sep">·</span>
              <span>
                {formatTokens(tokens.input)} in · {formatTokens(tokens.output)} out
              </span>
            </>
          ) : null}
          {message.cost ? (
            <>
              <span className="assistant__foot-sep">·</span>
              <span>{formatMoney(message.cost)}</span>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function Thread({
  agent,
  chat,
  messages,
  live,
  running,
  loading,
  permissions,
  onSuggestion,
  onOpenContext,
}: {
  agent: Agent | null
  chat: Chat | null
  messages: Message[]
  live: LiveState | null
  running: boolean
  loading: boolean
  permissions: Permission[]
  onSuggestion: (text: string) => void
  onOpenContext: () => void
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef(true)
  const [jump, setJump] = useState(false)

  const relevant = permissions.filter((permission) => permission.sessionID === chat?.id)

  const liveMessage: Message | null = live
    ? {
        id: live.id,
        role: "assistant",
        text: live.text,
        reasoning: live.reasoning,
        tools: Object.values(live.tools),
        time: live.startedAt,
      }
    : null

  function scrollToBottom(behavior: ScrollBehavior = "smooth") {
    const element = scrollRef.current
    if (!element) return
    element.scrollTo({ top: element.scrollHeight, behavior })
    bottomRef.current = true
    setJump(false)
  }

  function onScroll() {
    const element = scrollRef.current
    if (!element) return
    const atBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 80
    bottomRef.current = atBottom
    setJump(!atBottom)
  }

  useEffect(() => {
    const element = scrollRef.current
    if (!element) return
    if (messages.length === 0 && !live) {
      element.scrollTop = 0
      bottomRef.current = true
      setJump(false)
      return
    }
    if (bottomRef.current) element.scrollTop = element.scrollHeight
  }, [messages.length, live?.text, live?.tools, relevant.length])

  useEffect(() => {
    bottomRef.current = true
    setJump(false)
    const element = scrollRef.current
    if (element) element.scrollTop = 0
  }, [chat?.id])

  if (!agent) {
    return (
      <div className="center-state">
        <div className="center-state__card">
          <div className="center-state__icon">
            <Sparkles />
          </div>
          <h2>Crie seu primeiro agente</h2>
          <p>Um agente tem nome, personalidade e uma pasta própria para executar coisas.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="thread" ref={scrollRef} onScroll={onScroll} data-chat={chat?.id || "new"}>
      <div className="thread__inner">
        {loading ? (
          <div className="loading-stack" aria-label="Carregando conversa">
            <div className="skeleton" style={{ width: "38%" }} />
            <div className="skeleton" style={{ width: "86%" }} />
            <div className="skeleton" style={{ width: "72%" }} />
            <div className="skeleton" style={{ height: 90, width: "100%" }} />
          </div>
        ) : messages.length === 0 && !liveMessage ? (
          <Suggestions agent={agent} onPick={onSuggestion} onOpenContext={onOpenContext} />
        ) : (
          <>
            {messages.map((message, index) => {
              const day = dayBucket(message.time || Date.now())
              const previous = messages[index - 1]
              const showDay = !previous || dayBucket(previous.time || Date.now()) !== day
              return (
                <Fragment key={message.id}>
                  {showDay ? (
                    <div className="day-sep">
                      <span>{day}</span>
                    </div>
                  ) : null}
                  {message.role === "user" ? (
                    <UserTurn message={message} />
                  ) : (
                    <AssistantTurn agent={agent} message={message} live={false} />
                  )}
                </Fragment>
              )
            })}
            {liveMessage ? <AssistantTurn agent={agent} message={liveMessage} live={running} /> : null}
            {relevant.map((permission) => (
              <PermissionCard key={permission.id} permission={permission} />
            ))}
          </>
        )}
        <div className="thread__bottom" />
      </div>
      {jump ? (
        <button
          type="button"
          className="btn btn--ghost"
          style={{ position: "sticky", bottom: 12, margin: "0 auto", width: "fit-content", zIndex: 5 }}
          onClick={() => scrollToBottom()}
        >
          <ArrowDown style={{ width: 14, height: 14 }} />
          Ir para o fim
        </button>
      ) : null}
    </div>
  )
}
