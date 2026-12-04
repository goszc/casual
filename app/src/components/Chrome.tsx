import { useEffect, useMemo, useRef, useState } from "react"
import {
  Download,
  MessageSquarePlus,
  MoonStar,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  SunMedium,
  Trash2,
  X,
  Globe2,
  LogOut,
  Menu,
  WifiOff,
} from "lucide-react"
import { useCasual } from "../store"
import { cn, formatMoney, groupChats, relativeTime, truncate } from "../lib"
import { ModelMenu } from "./ModelMenu"
import type { Theme } from "../types"

export function Toasts() {
  const { toasts } = useCasual()
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast" data-kind={toast.kind} role={toast.kind === "error" ? "alert" : "status"}>
          {toast.kind === "success" ? <Sparkles /> : toast.kind === "error" ? <WifiOff /> : <Sparkles />}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  )
}

export function Login() {
  const { login, local } = useCasual()
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  return (
    <div className="login">
      <form
        className="login__card"
        onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          setError("")
          try {
            await login(password)
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause))
          } finally {
            setBusy(false)
          }
        }}
      >
        <div className="login__mark" aria-hidden="true">
          <span />
        </div>
        <div>
          <h1 className="login__title">Casual</h1>
          <p className="login__lead">Entre para continuar de outro dispositivo.</p>
        </div>
        <label className="field">
          <span className="field__label">Senha</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            autoFocus
          />
        </label>
        <p className="form-error" role="alert">
          {error}
        </p>
        <button className="btn btn--primary" type="submit" disabled={busy}>
          {busy ? <span className="spinner" /> : null}
          Entrar
        </button>
        <p className="login__hint">
          {local
            ? "Este PC entra direto; a senha vale para celular e rede."
            : "A senha está em data/password.txt no servidor."}
        </p>
      </form>
    </div>
  )
}

export function Sidebar({
  open,
  onClose,
  onNewChat,
  onEditAgent,
  onOpenContext,
  onOpenSettings,
  onOpenPalette,
}: {
  open: boolean
  onClose: () => void
  onNewChat: () => void
  onEditAgent: (id: string | null) => void
  onOpenContext: () => void
  onOpenSettings: () => void
  onOpenPalette: () => void
}) {
  const { agents, chats, agentId, chatId, selectAgent, openChat, theme, setTheme, status } = useCasual()
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => chats.filter((chat) => !query || chat.title.toLowerCase().includes(query.toLowerCase())), [chats, query])
  const groups = useMemo(() => groupChats(filtered), [filtered])

  const cycleTheme = () => {
    const order: Theme[] = ["paper", "ink", "amethyst"]
    const index = order.indexOf(theme)
    setTheme(order[(index + 1) % order.length])
  }

  return (
    <>
      {open ? <div className="scrim" onClick={onClose} aria-hidden="true" /> : null}
      <aside className="sidebar" data-open={open || undefined} aria-label="Navegação">
        <div className="sidebar__head">
          <div className="brand">
            <div className="brand__mark" aria-hidden="true">
              <span />
            </div>
            <span className="brand__name">Casual</span>
          </div>
          <span className="brand__status" data-status={status} title={status === "connected" ? "OpenCode conectado" : status} />
          <button className="icon-btn icon-btn--sm mobile-only sidebar__close" type="button" onClick={onClose} aria-label="Fechar menu">
            <X />
          </button>
        </div>

        <button className="new-chat" type="button" onClick={onNewChat}>
          <MessageSquarePlus />
          <span>Novo chat</span>
          <kbd>{/Mac/.test(navigator.platform) ? "⌘K" : "Ctrl K"}</kbd>
        </button>

        <div className="side-search">
          <Search />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar conversas…"
            aria-label="Buscar conversas"
          />
        </div>

        <div className="side-scroll">
          <section className="side-section" aria-labelledby="agents-label">
            <div className="side-heading">
              <h2 className="side-label" id="agents-label">
                Agentes
              </h2>
              <button className="icon-btn icon-btn--sm" type="button" onClick={() => onEditAgent(null)} aria-label="Criar agente">
                <Plus />
              </button>
            </div>
            <div className="agents">
              {agents.map((agent) => (
                <div key={agent.id} className={cn("agent-card", agent.id === agentId && "active")}>
                  <button
                    type="button"
                    className="agent-card__select"
                    onClick={() => void selectAgent(agent.id, { openLatest: true })}
                    aria-pressed={agent.id === agentId}
                  >
                    <span className="avatar" style={{ ["--agent-color" as string]: agent.color }} aria-hidden="true">
                      {agent.emoji}
                    </span>
                    <span className="agent-card__meta">
                      <span className="agent-card__name">{agent.name}</span>
                      <span className="agent-card__sub">{agent.model?.modelID || ""}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="agent-card__edit"
                    aria-label={`Editar ${agent.name}`}
                    onClick={() => onEditAgent(agent.id)}
                  >
                    <Pencil />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="side-section" aria-labelledby="chats-label">
            <div className="side-heading">
              <h2 className="side-label" id="chats-label">
                Conversas
              </h2>
              <button className="icon-btn icon-btn--sm" type="button" onClick={onOpenPalette} aria-label="Buscar em tudo">
                <Search />
              </button>
            </div>
            {groups.length === 0 ? (
              <p className="side-empty">{query ? "Nada encontrado." : "Nenhuma conversa ainda. Comece uma nova."}</p>
            ) : (
              groups.map(([label, list]) => (
                <div key={label} className="chat-group">
                  <div className="chat-group__label">{label}</div>
                  <div className="chat-rows">
                    {list.map((chat) => (
                      <button
                        key={chat.id}
                        type="button"
                        className={cn("chat-row", chat.id === chatId && "active")}
                        onClick={() => {
                          void openChat(chat.id)
                          onClose()
                        }}
                      >
                        <span className="chat-row__title">{truncate(chat.title, 42)}</span>
                        <span className="chat-row__time">{relativeTime(chat.updated)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>

        <div className="side-foot">
          <button className="side-action" type="button" onClick={onOpenContext}>
            <Globe2 />
            <span>Contexto global</span>
          </button>
          <button className="side-action" type="button" onClick={onOpenSettings}>
            <Settings />
            <span>Ajustes</span>
          </button>
          <button className="side-action" type="button" onClick={cycleTheme}>
            {theme === "paper" ? <MoonStar /> : <SunMedium />}
            <span>{theme === "paper" ? "Tema escuro" : theme === "ink" ? "Tema ametista" : "Tema papel"}</span>
          </button>
        </div>
      </aside>
    </>
  )
}

function QuotaChip() {
  const { quota, spend } = useCasual()
  const detail = spend?.output
  if (detail?.ok && detail.dollars) {
    const rolling = Math.round(detail.rolling?.percent || 0)
    const weekly = Math.round(detail.weekly?.percent || 0)
    const monthly = Math.round(detail.monthly?.percent || 0)
    const peak = Math.max(rolling, weekly, monthly)
    const limitText = detail.limits ? ` · ${detail.limits.name} · ${formatMoney(detail.limits.monthly)}/mês` : ""
    return (
      <span
        className="quota-chip desktop-only"
        data-tone={peak >= 100 ? "danger" : peak >= 80 ? "warn" : undefined}
        title={`Go — 5h ${rolling}% · semana ${weekly}% · mês ${monthly}% · hoje ${formatMoney(
          detail.dollars.today,
        )} · mês ${formatMoney(detail.dollars.month)}${limitText}`}
      >
        <strong>Go</strong> 5h {rolling}% · {formatMoney(detail.dollars.today)} hoje
      </span>
    )
  }
  const go = quota?.data?.go
  if (!go?.rolling || !go?.monthly) return null
  const rolling = Math.round(go.rolling.percent || 0)
  const weekly = Math.round(go.weekly?.percent || 0)
  const monthly = Math.round(go.monthly.percent || 0)
  const peak = Math.max(rolling, weekly, monthly)
  return (
    <span
      className="quota-chip desktop-only"
      data-tone={peak >= 100 ? "danger" : peak >= 80 ? "warn" : undefined}
      title={`Go — 5h ${rolling}% · semana ${weekly}% · mês ${monthly}%`}
    >
      <strong>Go</strong> 5h {rolling}% · mês {monthly}%
    </span>
  )
}

export function Topbar({
  onMenu,
  onOpenSettings,
}: {
  onMenu: () => void
  onOpenSettings: () => void
}) {
  const {
    activeAgent,
    activeChat,
    chatId,
    messages,
    models,
    setModel,
    renameChat,
    deleteChat,
    toast,
    theme,
    setTheme,
  } = useCasual()
  const [menu, setMenu] = useState(false)
  const [modelsOpen, setModelsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const modelAnchor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    function onPointer(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(false)
    }
    document.addEventListener("pointerdown", onPointer)
    return () => document.removeEventListener("pointerdown", onPointer)
  }, [menu])
  const model = activeChat?.model || activeAgent?.model || null
  const modelName = model
    ? models.find((item) => item.providerID === model.providerID && item.modelID === model.modelID)?.name || model.modelID
    : "Modelo"

  function exportChat() {
    if (!activeChat) return
    const body = messages
      .map((message) =>
        message.role === "user"
          ? `## Você\n\n${message.text}`
          : message.tools.length > 0
            ? `## ${activeAgent?.name || "Agente"}\n\n${message.tools
                .map((tool) => `> ${tool.name}: ${typeof tool.input === "string" ? tool.input : JSON.stringify(tool.input)}`)
                .join("\n")}\n\n${message.text}`
            : `## ${activeAgent?.name || "Agente"}\n\n${message.text}`,
      )
      .join("\n\n---\n\n")
    const blob = new Blob([`# ${activeChat.title}\n\n${body}\n`], { type: "text/markdown;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${activeChat.title.replace(/[^\w\-]+/g, "-").slice(0, 60) || "conversa"}.md`
    link.click()
    URL.revokeObjectURL(url)
    setMenu(false)
  }

  return (
    <header className="topbar">
      <button className="icon-btn mobile-only" type="button" onClick={onMenu} aria-label="Abrir menu">
        <Menu />
      </button>
      {activeAgent ? (
        <div className="topbar__identity">
          <span className="topbar__avatar" style={{ ["--agent-color" as string]: activeAgent.color }} aria-hidden="true">
            {activeAgent.emoji}
          </span>
          <div className="topbar__meta">
            <span className="topbar__name">{activeAgent.name}</span>
            <span className="topbar__title">{activeChat?.title || "nova conversa"}</span>
          </div>
        </div>
      ) : (
        <div className="topbar__name">Casual</div>
      )}

      <div className="topbar__right">
        <QuotaChip />
        {model ? (
          <div style={{ position: "relative" }} ref={modelAnchor}>
            <button
              type="button"
              className="model-btn"
              onClick={() => setModelsOpen((value) => !value)}
              aria-haspopup="dialog"
              aria-expanded={modelsOpen}
            >
              <Sparkles />
              <span className="model-btn__name">{modelName}</span>
              {model.variant ? <span className="model-btn__variant">{model.variant}</span> : null}
            </button>
            <ModelMenu
              models={models}
              value={model}
              open={modelsOpen}
              placement="down"
              anchorRef={modelAnchor}
              onSelect={(next) => void setModel(next)}
              onClose={() => setModelsOpen(false)}
            />
          </div>
        ) : null}

        {activeChat ? (
          <div style={{ position: "relative" }} ref={menuRef}>
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              aria-label="Ações da conversa"
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu((value) => !value)}
            >
              <MoreHorizontal />
            </button>
            {menu ? (
              <div className="chat-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenu(false)
                      const title = window.prompt("Novo nome da conversa", activeChat.title)
                      if (title?.trim()) void renameChat(activeChat.id, title.trim())
                    }}
                  >
                    <Pencil /> Renomear
                  </button>
                  <button type="button" role="menuitem" onClick={exportChat}>
                    <Download /> Exportar .md
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="danger"
                    onClick={() => {
                      setMenu(false)
                      if (window.confirm(`Apagar "${activeChat.title}"? Não há como desfazer.`)) {
                        void deleteChat(activeChat.id).then(() => toast("Conversa apagada", "success"))
                      }
                    }}
                  >
                    <Trash2 /> Apagar
                  </button>
                </div>
            ) : null}
          </div>
        ) : null}

        <button className="icon-btn icon-btn--sm desktop-only" type="button" onClick={onOpenSettings} aria-label="Ajustes">
          <Settings />
        </button>
        <button
          className="icon-btn icon-btn--sm"
          type="button"
          aria-label="Trocar tema"
          onClick={() => setTheme(theme === "paper" ? "ink" : theme === "ink" ? "amethyst" : "paper")}
        >
          {theme === "paper" ? <MoonStar /> : <SunMedium />}
        </button>
      </div>
    </header>
  )
}
