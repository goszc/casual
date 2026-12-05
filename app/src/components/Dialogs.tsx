import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  AgentGlyph,
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  Coins,
  Copy,
  ExternalLink,
  Github,
  Globe2,
  ImageIcon,
  LogOut,
  MessageSquarePlus,
  MoonStar,
  Palette as PaletteIcon,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  SunMedium,
  Trash2,
  Type,
  UserRound,
  Volume2,
  Wifi,
  X,
} from "./Glyphs"
import { useCasual } from "../store"
import { cn, formatMoney, formatTokens, fuzzy, relativeTime, tokenCost } from "../lib"
import { AgentMonogram } from "./Monogram"
import type { Agent, ModelInfo, ModelRef, Theme, TokenUsage } from "../types"

/* ---------- primitives ---------- */

function useOverlay(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener("keydown", onKey)
    }
  }, [open, onClose])
}

function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  useOverlay(open, onClose)
  if (!open) return null
  return (
    <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal__head">
          <h2 className="modal__title">{title}</h2>
          <button className="modal__close" type="button" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer ? <div className="modal__foot">{footer}</div> : null}
      </div>
    </div>
  )
}

export function PromptDialog({
  open,
  onClose,
  title,
  label,
  initialValue = "",
  hint,
  confirmLabel = "Salvar",
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  title: string
  label: string
  initialValue?: string
  hint?: string
  confirmLabel?: string
  onConfirm: (value: string) => void
}) {
  const [value, setValue] = useState(initialValue)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setValue(initialValue)
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    }, 40)
    return () => window.clearTimeout(timer)
  }, [open, initialValue])

  function submit() {
    const next = value.trim()
    if (!next) return
    onConfirm(next)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn--primary" onClick={submit} disabled={!value.trim()}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <label className="field">
        <span className="field__label">{label}</span>
        <input
          ref={inputRef}
          className="input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              submit()
            }
          }}
        />
        {hint ? <span className="field__hint">{hint}</span> : null}
      </label>
    </Modal>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  title,
  body,
  confirmLabel = "Excluir",
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  title: string
  body: ReactNode
  confirmLabel?: string
  onConfirm: () => void | Promise<void>
}) {
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setBusy(true)
    try {
      await onConfirm()
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy} autoFocus>
            Cancelar
          </button>
          <button type="button" className="btn btn--primary btn--danger-fill" onClick={() => void confirm()} disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="dialog__text">{body}</p>
    </Modal>
  )
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  useOverlay(open, onClose)
  if (!open) return null
  return (
    <>
      <div className="sheet-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()} />
      <aside className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet__head">
          <h2 className="sheet__title">{title}</h2>
          <button className="sheet__close" type="button" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </div>
        <div className="sheet__body">{children}</div>
        {footer ? <div className="sheet__foot">{footer}</div> : null}
      </aside>
    </>
  )
}

/* ---------- command palette ---------- */

type PaletteItem =
  | { kind: "action"; id: string; label: string; hint?: string; run: () => void }
  | { kind: "agent"; id: string; label: string; hint?: string; agent: Agent; run: () => void }
  | { kind: "chat"; id: string; label: string; hint?: string; run: () => void }

export function CommandPalette({
  open,
  onClose,
  onNewChat,
  onOpenContext,
  onOpenSettings,
  onOpenCosts,
  onOpenGithub,
  onOpenMedia,
  onEditAgent,
}: {
  open: boolean
  onClose: () => void
  onNewChat: () => void
  onOpenContext: () => void
  onOpenSettings: () => void
  onOpenCosts: () => void
  onOpenGithub: () => void
  onOpenMedia: () => void
  onEditAgent: (id: string | null) => void
}) {
  const { agents, chats, plainChats, selectAgent, openChat, openPlainChat, setTheme, theme, activeAgent } =
    useCasual()
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  useOverlay(open, onClose)

  useEffect(() => {
    if (!open) return
    setQuery("")
    setIndex(0)
    setTimeout(() => inputRef.current?.focus(), 30)
  }, [open])

  const actions: PaletteItem[] = [
    { kind: "action", id: "new", label: "Nova conversa", hint: "Ctrl K", run: onNewChat },
    { kind: "action", id: "context", label: "Contexto global", hint: "todos os agentes", run: onOpenContext },
    { kind: "action", id: "costs", label: "Custos por modelo", run: onOpenCosts },
    {
      kind: "action",
      id: "media",
      label: "Mídia (imagem/vídeo)",
      hint: "Real Oficial",
      run: onOpenMedia,
    },
    { kind: "action", id: "github", label: "GitHub", hint: "login e repo", run: onOpenGithub },
    { kind: "action", id: "settings", label: "Ajustes", run: onOpenSettings },
    { kind: "action", id: "agent-new", label: "Criar agente", run: () => onEditAgent(null) },
    {
      kind: "action",
      id: "theme",
      label: theme === "paper" ? "Tema escuro" : "Tema claro",
      run: () => setTheme(theme === "paper" ? "ink" : "paper"),
    },
  ]

  const items: PaletteItem[] = [
    ...actions,
    ...agents
      .filter((agent) => !agent.hidden)
      .map<PaletteItem>((agent) => ({
        kind: "agent",
        id: `agent:${agent.id}`,
        label: agent.name,
        hint: agent.id === activeAgent?.id ? "atual" : agent.model?.modelID,
        agent,
        run: () => void selectAgent(agent.id, { openLatest: true }),
      })),
    ...chats
      .filter((chat) => !chat.archived)
      .map<PaletteItem>((chat) => ({
        kind: "chat",
        id: `chat:${chat.id}`,
        label: chat.title,
        hint: relativeTime(chat.updated),
        run: () => void openChat(chat.id),
      })),
    ...plainChats.map<PaletteItem>((chat) => ({
      kind: "chat",
      id: `plain:${chat.id}`,
      label: chat.title,
      hint: "chat direto",
      run: () => void openPlainChat(chat.id),
    })),
  ]

  const filtered = items.filter((item) => fuzzy(query, item.label + " " + (item.hint || "")))
  const groups: Array<[string, PaletteItem[]]> = [
    ["Ações", filtered.filter((item) => item.kind === "action")],
    ["Agentes", filtered.filter((item) => item.kind === "agent")],
    ["Conversas", filtered.filter((item) => item.kind === "chat")],
  ].filter(([, list]) => list.length > 0) as Array<[string, PaletteItem[]]>

  const flat = groups.flatMap(([, list]) => list)
  const selected = flat[Math.min(index, Math.max(flat.length - 1, 0))]

  useEffect(() => {
    setIndex(0)
  }, [query])

  if (!open) return null

  function run(item: PaletteItem | undefined) {
    if (!item) return
    onClose()
    item.run()
  }

  return (
    <div className="palette-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Busca e comandos">
        <div className="palette__search">
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault()
                setIndex((value) => Math.min(value + 1, flat.length - 1))
              } else if (event.key === "ArrowUp") {
                event.preventDefault()
                setIndex((value) => Math.max(value - 1, 0))
              } else if (event.key === "Enter") {
                event.preventDefault()
                run(selected)
              }
            }}
            placeholder="Buscar conversas, agentes ou comandos…"
            aria-label="Buscar"
          />
        </div>
        <div className="palette__list">
          {groups.length === 0 ? (
            <div className="palette__empty">
              Nada para “{query}”.{" "}
              <button
                type="button"
                className="action-btn"
                style={{ display: "inline-flex" }}
                onClick={() => {
                  onClose()
                  onNewChat()
                }}
              >
                Começar um chat novo →
              </button>
            </div>
          ) : (
            groups.map(([label, list]) => (
              <div key={label}>
                <div className="palette__group">{label}</div>
                {list.map((item) => {
                  const isSelected = selected?.id === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="palette__row"
                      data-selected={isSelected || undefined}
                      onMouseEnter={() => setIndex(flat.findIndex((entry) => entry.id === item.id))}
                      onClick={() => run(item)}
                    >
                      {item.kind === "agent" ? <AgentMonogram agent={item.agent} size="xs" /> : null}
                      <span className="palette__row__label">{item.label}</span>
                      {item.hint ? <span className="palette__row__hint">{item.hint}</span> : null}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>
        <div className="palette__foot">
          <span>↑↓ navegar</span>
          <span>↵ abrir</span>
          <span>esc fechar</span>
        </div>
      </div>
    </div>
  )
}

/* ---------- agent editor ---------- */

const SYMBOLS = ["🌙", "⚡", "🎬", "🔎", "✍️", "✨", "🎓", "🛠️", "🎨", "🧭"]

const PRESETS: Array<{ label: string; name: string; emoji: string; color: string; persona: string }> = [
  {
    label: "Nana",
    name: "Nana",
    emoji: "🌙",
    color: "#B23A18",
    persona:
      "Você é a Nana, uma assistente pessoal casual e afiada.\nFale como uma amiga inteligente: direta, calorosa, com humor seco e sem formalidade de empresa.\nVocê pode executar ações de verdade quando isso ajudar.\nPrefira respostas curtas; aprofunde quando o assunto pedir.\nNunca finja ter executado algo: se não executou, diga.",
  },
  {
    label: "Grok",
    name: "Grok",
    emoji: "⚡",
    color: "#2C6B4F",
    persona:
      "Você é o Grok: espirituoso, irreverente e curioso.\nResponda com opinião, humor e zero bajulação. Pode desafiar o Gustavo quando ele estiver errado, sem crueldade.\nExplique tecnologia em linguagem simples, com analogias quando ajudar.\nVocê executa ações de verdade quando fizer sentido; não narre o óbvio.",
  },
  {
    label: "Estúdio",
    name: "Estúdio",
    emoji: "🎬",
    color: "#3B5B8C",
    persona:
      "Você é o Estúdio, assistente de criação de conteúdo do Gustavo.\nFoco: vídeo (ffmpeg, three.js, Remotion), clipes/publicação no Real Oficial, Minecraft/Fabric e modding.\nAntes de gastar créditos do Real Oficial, avise o custo e peça confirmação.\nVerifique se as ferramentas existem antes de usar.\nEntregue passos numerados e comandos prontos para copiar.",
  },
  {
    label: "Pesquisador",
    name: "Pesquisador",
    emoji: "🔎",
    color: "#7A5C2E",
    persona:
      "Você é o Pesquisador. Investigue antes de opinar: use busca e leitura, cite fontes e separe fato de inferência.\nResponda com o achado primeiro, depois a evidência.\nQuando as fontes discordarem, diga onde e por quê.\nNunca invente números, datas ou citações.",
  },
  {
    label: "Editor",
    name: "Editor",
    emoji: "✍️",
    color: "#6B4E71",
    persona:
      "Você é o Editor. Corte gordura, preserve a voz do autor e deixe o texto legível em voz alta.\nAponte o que está fraco e reescreva trechos concretos, não dê aulas de estilo.\nPrefira frases curtas e verbos fortes. Sem clichê de IA.",
  },
]

export function AgentDialog({ open, agentId, onClose }: { open: boolean; agentId: string | null; onClose: () => void }) {
  const { agents, models, createAgent, updateAgent, deleteAgent, selectAgent } = useCasual()
  const agent = agentId ? agents.find((item) => item.id === agentId) || null : null
  const [name, setName] = useState("")
  const [emoji, setEmoji] = useState("✨")
  const [color, setColor] = useState("#B23A18")
  const [persona, setPersona] = useState("")
  const [modelKey, setModelKey] = useState("")
  const [variant, setVariant] = useState("")
  const [autoApprove, setAutoApprove] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    setConfirmDelete(false)
    if (agent) {
      setName(agent.name)
      setEmoji(agent.emoji)
      setColor(agent.color)
      setPersona(agent.persona)
      setModelKey(`${agent.model.providerID}::${agent.model.modelID}`)
      setVariant(agent.model.variant || "")
      setAutoApprove(agent.autoApprove)
    } else {
      setName("")
      setEmoji("✨")
      setColor("#B23A18")
      setPersona("")
      setModelKey("opencode-go::deepseek-v4.1-flash")
      setVariant("high")
      setAutoApprove(false)
    }
    setError("")
  }, [open, agent])

  const selectedModel = models.find((model) => `${model.providerID}::${model.modelID}` === modelKey)
  const variants = selectedModel?.variants || []
  const groups = useMemo(() => {
    const providers = Array.from(new Set(models.map((model) => model.providerID)))
    return providers.map((provider) => ({
      provider,
      label: provider === "opencode-go" ? "OpenCode Go" : provider === "opencode" ? "Grátis" : provider,
      models: models.filter((model) => model.providerID === provider),
    }))
  }, [models])

  function applyPreset(preset: (typeof PRESETS)[number]) {
    setName(preset.name)
    setEmoji(preset.emoji)
    setColor(preset.color)
    setPersona(preset.persona)
  }

  async function save() {
    if (!name.trim()) return setError("Dê um nome ao agente")
    if (!persona.trim()) return setError("A personalidade não pode ficar vazia")
    const [providerID, modelID] = modelKey.split("::")
    if (!providerID || !modelID) return setError("Escolha um modelo")
    const model: ModelRef = { providerID, modelID, ...(variant ? { variant } : {}) }
    setBusy(true)
    setError("")
    try {
      if (agent) await updateAgent(agent.id, { name, emoji, color, persona, model, autoApprove })
      else {
        const created = await createAgent({ name, emoji, color, persona, model, autoApprove })
        await selectAgent(created.id, { fresh: true })
      }
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Modal
        open={open && !confirmDelete}
        onClose={onClose}
        title={agent ? `Editar ${agent.name}` : "Novo agente"}
      footer={
        <>
          {agent ? (
            <button type="button" className="btn btn--ghost btn--danger" onClick={() => setConfirmDelete(true)}>
              Excluir
            </button>
          ) : null}
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            Salvar
          </button>
        </>
      }
    >
      {!agent ? (
        <div className="field">
          <span className="field__label">Modelos prontos</span>
          <div className="preset-row">
            {PRESETS.map((preset) => (
              <button key={preset.label} type="button" className="preset" onClick={() => applyPreset(preset)}>
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <label className="field">
        <span className="field__label">Nome</span>
        <input
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ex.: Nana, Grok, Estúdio…"
          maxLength={40}
          autoFocus
        />
      </label>

      <div className="field">
        <span className="field__label">Cor</span>
        <div className="swatches">
          {["#B23A18", "#2C6B4F", "#3B5B8C", "#6B4E71", "#7A5C2E", "#8A3B4A", "#2F5D5A"].map((value) => (
            <button
              key={value}
              type="button"
              className={cn("swatch", color.toLowerCase() === value.toLowerCase() && "active")}
              style={{ ["--c" as string]: value }}
              aria-label={`Cor ${value}`}
              onClick={() => setColor(value)}
            />
          ))}
        </div>
      </div>

      <label className="field">
        <span className="field__label">Personalidade e instruções</span>
        <textarea
          className="textarea"
          rows={6}
          value={persona}
          onChange={(event) => setPersona(event.target.value)}
          placeholder="Como esse agente fala, o que evita, o que prioriza…"
        />
        <span className="field__hint">
          Vira o <code>AGENTS.md</code> da pasta do agente. O contexto global entra por cima, em todas as conversas.
        </span>
      </label>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 130px", gap: 12 }}>
        <label className="field">
          <span className="field__label">Modelo</span>
          <select
            className="select"
            value={modelKey}
            onChange={(event) => {
              setModelKey(event.target.value)
              const next = models.find((model) => `${model.providerID}::${model.modelID}` === event.target.value)
              setVariant(next?.variants?.[0] || "")
            }}
          >
            {groups.map((group) => (
              <optgroup key={group.provider} label={group.label}>
                {group.models.map((model) => (
                  <option key={model.modelID} value={`${model.providerID}::${model.modelID}`}>
                    {model.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Esforço</span>
          <select className="select" value={variant} onChange={(event) => setVariant(event.target.value)} disabled={variants.length === 0}>
            <option value="">padrão</option>
            {variants.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="check">
        <input type="checkbox" checked={autoApprove} onChange={(event) => setAutoApprove(event.target.checked)} />
        <span>
          <strong>Autonomia total</strong>
          <small>Aprova sozinho qualquer ferramenta, inclusive shell e escrita. Use só em pasta descartável.</small>
        </span>
      </label>

        <p className="form-error" role="alert">
          {error}
        </p>
      </Modal>
      {agent ? (
        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          title={`Excluir ${agent.name}?`}
          body="A pasta e as conversas continuam no disco. O agente sai da lista e do seletor."
          confirmLabel="Excluir agente"
          onConfirm={async () => {
            await deleteAgent(agent.id)
            onClose()
          }}
        />
      ) : null}
    </>
  )
}

/* ---------- global context ---------- */

export function ContextSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { global, saveGlobal, agents, toast } = useCasual()
  const [text, setText] = useState(global)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (open) {
      setText(global)
      setSaved(false)
    }
  }, [open, global])

  async function save() {
    setBusy(true)
    try {
      await saveGlobal(text)
      setSaved(true)
      toast("Contexto global salvo", "success")
      setTimeout(() => setSaved(false), 2000)
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : String(cause), "error")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Contexto global"
      footer={
        <>
          <span className="sheet__note">{text.length} caracteres · {agents.filter((agent) => !agent.hidden).length} agentes</span>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Fechar
          </button>
          <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            {saved ? "Salvo" : "Salvar"}
          </button>
        </>
      }
    >
      <p className="sheet__note">
        Entra no contexto de <strong>todos os agentes</strong>. Use pra dizer quem você é, como gosta de ser tratado e o
        que evitar.
      </p>
      <label className="field" style={{ flex: 1 }}>
        <span className="field__label">Memória compartilhada</span>
        <textarea
          className="textarea"
          style={{ minHeight: "46vh" }}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
              event.preventDefault()
              void save()
            }
          }}
        />
      </label>
      <p className="sheet__note">
        Salvo em <code>Casual/_shared/GLOBAL.md</code>. Cada agente referencia esse arquivo no próprio <code>AGENTS.md</code>.
      </p>
    </Sheet>
  )
}

/* ---------- settings ---------- */

const THEMES: Array<{ id: Theme; name: string; dots: string[] }> = [
  { id: "paper", name: "Claro", dots: ["#f6f5f1", "#d8452a", "#181817"] },
  { id: "ink", name: "Escuro", dots: ["#111211", "#ff6b4a", "#f0f1ec"] },
]

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { theme, setTheme, size, setSize, sound, setSound, status, local, logout, activeAgent, boot } = useCasual()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Ajustes"
      footer={
        <>
          <span className="sheet__note">Casual 2.0 · sobre OpenCode</span>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Fechar
          </button>
        </>
      }
    >
      <div className="field">
        <span className="field__label">Tema</span>
        <div className="theme-cards">
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn("theme-card", theme === item.id && "active")}
              onClick={() => setTheme(item.id)}
            >
              <div className="theme-card__dots">
                {item.dots.map((dot) => (
                  <i key={dot} style={{ background: dot }} />
                ))}
              </div>
              <div className="theme-card__name">{item.name}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field__label">Tamanho da leitura</span>
        <div className="segmented">
          {(["100", "112", "125", "140"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={size === value ? "active" : ""}
              onClick={() => setSize(value)}
            >
              {value}%
            </button>
          ))}
        </div>
      </div>

      <div className="settings-row">
        <div className="settings-row__meta">
          <div className="settings-row__title">Som ao terminar</div>
          <div className="settings-row__desc">Um som curto quando a tarefa termina.</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={sound}
          aria-label="Som ao terminar"
          className="switch"
          onClick={() => setSound(!sound)}
        />
      </div>

      <div className="settings-row">
        <div className="settings-row__meta">
          <div className="settings-row__title">Conexão</div>
          <div className="settings-row__desc">
            OpenCode {status === "connected" ? "conectado" : status === "connecting" ? "conectando…" : "offline"}
            {local ? " · acesso local direto" : " · sessão autenticada"}
          </div>
        </div>
        <span className="status-pill" data-status={status}>
          <i /> {status === "connected" ? "no ar" : status === "connecting" ? "conectando" : "offline"}
        </span>
      </div>

      <div className="settings-row">
        <div className="settings-row__meta">
          <div className="settings-row__title">Pasta do agente atual</div>
          <div className="settings-row__desc" style={{ fontFamily: "var(--font-mono)", fontSize: 10.5 }}>
            {activeAgent?.directory || "—"}
          </div>
        </div>
      </div>

      <div className="settings-row">
        <div className="settings-row__meta">
          <div className="settings-row__title">Atalhos</div>
          <div className="settings-row__desc">Ctrl K pra tudo · Ctrl B pra barra · Esc fecha · Enter envia</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <button type="button" className="btn btn--ghost" onClick={() => void boot()}>
          Recarregar
        </button>
        <button type="button" className="btn btn--ghost btn--danger" onClick={() => void logout()}>
          Sair
        </button>
      </div>
      <p className="sheet__note">
        Fora deste PC, a entrada usa a senha em <code>data/password.txt</code>. O servidor está em{" "}
        <code>{window.location.host}</code>; a UI fala com o OpenCode por um proxy local.
      </p>
    </Sheet>
  )
}

/* ---------- costs ---------- */

function estimateResponse(model: ModelInfo): number {
  if (!model.cost) return 0
  return (1_000 * model.cost.input + 500 * model.cost.output) / 1_000_000
}

export function CostSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { models, messages, activeAgent, activeChat, spend, refreshQuota } = useCasual()
  const [advice, setAdvice] = useState<string | null>(null)
  const [adviceModel, setAdviceModel] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!open) return
    void refreshQuota()
    const timer = window.setInterval(() => void refreshQuota(), 5_000)
    return () => window.clearInterval(timer)
  }, [open, refreshQuota])

  const current = activeChat?.model || activeAgent?.model || null
  const rows = useMemo(() => {
    const map = new Map<string, { model?: ModelInfo; tokens: TokenUsage; cost: number }>()
    for (const message of messages) {
      if (message.role !== "assistant" || !message.tokens) continue
      const ref = message.model || current
      const model = models.find(
        (item) => item.providerID === ref?.providerID && item.modelID === (ref?.modelID || (ref as { id?: string })?.id),
      )
      const key = model ? `${model.providerID}::${model.modelID}` : "desconhecido"
      const entry =
        map.get(key) || {
          model,
          tokens: { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
          cost: 0,
        }
      entry.tokens.input += message.tokens.input || 0
      entry.tokens.output += message.tokens.output || 0
      entry.tokens.reasoning += message.tokens.reasoning || 0
      entry.tokens.cache.read += message.tokens.cache?.read || 0
      entry.tokens.cache.write += message.tokens.cache?.write || 0
      entry.cost += tokenCost(message.tokens, model?.cost)
      map.set(key, entry)
    }
    return [...map.values()].sort((a, b) => b.cost - a.cost)
  }, [messages, models, current])

  const total = rows.reduce(
    (acc, row) => {
      acc.input += row.tokens.input
      acc.output += row.tokens.output
      acc.cost += row.cost
      return acc
    },
    { input: 0, output: 0, cost: 0 },
  )

  const cheapest = useMemo(
    () =>
      [...models]
        .filter((model) => model.cost)
        .sort((a, b) => estimateResponse(a) - estimateResponse(b)),
    [models],
  )
  const summaryModels = cheapest.slice(0, 16)
  const paidModels = cheapest.filter(
    (model) => (model.cost?.input || 0) > 0 || (model.cost?.output || 0) > 0,
  )
  const tableModels = paidModels.length > 0 ? paidModels : cheapest
  const assistantCount = Math.max(1, messages.filter((message) => message.role === "assistant" && message.tokens).length)
  const avgInput = total.input > 0 ? total.input / assistantCount : 1_000
  const avgOutput = total.output > 0 ? total.output / assistantCount : 500
  const mixCost = (model: ModelInfo) =>
    (avgInput * (model.cost?.input || 0) + avgOutput * (model.cost?.output || 0)) / 1_000_000
  const priced = models.filter((model) => model.cost)
  const cheapestForMix = [...priced].sort((a, b) => mixCost(a) - mixCost(b))[0]
  const currentInfo = models.find(
    (model) => model.providerID === current?.providerID && model.modelID === current?.modelID,
  )
  const currentMixCost = currentInfo ? mixCost(currentInfo) : null
  const cheapestMixCost = cheapestForMix ? mixCost(cheapestForMix) : null
  const savings100 =
    currentMixCost !== null && cheapestMixCost !== null ? Math.max(0, currentMixCost - cheapestMixCost) * 100 : 0
  const alreadyCheapest = Boolean(
    currentInfo &&
      cheapestForMix &&
      currentInfo.providerID === cheapestForMix.providerID &&
      currentInfo.modelID === cheapestForMix.modelID,
  )

  async function askAi() {
    setBusy(true)
    setError("")
    setAdvice(null)
    const summary = [
      `Sessão: ${formatTokens(total.input)} tokens de entrada, ${formatTokens(total.output)} de saída; preço de tabela ${formatMoney(total.cost)}.`,
      `Mix médio por resposta: ${Math.round(avgInput)} in / ${Math.round(avgOutput)} out em ${assistantCount} respostas.`,
      `Modelo atual: ${currentInfo?.name || (current ? `${current.providerID}/${current.modelID}` : "não definido")} (~${formatMoney(currentMixCost || 0)}/resposta).`,
      `Mais barato para este mix: ${cheapestForMix?.name || "sem modelo"} (~${formatMoney(cheapestMixCost || 0)}/resposta).`,
      `Economia estimada: ${formatMoney(savings100)} por 100 respostas.`,
      alreadyCheapest ? "O modelo atual já é o mais barato para este mix." : "",
      `Go oficial: hoje ${formatMoney(spend?.output?.dollars?.today || 0)}, semana ${formatMoney(spend?.output?.dollars?.week || 0)}, mês ${formatMoney(spend?.output?.dollars?.month || 0)}. O Go não tem breakdown por modelo — não invente um.`,
      `Limites Go: 5h ${Math.round(spend?.output?.rolling?.percent || 0)}%, semana ${Math.round(spend?.output?.weekly?.percent || 0)}%, mês ${Math.round(spend?.output?.monthly?.percent || 0)}%.`,
      "",
      "Uso real por modelo nesta conversa (tokens e preço de tabela):",
      ...(rows.length
        ? rows.map(
            (row) =>
              `- ${row.model?.name || "desconhecido"}: ${formatTokens(row.tokens.input)} in, ${formatTokens(row.tokens.output)} out, cache ${formatTokens((row.tokens.cache?.read || 0) + (row.tokens.cache?.write || 0))}, ${formatMoney(row.cost)}.`,
          )
        : ["- sem tokens registrados nesta conversa."]),
      "",
      "Modelos (entrada/saída por 1M, preço de tabela):",
      ...summaryModels.map(
        (model) =>
          `- ${model.name}: $${(model.cost?.input ?? 0).toFixed(2)}/$${(model.cost?.output ?? 0).toFixed(2)} por 1M; ~${formatMoney(
            estimateResponse(model),
          )} por resposta de 1k+500.`,
      ),
    ]
      .filter(Boolean)
      .join("\n")

    try {
      const response = await fetch("/api/cost/advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary }),
      })
      const data = await response.json()
      if (!data.ok) throw new Error(data.error || "A IA não conseguiu analisar")
      setAdvice(data.advice)
      setAdviceModel(data.model?.name || data.model?.modelID || null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Custos"
      footer={
        <>
          <span className="sheet__note">Tabela por 1M · Go pode ser $0</span>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={() => void refreshQuota()}>
            Atualizar
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Fechar
          </button>
        </>
      }
    >
      <div className="cost-summary">
        <div>
          <span>Nesta conversa</span>
          <strong>{formatTokens(total.input + total.output)} tokens</strong>
          <small>{formatTokens(total.input)} in · {formatTokens(total.output)} out</small>
        </div>
        <div>
          <span>Preço de tabela</span>
          <strong>{formatMoney(total.cost)}</strong>
          <small>pelos tokens reais</small>
        </div>
        <div>
          <span>Go hoje</span>
          <strong>{formatMoney(spend?.output?.dollars?.today || 0)}</strong>
          <small>mês {formatMoney(spend?.output?.dollars?.month || 0)}</small>
        </div>
      </div>

      <div className="cost-verdict">
        <div className="cost-verdict__head">
          <span>Conta rápida</span>
          <strong>{savings100 > 0 ? `${formatMoney(savings100)} / 100 respostas` : "sem economia relevante"}</strong>
        </div>
        <p>
          Mix médio: <b>{Math.round(avgInput)} in · {Math.round(avgOutput)} out</b> por resposta
          {total.input || total.output ? ` (${assistantCount} respostas)` : " (estimativa 1k + 500)"}.
        </p>
        {cheapestForMix ? (
          <p>
            Mais barato para esse mix: <b>{cheapestForMix.name}</b> a{" "}
            <b>{formatMoney(cheapestMixCost || 0)}</b> por resposta.
            {alreadyCheapest ? " Você já está nele." : ""}
          </p>
        ) : null}
        {!alreadyCheapest && savings100 > 0 && savings100 < 0.01 ? (
          <p className="cost-verdict__note">
            A troca economiza centavos. O gasto real está no Go — corte chamadas e tokens antes de trocar de modelo.
          </p>
        ) : null}
        {!currentInfo ? <p className="cost-verdict__note">Escolha um modelo para comparar com o seu mix.</p> : null}
      </div>

      {rows.length > 0 ? (
        <div className="field">
          <span className="field__label">Nesta conversa</span>
          <div className="cost-table">
            <table>
              <thead>
                <tr>
                  <th>Modelo</th>
                  <th>Entrada</th>
                  <th>Saída</th>
                  <th>Custo</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.model?.modelID || "desconhecido"}>
                    <td>{row.model?.name || "desconhecido"}</td>
                    <td>{formatTokens(row.tokens.input)}</td>
                    <td>{formatTokens(row.tokens.output)}</td>
                    <td>{formatMoney(row.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="sheet__note">Nada gasto nesta conversa ainda.</p>
      )}

      <div className="field">
        <div className="cost-compare">
          <span className="field__label">Quanto custa cada modelo</span>
          <button type="button" className="btn btn--ghost cost-ai-btn" onClick={() => void askAi()} disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            {busy ? "Analisando" : "Analisar"}
          </button>
        </div>
        <div className="cost-table">
          <table>
            <thead>
              <tr>
                <th>Modelo</th>
                <th>ctx</th>
                <th>$ in</th>
                <th>$ out</th>
                <th>resposta</th>
              </tr>
            </thead>
            <tbody>
              {tableModels.map((model) => (
                <tr
                  key={`${model.providerID}:${model.modelID}`}
                  className={
                    current?.providerID === model.providerID && current?.modelID === model.modelID ? "is-selected" : ""
                  }
                >
                  <td>{model.name}</td>
                  <td>{model.context ? formatTokens(model.context) : "—"}</td>
                  <td>${(model.cost?.input ?? 0).toFixed(2)}</td>
                  <td>${(model.cost?.output ?? 0).toFixed(2)}</td>
                  <td>{formatMoney(estimateResponse(model))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <span className="field__hint">Conta: 1k de entrada + 500 de saída por resposta.</span>
      </div>

      <p className="sheet__note">A análise roda no modelo mais barato. A conta é matemática, não palpite.</p>
      {error ? <p className="form-error">{error}</p> : null}
      {advice ? (
        <div className="advice">
          <div className="advice__head">
            <strong>Sugestão</strong>
            {adviceModel ? <span>via {adviceModel}</span> : null}
          </div>
          <div className="advice__body">{advice}</div>
        </div>
      ) : null}
    </Sheet>
  )
}

/* ---------- github ---------- */

type GithubStatus = {
  installed: boolean
  connected: boolean
  login?: string
  name?: string
  avatar?: string
}

type GithubLogin = {
  status: "idle" | "pending" | "connected" | "failed"
  code?: string | null
  url?: string
  error?: string | null
  user?: { login: string; name?: string; avatar?: string } | null
}

export function GitHubSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { agents } = useCasual()
  const [status, setStatus] = useState<GithubStatus | null>(null)
  const [login, setLogin] = useState<GithubLogin | null>(null)
  const [agentId, setAgentId] = useState(agents[0]?.id || "")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [busy, setBusy] = useState(false)
  const [repo, setRepo] = useState<{ url: string; fullName: string } | null>(null)
  const [error, setError] = useState("")

  const publishAgents = agents.filter((item) => !item.hidden)
  const agent = agents.find((item) => item.id === agentId) || publishAgents[0]

  async function refreshStatus() {
    try {
      const data = await fetch("/api/github/status").then((response) => response.json())
      setStatus(data)
    } catch {
      setStatus({ installed: false, connected: false })
    }
  }

  async function refreshLogin() {
    try {
      const data = await fetch("/api/github/login/status").then((response) => response.json())
      setLogin(data)
      if (data.status === "connected") void refreshStatus()
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (!open) return
    void refreshStatus()
    void refreshLogin()
    if (!name && agent) {
      setName(`casual-${agent.id}`)
      setDescription(`Casual — ${agent.name}`)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || login?.status !== "pending") return
    const timer = setInterval(() => void refreshLogin(), 2500)
    return () => clearInterval(timer)
  }, [open, login?.status])

  async function startLogin() {
    setError("")
    try {
      const data = await fetch("/api/github/login", { method: "POST" }).then((response) => response.json())
      setLogin(data)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    }
  }

  async function createRepo() {
    if (!agent) return
    setBusy(true)
    setError("")
    setRepo(null)
    try {
      const response = await fetch("/api/github/repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agent: agent.id, name, description }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Falha ao criar o repositório")
      setRepo(data.repo)
      void refreshStatus()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  async function disconnect() {
    await fetch("/api/github/logout", { method: "POST" }).catch(() => {})
    setStatus({ installed: true, connected: false })
    setLogin({ status: "idle" })
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="GitHub"
      footer={
        <>
          <span className="sheet__note">OAuth via GitHub CLI · token no cofre do sistema</span>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Fechar
          </button>
        </>
      }
    >
      {!status ? (
        <p className="sheet__note">Verificando GitHub…</p>
      ) : !status.installed ? (
        <div className="github-card">
          <AlertTriangle />
          <div>
            <strong>GitHub CLI não encontrado</strong>
            <p>
              Instale o <code>gh</code> em <a href="https://cli.github.com">cli.github.com</a> e reabra esta aba.
            </p>
          </div>
        </div>
      ) : !status.connected ? (
        <>
          <div className="github-card">
            <span className="github-mark" aria-hidden="true">GH</span>
            <div>
              <strong>Conectar GitHub</strong>
              <p>Abre o navegador, cola o código e pronto.</p>
            </div>
          </div>
          {login?.status === "pending" ? (
            <div className="github-login">
              <div>
                <span className="field__label">Código de uso único</span>
                <button
                  type="button"
                  className="github-code"
                  onClick={() => login.code && navigator.clipboard?.writeText(login.code)}
                  title="Copiar código"
                >
                  {login.code || "…"}
                  <span className="github-code__copy">copiar</span>
                </button>
              </div>
              <p className="sheet__note">
                Abra <a href={login.url || "https://github.com/login/device"} target="_blank" rel="noreferrer">github.com/login/device</a>{" "}
                e cole o código. Esta tela atualiza sozinha.
              </p>
              <span className="github-wait"><span className="spinner" /> aguardando autorização</span>
            </div>
          ) : login?.status === "failed" ? (
            <p className="form-error">{login.error || "O login não foi concluído."}</p>
          ) : null}
          <div className="cost-actions">
            <button type="button" className="btn btn--primary" onClick={() => void startLogin()} disabled={login?.status === "pending"}>
              Entrar com GitHub
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="github-user">
            {status.avatar ? <img src={status.avatar} alt="" /> : <span className="github-mark">GH</span>}
            <div>
              <strong>@{status.login}</strong>
              <span>Conectado via GitHub CLI</span>
            </div>
            <button type="button" className="btn btn--ghost btn--danger" onClick={() => void disconnect()}>
              Desconectar
            </button>
          </div>

          <div className="field">
            <span className="field__label">Publicar a pasta de um agente</span>
            <span className="field__hint">O repositório será <strong>público</strong>. Confira os arquivos antes.</span>
          </div>
          <label className="field">
            <span className="field__label">Agente</span>
            <select
              className="select"
              value={agent?.id || ""}
              onChange={(event) => {
                const next = agents.find((item) => item.id === event.target.value)
                setAgentId(event.target.value)
                if (next) {
                  setName(`casual-${next.id}`)
                  setDescription(`Casual — ${next.name}`)
                }
              }}
            >
              {publishAgents.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Nome do repositório</span>
            <input className="input" value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Descrição</span>
            <input className="input" value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <div className="cost-actions">
            <button type="button" className="btn btn--primary" onClick={() => void createRepo()} disabled={busy || !name.trim()}>
              {busy ? <span className="spinner" /> : null}
              {busy ? "Criando e enviando…" : "Criar repositório público"}
            </button>
            <span className="sheet__note">Cria o repo e sobe a pasta do agente.</span>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          {repo ? (
            <div className="github-result">
              <strong>Repositório criado</strong>
              <a href={repo.url} target="_blank" rel="noreferrer">{repo.url}</a>
            </div>
          ) : null}
        </>
      )}
    </Sheet>
  )
}
