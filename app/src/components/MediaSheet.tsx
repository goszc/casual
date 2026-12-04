import { useMemo, useState } from "react"
import { ArrowRight, Check, Copy, ImageIcon, Sparkles, VideoIcon, Wand } from "./Glyphs"
import { Sheet } from "./Dialogs"
import {
  IMAGE_PRESETS,
  IMAGE_VARIATIONS,
  MEDIA_ASPECTS,
  VIDEO_PRESETS,
  VIDEO_SECONDS,
  buildMediaPrompt,
  presetsFor,
  type MediaKind,
} from "../media"

export function MediaSheet({
  open,
  onClose,
  onUse,
}: {
  open: boolean
  onClose: () => void
  onUse: (prompt: string) => void
}) {
  const [kind, setKind] = useState<MediaKind>("image")
  const [presetId, setPresetId] = useState(IMAGE_PRESETS[0].id)
  const [subject, setSubject] = useState("")
  const [aspect, setAspect] = useState(IMAGE_PRESETS[0].aspect)
  const [variations, setVariations] = useState(1)
  const [seconds, setSeconds] = useState(5)
  const [economy, setEconomy] = useState(true)
  const [copied, setCopied] = useState(false)

  const presets = presetsFor(kind)
  const preset = presets.find((item) => item.id === presetId) || presets[0]
  const prompt = useMemo(
    () =>
      buildMediaPrompt({
        kind,
        preset,
        subject,
        aspect,
        variations,
        seconds,
        economy,
      }),
    [kind, preset, subject, aspect, variations, seconds, economy],
  )

  function switchKind(next: MediaKind) {
    const first = presetsFor(next)[0]
    setKind(next)
    setPresetId(first.id)
    setAspect(first.aspect)
  }

  function pickPreset(id: string) {
    const next = presets.find((item) => item.id === id)
    if (!next) return
    setPresetId(id)
    setAspect(next.aspect)
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // clipboard can be blocked
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Mídia"
      footer={
        <>
          <span className="sheet__note">Orça antes; só gasta com seu OK.</span>
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={() => void copyPrompt()}>
            {copied ? <Check /> : <Copy />}
            {copied ? "Copiado" : "Copiar"}
          </button>
          <button
            type="button"
            className="btn btn--primary media-use"
            disabled={!subject.trim()}
            onClick={() => {
              onUse(prompt)
              onClose()
            }}
          >
            Usar no chat <ArrowRight />
          </button>
        </>
      }
    >
      <div className="media-tabs">
        <button
          type="button"
          className={kind === "image" ? "active" : ""}
          onClick={() => switchKind("image")}
        >
          <ImageIcon /> Imagem
        </button>
        <button
          type="button"
          className={kind === "video" ? "active" : ""}
          onClick={() => switchKind("video")}
        >
          <VideoIcon /> Vídeo
        </button>
      </div>

      <div className="media-intro">
        <Wand />
        <p>
          Receita pronta para o <strong>Real Oficial</strong> via MCP. Você descreve a cena; o agente monta o
          orçamento, mostra os créditos e espera sua confirmação.
        </p>
      </div>

      <div className="field">
        <span className="field__label">Ponto de partida</span>
        <div className="media-presets">
          {presets.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === presetId ? "media-preset active" : "media-preset"}
              onClick={() => pickPreset(item.id)}
            >
              <strong>{item.label}</strong>
              <span>{item.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span className="field__label">O que você quer ver</span>
        <textarea
          className="textarea media-subject"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder={
            kind === "image"
              ? "Ex.: uma raposa barista de avental verde fazendo latte art num café aconchegante."
              : "Ex.: uma jovem de capa de chuva amarela toca violão numa rua com neon e chuva."
          }
        />
        <span className="field__hint">
          {preset.requiresReference
            ? "Este preset precisa de um vídeo de referência anexado no chat."
            : "Seja concreto: sujeito, ação, lugar, luz e o que evitar."}
        </span>
      </label>

      <div className="media-options">
        <label className="field">
          <span className="field__label">Formato</span>
          <select className="select" value={aspect} onChange={(event) => setAspect(event.target.value)}>
            {MEDIA_ASPECTS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        {kind === "image" ? (
          <label className="field">
            <span className="field__label">Variações</span>
            <select
              className="select"
              value={variations}
              onChange={(event) => setVariations(Number(event.target.value))}
            >
              {IMAGE_VARIATIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="field">
            <span className="field__label">Duração</span>
            <select className="select" value={seconds} onChange={(event) => setSeconds(Number(event.target.value))}>
              {VIDEO_SECONDS.map((value) => (
                <option key={value} value={value}>
                  {value}s
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="check media-economy">
          <input type="checkbox" checked={economy} onChange={(event) => setEconomy(event.target.checked)} />
          <span>
            <strong>Modo econômico</strong>
            <small>Começa pelo modelo mais barato.</small>
          </span>
        </label>
      </div>

      <div className="field">
        <span className="field__label">Prompt que vai para o agente</span>
        <pre className="media-prompt">{prompt}</pre>
      </div>

      <p className="media-note">
        <Sparkles /> Primeira vez? O MCP do Real Oficial pede um login único no OpenCode. Depois disso o
        fluxo é orçar → confirmar → gerar.
      </p>
    </Sheet>
  )
}
