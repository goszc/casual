import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  AgentGlyph,
  Check,
  ChevronDown,
  ChevronRight,
  Chip,
  Coins,
  Download,
  Github,
  InboxArrowUp,
  MessageSquarePlus,
  MoonStar,
  MoreHorizontal,
  PanelRight,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  SunMedium,
  Trash2,
  X,
  Globe2,
  ImageIcon,
  LogOut,
  Mark,
  Menu,
  WifiOff,
} from "./Glyphs"
import { useCasual } from "../store"
import { cn, formatMoney, formatTokens, groupChats, relativeTime, tokenCost, truncate } from "../lib"
import { ChatActionsMenu, type ChatMenuAnchor } from "./ChatActionsMenu"
import { ModelMenu } from "./ModelMenu"
import type { Chat, Theme } from "../types"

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
      <aside className="login__aside">
        <div className="brand">
          <div className="brand__mark" aria-hidden="true">
            <Mark />
          </div>
          <span className="brand__name">Casual</span>
        </div>
        <p className="login__quote">
          Ferramentas afiadas,
          <br />
          conversa <em>calma</em>.
        </p>
        <ul className="login__points">
          <li>
            <Check /> Sessões, ferramentas e permissões no mesmo lugar.
          </li>
          <li>
            <Check /> Quota Go e custo por modelo em tempo real.
          </li>
          <li>
            <Check /> Um contexto global para todos os agentes.
          </li>
        </ul>
        <span className="login__version">local-first · open source</span>
      </aside>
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
          <Mark />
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

function ChatRow({
  chat,
  active,
  menuOpen,
  onOpen,
  onMenu,
  onRestore,
}: {
  chat: Chat
  active: boolean
  menuOpen: boolean
  onOpen: () => void
  onMenu: (anchor: ChatMenuAnchor) => void
  onRestore: () => void
}) {
  const archived = !!chat.archived

  return (
    <div
      className="chat-row-wrap"
      data-chat-id={chat.id}
      data-archived={archived || undefined}
      data-menu-open={menuOpen || undefined}
      onContextMenu={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onMenu({
          chat,
          x: event.clientX,
          y: event.clientY,
          trigger: event.target instanceof Element ? event.target.closest<HTMLElement>("button") : null,
        })
      }}
    >
      <button
        type="button"
        className={cn("chat-row", active && "active")}
        onClick={onOpen}
        aria-current={active ? "page" : undefined}
      >
        <span className="chat-row__title">{truncate(chat.title, 42)}</span>
        <span className="chat-row__time">{relativeTime(chat.updated)}</span>
      </button>
      <span className="chat-row__tools">
        {archived ? (
          <button
            type="button"
            className="chat-row__tool"
            aria-label={`Desarquivar ${chat.title}`}
            title="Desarquivar"
            onClick={(event) => {
              event.stopPropagation()
              onRestore()
            }}
          >
            <InboxArrowUp />
          </button>
        ) : null}
        <button
          type="button"
          className="chat-row__tool"
          aria-label={`Ações de ${chat.title}`}
          title="Ações"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            onMenu({ chat, x: rect.left, y: rect.bottom + 4, trigger: event.currentTarget })
          }}
        >
          <MoreHorizontal />
        </button>
      </span>
    </div>
  )
}

export function Sidebar({
  open,
  onClose,
  onNewChat,
  onEditAgent,
  onOpenContext,
  onOpenCosts,
  onOpenGithub,
  onOpenMedia,
  onOpenSettings,
  onOpenPalette,
}: {
  open: boolean
  onClose: () => void
  onNewChat: () => void
  onEditAgent: (id: string | null) => void
  onOpenContext: () => void
  onOpenCosts: () => void
  onOpenGithub: () => void
  onOpenMedia: () => void
  onOpenSettings: () => void
  onOpenPalette: () => void
}) {
  const {
    agents,
    chats,
    plainChats,
    models,
    spend,
    quota,
    agentId,
    chatId,
    activeAgent,
    selectAgent,
    newPlainChat,
    openChat,
    openPlainChat,
    archiveChat,
    toast,
    theme,
    setTheme,
    status,
  } = useCasual()
  const [query, setQuery] = useState("")
  const [archivedOpen, setArchivedOpen] = useState(false)
  const [menu, setMenu] = useState<ChatMenuAnchor | null>(null)
  const archivedToggle = useRef<HTMLButtonElement>(null)

  const visibleAgents = useMemo(() => agents.filter((agent) => !agent.hidden), [agents])

  const detail = spend?.output
  const go = quota?.data?.go
  const today = detail?.dollars?.today
  const meters = [
    { label: "5h", percent: detail?.rolling?.percent ?? go?.rolling?.percent ?? 0 },
    { label: "sem", percent: detail?.weekly?.percent ?? go?.weekly?.percent ?? 0 },
    { label: "mês", percent: detail?.monthly?.percent ?? go?.monthly?.percent ?? 0 },
  ]
  const hasGo = Boolean(detail?.ok || go)

  const filtered = useMemo(() => chats.filter((chat) => !query || chat.title.toLowerCase().includes(query.toLowerCase())), [chats, query])
  const recent = useMemo(() => filtered.filter((chat) => !chat.archived), [filtered])
  const archived = useMemo(() => filtered.filter((chat) => chat.archived), [filtered])
  const groups = useMemo(() => groupChats(recent), [recent])
  const plainFiltered = useMemo(
    () => plainChats.filter((chat) => !query || chat.title.toLowerCase().includes(query.toLowerCase())),
    [plainChats, query],
  )
  const plainRecent = useMemo(() => plainFiltered.filter((chat) => !chat.archived), [plainFiltered])
  const plainArchived = useMemo(() => plainFiltered.filter((chat) => chat.archived), [plainFiltered])

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      const trigger = menu?.trigger
      setMenu(null)
      if (restoreFocus) {
        window.requestAnimationFrame(() => trigger?.focus({ preventScroll: true }))
      }
    },
    [menu],
  )

  const restoreChat = useCallback(
    (chat: Chat) => {
      void archiveChat(chat.id, false)
        .then(() => {
          toast("Conversa desarquivada", "success")
          window.requestAnimationFrame(() => {
            const row = [...document.querySelectorAll<HTMLElement>(".chat-row-wrap[data-chat-id]")].find(
              (item) => item.dataset.chatId === chat.id,
            )
            row?.querySelector<HTMLElement>(".chat-row")?.focus({ preventScroll: true })
          })
        })
        .catch((error) => toast(error instanceof Error ? error.message : String(error), "error"))
    },
    [archiveChat, toast],
  )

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
              <Mark />
            </div>
            <span className="brand__name">Casual</span>
          </div>
          <span className="brand__status" data-status={status} title={status === "connected" ? "OpenCode conectado" : status} />
          <button className="icon-btn icon-btn--sm mobile-only sidebar__close" type="button" onClick={onClose} aria-label="Fechar menu">
            <X />
          </button>
        </div>

        <button className="new-chat" type="button" onClick={onNewChat} data-kubai-trigger>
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
          <section className="side-section" aria-labelledby="plain-chats-label">
            <div className="side-heading">
              <h2 className="side-label" id="plain-chats-label">
                Chats
              </h2>
              <span className="side-count">{plainChats.length}</span>
            </div>
            {plainRecent.length > 0 ? (
              <div className="chat-rows">
                {plainRecent.map((chat) => (
                  <ChatRow
                    key={chat.id}
                    chat={chat}
                    active={chat.id === chatId}
                    menuOpen={menu?.chat.id === chat.id}
                    onOpen={() => {
                      void openPlainChat(chat.id)
                      onClose()
                    }}
                    onMenu={setMenu}
                    onRestore={() => restoreChat(chat)}
                  />
                ))}
              </div>
            ) : plainArchived.length === 0 ? (
              <p className="side-empty">{query ? "Nada encontrado." : "Nenhum chat ainda."}</p>
            ) : null}
            {plainArchived.length > 0 ? (
              <div className="chat-group">
                <button
                  type="button"
                  className="chat-group__toggle"
                  onClick={() => setArchivedOpen((value) => !value)}
                  aria-expanded={archivedOpen}
                >
                  {archivedOpen ? <ChevronDown /> : <ChevronRight />}
                  <span>Arquivadas</span>
                  <span className="chat-group__count">{plainArchived.length}</span>
                </button>
                {archivedOpen ? (
                  <div className="chat-rows">
                    {plainArchived.map((chat) => (
                      <ChatRow
                        key={chat.id}
                        chat={chat}
                        active={chat.id === chatId}
                        menuOpen={menu?.chat.id === chat.id}
                        onOpen={() => {
                          void openPlainChat(chat.id)
                          onClose()
                        }}
                        onMenu={setMenu}
                        onRestore={() => restoreChat(chat)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <button
              type="button"
              className="agent-new"
              onClick={() => {
                void newPlainChat()
                onClose()
              }}
            >
              <MessageSquarePlus /> Novo chat
            </button>
          </section>

          <section className="side-section" aria-labelledby="agents-label">
            <div className="side-heading">
              <h2 className="side-label" id="agents-label">
                Agentes
              </h2>
              <span className="side-count">{visibleAgents.length}</span>
            </div>
            <div className="agents">
              {visibleAgents.map((agent) => (
                <div key={agent.id} className={cn("agent-card", agent.id === agentId && "active")}>
                  <button
                    type="button"
                    className="agent-card__select"
                    onClick={() => void selectAgent(agent.id, { openLatest: true })}
                    aria-pressed={agent.id === agentId}
                    data-kubai-trigger
                  >
                    <span className="avatar" style={{ ["--agent-color" as string]: agent.color }} aria-hidden="true">
                      <AgentGlyph id={agent.id} emoji={agent.emoji} />
                    </span>
                    <span className="agent-card__meta">
                      <span className="agent-card__name">{agent.name}</span>
                      <span className="agent-card__sub">
                        {models.find(
                          (model) =>
                            model.providerID === agent.model?.providerID && model.modelID === agent.model?.modelID,
                        )?.name || agent.model?.modelID || "sem modelo"}
                      </span>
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
              <button type="button" className="agent-new" onClick={() => onEditAgent(null)}>
                <Plus /> Novo agente
              </button>
            </div>
          </section>

          {activeAgent?.kind === "chat" ? null : (
          <section className="side-section" aria-labelledby="chats-label">
            <div className="side-heading">
              <h2 className="side-label" id="chats-label">
                Conversas
              </h2>
              <button className="icon-btn icon-btn--sm" type="button" onClick={onOpenPalette} aria-label="Buscar em tudo">
                <Search />
              </button>
            </div>
            {groups.length === 0 && archived.length === 0 ? (
              <p className="side-empty">{query ? "Nada encontrado." : "Nada por aqui. Comece uma conversa."}</p>
            ) : (
              <>
                {groups.map(([label, list]) => (
                  <div key={label} className="chat-group">
                    <div className="chat-group__label">{label}</div>
                    <div className="chat-rows">
                      {list.map((chat) => (
                        <ChatRow
                          key={chat.id}
                          chat={chat}
                          active={chat.id === chatId}
                          menuOpen={menu?.chat.id === chat.id}
                          onOpen={() => {
                            void openChat(chat.id)
                            onClose()
                          }}
                          onMenu={setMenu}
                          onRestore={() => restoreChat(chat)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
                {archived.length > 0 ? (
                  <div className="chat-group chat-group--archived">
                    <button
                      ref={archivedToggle}
                      type="button"
                      className="chat-group__toggle"
                      onClick={() => setArchivedOpen((value) => !value)}
                      aria-expanded={archivedOpen}
                      aria-controls="archived-chat-list"
                    >
                      {archivedOpen ? <ChevronDown /> : <ChevronRight />}
                      <span>Arquivadas</span>
                      <span className="chat-group__count">{archived.length}</span>
                    </button>
                    {archivedOpen ? (
                      <div className="chat-rows" id="archived-chat-list">
                        {archived.map((chat) => (
                          <ChatRow
                            key={chat.id}
                            chat={chat}
                            active={chat.id === chatId}
                            menuOpen={menu?.chat.id === chat.id}
                            onOpen={() => {
                              void openChat(chat.id)
                              onClose()
                            }}
                            onMenu={setMenu}
                            onRestore={() => restoreChat(chat)}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </section>
          )}
        </div>

        <button className="side-usage" type="button" onClick={onOpenCosts} title="Abrir painel de custos">
          <span className="side-usage__head">
            <span>Go · hoje</span>
            <strong>{hasGo ? formatMoney(today) : "abrir"}</strong>
          </span>
          {hasGo ? (
            meters.map((meter) => {
              const percent = Math.min(100, Math.max(0, meter.percent))
              return (
                <span className="side-usage__meter" key={meter.label}>
                  <span>{meter.label}</span>
                  <span className="side-usage__track">
                    <i
                      style={{ width: `${percent}%` }}
                      data-tone={percent >= 100 ? "danger" : percent >= 80 ? "warn" : undefined}
                    />
                  </span>
                  <em>{Math.round(percent)}%</em>
                </span>
              )
            })
          ) : (
            <span className="side-usage__empty">Ver custos por modelo</span>
          )}
        </button>

        <div className="side-foot">
          <button className="side-action" type="button" onClick={onOpenContext}>
            <Globe2 />
            <span>Contexto global</span>
          </button>
          <button className="side-action" type="button" onClick={onOpenMedia}>
            <ImageIcon />
            <span>Mídia</span>
          </button>
          <button className="side-action" type="button" onClick={onOpenCosts}>
            <Coins />
            <span>Custos</span>
          </button>
          <button className="side-action" type="button" onClick={onOpenGithub}>
            <Github />
            <span>GitHub</span>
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

        {menu ? (
          <ChatActionsMenu
            key={`${menu.chat.id}:${menu.x}:${menu.y}`}
            anchor={menu}
            onClose={closeMenu}
            onArchived={() => {
              setArchivedOpen(true)
              window.requestAnimationFrame(() => archivedToggle.current?.focus({ preventScroll: true }))
            }}
          />
        ) : null}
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
  railOpen,
  onToggleRail,
}: {
  onMenu: () => void
  railOpen: boolean
  onToggleRail: () => void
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
            <AgentGlyph id={activeAgent.id} emoji={activeAgent.emoji} />
          </span>
          <div className="topbar__meta">
            <span className="topbar__crumbs">
              <span className="topbar__name">{activeAgent.name}</span>
              <span className="topbar__slash" aria-hidden="true">/</span>
              <span className="topbar__title">{activeChat?.title || "nova conversa"}</span>
            </span>
            <span className="topbar__sub">
              {modelName}
              {activeAgent.kind === "chat" ? " · conversa direta" : activeAgent.autoApprove ? " · sem perguntar" : " · pergunta antes"}
            </span>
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
              <Chip />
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

        <button
          className={cn("icon-btn icon-btn--sm rail-toggle", railOpen && "is-on")}
          type="button"
          onClick={onToggleRail}
          aria-label={railOpen ? "Fechar painel da sessão" : "Abrir painel da sessão"}
          aria-pressed={railOpen}
        >
          <PanelRight variant="outline" />
        </button>
        <button
          className="icon-btn icon-btn--sm theme-toggle"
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

export function StatusBar() {
  const { status, running, activeAgent, activeChat, messages, models, spend } = useCasual()
  const ref = activeChat?.model || activeAgent?.model || null
  const model = models.find((item) => item.providerID === ref?.providerID && item.modelID === ref?.modelID)
  const tokens = messages.reduce(
    (sum, message) =>
      sum + (message.tokens ? (message.tokens.input || 0) + (message.tokens.output || 0) + (message.tokens.reasoning || 0) : 0),
    0,
  )
  const cost = messages.reduce((sum, message) => {
    if (message.cost) return sum + message.cost
    const messageRef = message.model || ref
    const info = models.find(
      (item) => item.providerID === messageRef?.providerID && item.modelID === messageRef?.modelID,
    )
    return sum + tokenCost(message.tokens, info?.cost)
  }, 0)
  const today = spend?.output?.ok ? spend.output.dollars?.today : undefined

  return (
    <footer className="statusbar" aria-label="Estado da sessão">
      <span className="statusbar__state" data-status={status} data-running={running || undefined}>
        <i aria-hidden="true" />
        {running ? "na tarefa" : status === "connected" ? "no ar" : status === "connecting" ? "conectando" : "offline"}
      </span>
      <span className="statusbar__sep" aria-hidden="true" />
      <span className="statusbar__item">{activeAgent?.name || "Casual"}</span>
      <span className="statusbar__dim">{activeChat?.title || "nova conversa"}</span>
      <span className="statusbar__spacer" />
      <span className="statusbar__item">{model?.name || "modelo"}</span>
      <span className="statusbar__item">{formatTokens(tokens)} tok</span>
      <span className="statusbar__item">{formatMoney(cost)}</span>
      {today !== undefined ? <span className="statusbar__item">Go {formatMoney(today)}</span> : null}
    </footer>
  )
}
