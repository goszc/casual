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
import { ConfirmDialog, PromptDialog } from "./Dialogs"
import { ModelMenu } from "./ModelMenu"
import { AgentMonogram } from "./Monogram"
import type { Agent, Chat, Theme } from "../types"

export function Toasts() {
  const { toasts } = useCasual()
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast" data-kind={toast.kind} role={toast.kind === "error" ? "alert" : "status"}>
          <span className="toast__mark" aria-hidden="true">{toast.kind === "error" ? "!" : "·"}</span>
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
        <div className="login__wordmark">Casual</div>
        <p className="login__quote">
          Ferramentas afiadas,
          <br />
          conversa <em>calma</em>.
        </p>
        <ul className="login__points">
          <li>Sessões, ferramentas e permissões no mesmo lugar.</li>
          <li>Quota Go e custo por modelo em tempo real.</li>
          <li>Um contexto global para todos os agentes.</li>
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
        <div className="login__mark" aria-hidden="true">C</div>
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
  agent,
  active,
  menuOpen,
  onOpen,
  onMenu,
  onRestore,
}: {
  chat: Chat
  agent: Pick<Agent, "name" | "color">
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
        <AgentMonogram agent={agent} size="xs" />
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
            ↩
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
          ⋯
        </button>
      </span>
    </div>
  )
}

export function Sidebar({
  open,
  onClose,
  onNewChat,
  onOpenSettings,
}: {
  open: boolean
  onClose: () => void
  onNewChat: () => void
  onOpenSettings: () => void
}) {
  const {
    agents,
    chats,
    plainChats,
    chatId,
    openChat,
    openPlainChat,
    archiveChat,
    renameChat,
    deleteChat,
    toast,
    status,
  } = useCasual()
  const [query, setQuery] = useState("")
  const [archivedOpen, setArchivedOpen] = useState(false)
  const [menu, setMenu] = useState<ChatMenuAnchor | null>(null)
  const [dialog, setDialog] = useState<{ kind: "rename" | "delete"; chat: Chat } | null>(null)

  const history = useMemo(() => {
    const map = new Map<string, Chat>()
    for (const chat of chats) map.set(chat.id, chat)
    for (const chat of plainChats) map.set(chat.id, chat)
    return [...map.values()].sort((a, b) => b.updated - a.updated)
  }, [chats, plainChats])
  const plainIds = useMemo(() => new Set(plainChats.map((chat) => chat.id)), [plainChats])
  const filtered = useMemo(
    () => history.filter((chat) => !query || chat.title.toLowerCase().includes(query.toLowerCase())),
    [history, query],
  )
  const current = useMemo(() => filtered.filter((chat) => !chat.archived), [filtered])
  const archived = useMemo(() => filtered.filter((chat) => chat.archived), [filtered])
  const groups = useMemo(() => groupChats(current), [current])
  const fallbackChat = { name: "Chats", color: "#8a7a64" }

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      const trigger = menu?.trigger
      setMenu(null)
      if (restoreFocus) window.requestAnimationFrame(() => trigger?.focus({ preventScroll: true }))
    },
    [menu],
  )

  const restoreChat = useCallback(
    (chat: Chat) => {
      void archiveChat(chat.id, false)
        .then(() => toast("Conversa desarquivada", "success"))
        .catch((error) => toast(error instanceof Error ? error.message : String(error), "error"))
    },
    [archiveChat, toast],
  )

  function agentFor(chat: Chat) {
    return agents.find((agent) => agent.id === chat.agent) || fallbackChat
  }

  function openHistory(chat: Chat) {
    if (plainIds.has(chat.id)) void openPlainChat(chat.id)
    else void openChat(chat.id)
    onClose()
  }

  return (
    <>
      {open ? <div className="scrim" onClick={onClose} aria-hidden="true" /> : null}
      <aside className="sidebar" data-open={open || undefined} aria-label="Navegação">
        <div className="sidebar__head">
          <span className="wordmark">Casual</span>
          <span className="brand__status" data-status={status} title={status} />
          <button className="sidebar__close mobile-only" type="button" onClick={onClose} aria-label="Fechar menu">
            ×
          </button>
        </div>

        <button className="new-chat" type="button" onClick={onNewChat}>
          <span>Nova conversa</span>
          <kbd>Ctrl K</kbd>
        </button>

        <div className="side-search">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar conversas"
            aria-label="Buscar conversas"
          />
          {query ? (
            <button type="button" className="side-search__clear" onClick={() => setQuery("")}>
              limpar
            </button>
          ) : null}
        </div>

        <div className="side-scroll">
          <section className="side-section" aria-labelledby="history-label">
            <div className="side-heading">
              <h2 className="side-label" id="history-label">
                Conversas
              </h2>
              <span className="side-count">{current.length}</span>
            </div>
            {groups.length === 0 ? (
              <div className="side-empty">
                <p>{query ? `Nada para “${query}”.` : "Nenhuma conversa ainda."}</p>
                {!query ? (
                  <button type="button" className="link-btn" onClick={onNewChat}>
                    Começar uma conversa
                  </button>
                ) : null}
              </div>
            ) : (
              groups.map(([label, list]) => (
                <div key={label} className="chat-group">
                  <div className="chat-group__label">{label}</div>
                  <div className="chat-rows">
                    {list.map((chat) => (
                      <ChatRow
                        key={chat.id}
                        chat={chat}
                        agent={agentFor(chat)}
                        active={chat.id === chatId}
                        menuOpen={menu?.chat.id === chat.id}
                        onOpen={() => openHistory(chat)}
                        onMenu={setMenu}
                        onRestore={() => restoreChat(chat)}
                      />
                    ))}
                  </div>
                </div>
              ))
            )}
            {archived.length > 0 ? (
              <div className="chat-group archived-group">
                <button
                  type="button"
                  className="archived-toggle"
                  onClick={() => setArchivedOpen((value) => !value)}
                  aria-expanded={archivedOpen}
                >
                  <span>{archivedOpen ? "−" : "+"}</span>
                  Arquivadas <em>{archived.length}</em>
                </button>
                {archivedOpen ? (
                  <div className="chat-rows">
                    {archived.map((chat) => (
                      <ChatRow
                        key={chat.id}
                        chat={chat}
                        agent={agentFor(chat)}
                        active={chat.id === chatId}
                        menuOpen={menu?.chat.id === chat.id}
                        onOpen={() => openHistory(chat)}
                        onMenu={setMenu}
                        onRestore={() => restoreChat(chat)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>

        <div className="side-foot">
          <span className="side-foot__status">
            <i data-status={status} aria-hidden="true" />
            {status === "connected" ? "OpenCode" : status}
          </span>
          <button className="side-foot__link" type="button" onClick={onOpenSettings}>
            Ajustes
          </button>
        </div>

        {menu ? (
          <ChatActionsMenu
            key={`${menu.chat.id}:${menu.x}:${menu.y}`}
            anchor={menu}
            onClose={closeMenu}
            onArchived={() => setArchivedOpen(true)}
            onRename={(chat) => setDialog({ kind: "rename", chat })}
            onDelete={(chat) => setDialog({ kind: "delete", chat })}
          />
        ) : null}
      </aside>
      {dialog?.kind === "rename" ? (
        <PromptDialog
          open
          onClose={() => setDialog(null)}
          title="Renomear conversa"
          label="Nome"
          initialValue={dialog.chat.title}
          hint="Enter salva. Esc fecha."
          onConfirm={(title) => {
            void renameChat(dialog.chat.id, title)
              .then(() => toast("Conversa renomeada", "success"))
              .catch((error) => toast(error instanceof Error ? error.message : String(error), "error"))
          }}
        />
      ) : null}
      {dialog?.kind === "delete" ? (
        <ConfirmDialog
          open
          onClose={() => setDialog(null)}
          title="Excluir conversa?"
          body={
            <>
              “{dialog.chat.title}” sai da lista e do histórico. Não há como desfazer.
            </>
          }
          confirmLabel="Excluir conversa"
          onConfirm={() =>
            deleteChat(dialog.chat.id)
              .then(() => toast("Conversa apagada", "success"))
              .catch((error) => toast(error instanceof Error ? error.message : String(error), "error"))
          }
        />
      ) : null}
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
  onOpenContext,
  onOpenCosts,
  onOpenGithub,
  onOpenMedia,
  onOpenSettings,
  onEditAgent,
}: {
  onMenu: () => void
  onOpenContext: () => void
  onOpenCosts: () => void
  onOpenGithub: () => void
  onOpenMedia: () => void
  onOpenSettings: () => void
  onEditAgent: (id: string | null) => void
}) {
  const {
    agents,
    activeAgent,
    activeChat,
    messages,
    models,
    spend,
    theme,
    setTheme,
    selectAgent,
    newPlainChat,
    setModel,
    renameChat,
    deleteChat,
    archiveChat,
    toast,
  } = useCasual()
  const [agentsOpen, setAgentsOpen] = useState(false)
  const [modelsOpen, setModelsOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [chatDialog, setChatDialog] = useState<{ kind: "rename" | "delete"; chat: Chat } | null>(null)
  const agentsRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const modelAnchor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!agentsOpen && !menuOpen) return
    function onPointer(event: PointerEvent) {
      const target = event.target as Node
      if (!agentsRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setAgentsOpen(false)
        setMenuOpen(false)
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAgentsOpen(false)
        setMenuOpen(false)
      }
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [agentsOpen, menuOpen])

  const model = activeChat?.model || activeAgent?.model || null
  const modelInfo = models.find(
    (item) => item.providerID === model?.providerID && item.modelID === model?.modelID,
  )
  const modelName = modelInfo?.name || model?.modelID || "Modelo"
  const variant = model?.variant ? model.variant.charAt(0).toUpperCase() + model.variant.slice(1) : ""
  const detail = spend?.output
  const rolling = Math.round(detail?.rolling?.percent || 0)

  function exportChat() {
    if (!activeChat) return
    const body = messages
      .map((message) =>
        message.role === "user"
          ? `## Você\n\n${message.text}`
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
  }

  function run(action: () => void) {
    setMenuOpen(false)
    setAgentsOpen(false)
    action()
  }

  const currentAgent = activeAgent || { name: "Casual", color: "#8a7a64" }

  return (
    <>
    <header className="topbar">
      <button className="mobile-menu" type="button" onClick={onMenu} aria-label="Abrir menu">
        ≡
      </button>

      <div className="agent-switch-wrap" ref={agentsRef}>
        <button
          type="button"
          className="agent-switch"
          onClick={() => setAgentsOpen((value) => !value)}
          aria-haspopup="menu"
          aria-expanded={agentsOpen}
        >
          <AgentMonogram agent={currentAgent} size="sm" />
          <span className="agent-switch__name">
            {activeAgent?.kind === "chat" ? "Chat simples" : activeAgent?.name || "Casual"}
          </span>
          <span className="agent-caret" aria-hidden="true">▾</span>
        </button>
        {agentsOpen ? (
          <div className="topbar-menu agent-menu" role="menu">
            <button type="button" role="menuitem" onClick={() => run(() => void newPlainChat())}>
              <AgentMonogram agent={{ name: "Chats", color: "#8a7a64" }} size="xs" />
              Chat simples
            </button>
            <div className="topbar-menu__rule" />
            {agents
              .filter((agent) => !agent.hidden)
              .map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  role="menuitem"
                  onClick={() => run(() => void selectAgent(agent.id, { openLatest: true }))}
                >
                  <AgentMonogram agent={agent} size="xs" />
                  {agent.name}
                </button>
              ))}
            {activeAgent && activeAgent.kind !== "chat" ? (
              <>
                <div className="topbar-menu__rule" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => run(() => onEditAgent(activeAgent.id))}
                >
                  Editar {activeAgent.name}
                </button>
              </>
            ) : null}
            <div className="topbar-menu__rule" />
            <button type="button" role="menuitem" onClick={() => run(() => onEditAgent(null))}>
              + Novo agente
            </button>
          </div>
        ) : null}
      </div>

      <span className="topbar__chat">{activeChat?.title || "Nova conversa"}</span>

      <div className="topbar__right">
        <button
          type="button"
          className="topbar__cost"
          onClick={onOpenCosts}
          title={
            detail?.ok && detail.dollars
              ? `Go — 5h ${rolling}% · hoje ${formatMoney(detail.dollars.today)} · mês ${formatMoney(detail.dollars.month)}`
              : "Custos e Go"
          }
        >
          {detail?.ok && detail.dollars ? `Go ${rolling}% · ${formatMoney(detail.dollars.today)}` : "Custos"}
        </button>

        <div ref={modelAnchor} className="topbar__model">
          <button
            type="button"
            className="model-btn"
            onClick={() => setModelsOpen((value) => !value)}
            aria-haspopup="dialog"
            aria-expanded={modelsOpen}
          >
            <span className="model-btn__name">{modelName}</span>
            {variant ? <span className="model-btn__variant">{variant}</span> : null}
            <span className="model-caret" aria-hidden="true">▾</span>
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

        <div className="topbar__overflow" ref={menuRef}>
          <button
            type="button"
            className="topbar__more"
            onClick={() => setMenuOpen((value) => !value)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Mais ações"
          >
            ⋯
          </button>
          {menuOpen ? (
            <div className="topbar-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => run(onOpenCosts)}>Custos</button>
              <button type="button" role="menuitem" onClick={() => run(onOpenMedia)}>Mídia</button>
              <button type="button" role="menuitem" onClick={() => run(onOpenGithub)}>GitHub</button>
              <button type="button" role="menuitem" onClick={() => run(onOpenContext)}>Contexto global</button>
              <button type="button" role="menuitem" onClick={() => run(onOpenSettings)}>Ajustes</button>
              <div className="topbar-menu__rule" />
              {activeChat ? (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => run(() => setChatDialog({ kind: "rename", chat: activeChat }))}
                  >
                    Renomear
                  </button>
                  <button type="button" role="menuitem" onClick={() => run(exportChat)}>
                    Exportar .md
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      run(() => {
                        void archiveChat(activeChat.id, true)
                          .then(() => toast("Conversa arquivada", "success"))
                          .catch((error) => toast(error instanceof Error ? error.message : String(error), "error"))
                      })
                    }
                  >
                    Arquivar
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="danger"
                    onClick={() => run(() => setChatDialog({ kind: "delete", chat: activeChat }))}
                  >
                    Excluir
                  </button>
                  <div className="topbar-menu__rule" />
                </>
              ) : null}
              <button
                type="button"
                role="menuitem"
                onClick={() => run(() => setTheme(theme === "paper" ? "ink" : "paper"))}
              >
                Tema {theme === "paper" ? "escuro" : "claro"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
    {chatDialog?.kind === "rename" ? (
      <PromptDialog
        open
        onClose={() => setChatDialog(null)}
        title="Renomear conversa"
        label="Nome"
        initialValue={chatDialog.chat.title}
        hint="Enter salva. Esc fecha."
        onConfirm={(title) => {
          void renameChat(chatDialog.chat.id, title)
            .then(() => toast("Conversa renomeada", "success"))
            .catch((error) => toast(error instanceof Error ? error.message : String(error), "error"))
        }}
      />
    ) : null}
    {chatDialog?.kind === "delete" ? (
      <ConfirmDialog
        open
        onClose={() => setChatDialog(null)}
        title="Excluir conversa?"
        body={
          <>
            “{chatDialog.chat.title}” sai da lista e do histórico. Não há como desfazer.
          </>
        }
        confirmLabel="Excluir conversa"
        onConfirm={() =>
          deleteChat(chatDialog.chat.id)
            .then(() => toast("Conversa apagada", "success"))
            .catch((error) => toast(error instanceof Error ? error.message : String(error), "error"))
        }
      />
    ) : null}
    </>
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
