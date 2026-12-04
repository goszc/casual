import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  ArrowRight,
  Bot,
  Check,
  Globe2,
  LogOut,
  MessageSquarePlus,
  MoonStar,
  Palette as PaletteIcon,
  Plus,
  Search,
  Settings,
  Sparkles,
  SunMedium,
  Trash2,
  Type,
  UserRound,
  Volume2,
  Wifi,
} from "lucide-react"
import { useCasual } from "../store"
import { cn, fuzzy, relativeTime } from "../lib"
import type { Agent, ModelRef, Theme } from "../types"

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
          <button className="icon-btn icon-btn--sm modal__close" type="button" onClick={onClose} aria-label="Fechar">
            <Plus style={{ transform: "rotate(45deg)" }} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer ? <div className="modal__foot">{footer}</div> : null}
      </div>
    </div>
  )
}

function Sheet({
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
          <button className="icon-btn icon-btn--sm" type="button" onClick={onClose} aria-label="Fechar" style={{ marginLeft: "auto" }}>
            <Plus style={{ transform: "rotate(45deg)" }} />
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
  | { kind: "action"; id: string; label: string; hint?: string; icon: ReactNode; run: () => void }
  | { kind: "agent"; id: string; label: string; hint?: string; agent: Agent; run: () => void }
  | { kind: "chat"; id: string; label: string; hint?: string; run: () => void }

export function CommandPalette({
  open,
  onClose,
  onNewChat,
  onOpenContext,
  onOpenSettings,
  onEditAgent,
}: {
  open: boolean
  onClose: () => void
  onNewChat: () => void
  onOpenContext: () => void
  onOpenSettings: () => void
  onEditAgent: (id: string | null) => void
}) {
  const { agents, chats, selectAgent, openChat, setTheme, theme, activeAgent } = useCasual()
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
    { kind: "action", id: "new", label: "Novo chat", hint: "Ctrl K", icon: <MessageSquarePlus />, run: onNewChat },
    { kind: "action", id: "context", label: "Contexto global", hint: "todos os agentes", icon: <Globe2 />, run: onOpenContext },
    { kind: "action", id: "settings", label: "Ajustes", icon: <Settings />, run: onOpenSettings },
    { kind: "action", id: "agent-new", label: "Criar agente", icon: <Plus />, run: () => onEditAgent(null) },
    {
      kind: "action",
      id: "theme",
      label: theme === "paper" ? "Tema escuro" : "Tema claro",
      icon: theme === "paper" ? <MoonStar /> : <SunMedium />,
      run: () => setTheme(theme === "paper" ? "ink" : theme === "ink" ? "amethyst" : "paper"),
    },
  ]

  const items: PaletteItem[] = [
    ...actions,
    ...agents.map<PaletteItem>((agent) => ({
      kind: "agent",
      id: `agent:${agent.id}`,
      label: agent.name,
      hint: agent.id === activeAgent?.id ? "atual" : agent.model?.modelID,
      agent,
      run: () => void selectAgent(agent.id, { openLatest: true }),
    })),
    ...chats.map<PaletteItem>((chat) => ({
      kind: "chat",
      id: `chat:${chat.id}`,
      label: chat.title,
      hint: relativeTime(chat.updated),
      run: () => void openChat(chat.id),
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
          <Search />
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
                Começar um chat novo <ArrowRight />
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
                      {item.kind === "agent" ? (
                        <span className="avatar" style={{ ["--agent-color" as string]: item.agent.color }} aria-hidden="true">
                          {item.agent.emoji}
                        </span>
                      ) : item.kind === "chat" ? (
                        <MessageSquarePlus />
                      ) : (
                        item.icon
                      )}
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

const PRESETS: Array<{ label: string; name: string; emoji: string; color: string; persona: string }> = [
  {
    label: "Luna",
    name: "Luna",
    emoji: "🌙",
    color: "#B23A18",
    persona:
      "Você é a Luna, uma assistente pessoal casual e afiada.\nFale como uma amiga inteligente: direta, calorosa, com humor seco e sem formalidade de empresa.\nVocê pode executar ações de verdade quando isso ajudar.\nPrefira respostas curtas; aprofunde quando o assunto pedir.\nNunca finja ter executado algo: se não executou, diga.",
  },
  {
    label: "Grok",
    name: "Grok",
    emoji: "⚡",
    color: "#2C6B4F",
    persona:
      "Você é o Grok: espirituoso, irreverente e curioso.\nResponda com opinião, humor e zero bajulação. Pode desafiar o usuário quando ele estiver errado, sem crueldade.\nExplique tecnologia em linguagem simples, com analogias quando ajudar.\nVocê executa ações de verdade quando fizer sentido; não narre o óbvio.",
  },
  {
    label: "Estúdio",
    name: "Estúdio",
    emoji: "🎬",
    color: "#3B5B8C",
    persona:
      "Você é o Estúdio, assistente de criação de conteúdo.\nFoco: vídeo (ffmpeg, three.js, Remotion), clipes, publicação e modding.\nAntes de gastar créditos de serviços pagos, avise o custo e peça confirmação.\nVerifique se as ferramentas existem antes de usar.\nEntregue passos numerados e comandos prontos para copiar.",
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

  useEffect(() => {
    if (!open) return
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
    <Modal
      open={open}
      onClose={onClose}
      title={agent ? `Editar ${agent.name}` : "Novo agente"}
      footer={
        <>
          {agent ? (
            <button
              type="button"
              className="btn btn--ghost btn--danger"
              onClick={async () => {
                if (!window.confirm(`Excluir ${agent.name}? A pasta e as conversas continuam no disco.`)) return
                await deleteAgent(agent.id)
                onClose()
              }}
            >
              <Trash2 /> Excluir
            </button>
          ) : null}
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={busy}>
            {busy ? <span className="spinner" /> : <Check />}
            Salvar
          </button>
        </>
      }
    >
      {!agent ? (
        <div className="field">
          <span className="field__label">Começar de um preset</span>
          <div className="preset-row">
            {PRESETS.map((preset) => (
              <button key={preset.label} type="button" className="preset" onClick={() => applyPreset(preset)}>
                {preset.emoji} {preset.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 84px", gap: 12 }}>
        <label className="field">
          <span className="field__label">Nome</span>
          <input
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Luna, Grok, Estúdio…"
            maxLength={40}
            autoFocus
          />
        </label>
        <label className="field">
          <span className="field__label">Emoji</span>
          <input className="input" value={emoji} onChange={(event) => setEmoji(event.target.value)} maxLength={8} />
        </label>
      </div>

      <div className="field">
        <span className="field__label">Cor</span>
        <div className="swatches">
          {["#B23A18", "#2C6B4F", "#3B5B8C", "#6B4E71", "#7A5C2E", "#A24BFE", "#C2417A"].map((value) => (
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
          <span className="sheet__note">{text.length} caracteres · {agents.length} agentes</span>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Fechar
          </button>
          <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={busy}>
            {busy ? <span className="spinner" /> : saved ? <Check /> : <Globe2 />}
            {saved ? "Salvo" : "Salvar"}
          </button>
        </>
      }
    >
      <p className="sheet__note">
        Tudo aqui entra no contexto de <strong>todos os agentes</strong>, em todas as conversas. É o lugar para quem você
        é, como gosta de ser tratado e o que evitar.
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
  { id: "paper", name: "Papel", dots: ["#f6f1e8", "#b23a18", "#1b1915"] },
  { id: "ink", name: "Tinta", dots: ["#131210", "#f0653c", "#ede6d9"] },
  { id: "amethyst", name: "Ametista", dots: ["#121016", "#a24bfe", "#ece8f2"] },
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
        <span className="field__label">
          <Type style={{ width: 13, height: 13, display: "inline", verticalAlign: "-2px" }} /> Tamanho da leitura
        </span>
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
        <Volume2 style={{ width: 17, height: 17, color: "var(--faint)" }} />
        <div className="settings-row__meta">
          <div className="settings-row__title">Som ao terminar</div>
          <div className="settings-row__desc">Um chime curto quando a execução acaba.</div>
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
        <Wifi style={{ width: 17, height: 17, color: "var(--faint)" }} />
        <div className="settings-row__meta">
          <div className="settings-row__title">Conexão</div>
          <div className="settings-row__desc">
            OpenCode {status === "connected" ? "conectado" : status === "connecting" ? "conectando…" : "offline"}
            {local ? " · acesso local direto" : " · sessão autenticada"}
          </div>
        </div>
        <span className="status-pill" data-status={status}>
          <i /> {status}
        </span>
      </div>

      <div className="settings-row">
        <UserRound style={{ width: 17, height: 17, color: "var(--faint)" }} />
        <div className="settings-row__meta">
          <div className="settings-row__title">Pasta do agente atual</div>
          <div className="settings-row__desc" style={{ fontFamily: "var(--font-mono)", fontSize: 10.5 }}>
            {activeAgent?.directory || "—"}
          </div>
        </div>
      </div>

      <div className="settings-row">
        <PaletteIcon style={{ width: 17, height: 17, color: "var(--faint)" }} />
        <div className="settings-row__meta">
          <div className="settings-row__title">Atalhos</div>
          <div className="settings-row__desc">Ctrl K busca · Ctrl B menu · Esc fecha · Enter envia</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <button type="button" className="btn btn--ghost" onClick={() => void boot()}>
          <Sparkles /> Recarregar
        </button>
        <button type="button" className="btn btn--ghost btn--danger" onClick={() => void logout()}>
          <LogOut /> Sair
        </button>
      </div>
      <p className="sheet__note">
        Fora deste PC, a entrada usa a senha em <code>data/password.txt</code>. O servidor está em{" "}
        <code>localhost:8787</code>; a UI fala com o OpenCode por um proxy local.
      </p>
    </Sheet>
  )
}
