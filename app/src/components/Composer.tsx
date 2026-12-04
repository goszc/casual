import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent } from "react"
import { ArrowUp, Chip, ImageIcon, Mic, Paperclip, Square, X } from "./Glyphs"
import { useCasual, type AttachmentInput } from "../store"
import { cn, formatMoney, formatTokens } from "../lib"
import { ModelMenu } from "./ModelMenu"

type LocalAttachment = AttachmentInput & { id: string; size: number; preview?: string; displayName?: string }

const MAX_FILES = 3
const MAX_SIZE = 15 * 1024 * 1024

export function Composer({
  seed,
  onOpenMedia,
}: {
  seed: { text: string; id: number } | null
  onOpenMedia: () => void
}) {
  const {
    activeAgent,
    activeChat,
    models,
    running,
    send,
    stop,
    setModel,
    toast,
    spend,
  } = useCasual()
  const [text, setText] = useState("")
  const [attachments, setAttachments] = useState<LocalAttachment[]>([])
  const [dragging, setDragging] = useState(false)
  const [listening, setListening] = useState(false)
  const [modelsOpen, setModelsOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const modelAnchor = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<unknown>(null)

  const model = activeChat?.model || activeAgent?.model || null
  const modelName = model
    ? models.find((item) => item.providerID === model.providerID && item.modelID === model.modelID)?.name || model.modelID
    : "Modelo"

  useEffect(() => {
    const area = textareaRef.current
    if (!area) return
    area.style.height = "auto"
    area.style.height = Math.min(area.scrollHeight, 200) + "px"
  }, [text])

  useEffect(() => {
    if (!seed) return
    setText(seed.text)
    requestAnimationFrame(() => textareaRef.current?.focus())
  }, [seed])

  async function addFiles(files: FileList | File[]) {
    const list = Array.from(files)
    const room = MAX_FILES - attachments.length
    if (room <= 0) return toast(`Máximo de ${MAX_FILES} anexos`, "error")
    const added: LocalAttachment[] = []
    for (const file of list.slice(0, room)) {
      if (file.size > MAX_SIZE) {
        toast(`${file.name} passa de 15 MB`, "error")
        continue
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ""))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
      }).catch(() => "")
      if (!dataUrl) continue
      let name = file.name
      let uri = dataUrl
      let displayName = file.name
      let mime = file.type || "application/octet-stream"
      try {
        const response = await fetch(`/api/attachments?agent=${encodeURIComponent(activeAgent?.id || "")}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, mime, dataUrl }),
        })
        if (response.ok) {
          const saved = await response.json()
          name = saved.name
          uri = saved.uri
          displayName = saved.displayName || file.name
          mime = saved.mime || mime
        }
      } catch {
        // fallback: the prompt route materializes the data URL
      }
      added.push({
        id: `${Date.now()}-${file.name}`,
        name,
        displayName,
        mime,
        uri,
        size: file.size,
        preview: file.type.startsWith("image/") ? dataUrl : undefined,
      })
    }
    if (added.length === 0) return
    setAttachments((prev) => [...prev, ...added])
    setText((prev) => {
      let next = prev
      for (const file of added) {
        const token = `@${file.name}`
        if (!next.includes(token)) next = next ? `${next} ${token}` : token
      }
      return next
    })
  }

  async function submitMessage() {
    if (!text.trim() && attachments.length === 0) return
    let finalText = text
    const files = attachments.map((file) => {
      const token = `@${file.name}`
      let start = finalText.indexOf(token)
      if (start < 0) {
        finalText = finalText ? `${finalText} ${token}` : token
        start = finalText.length - token.length
      }
      return {
        name: file.name,
        mime: file.mime,
        uri: file.uri,
        mention: { start, end: start + token.length, text: token },
      }
    })
    setText("")
    setAttachments([])
    await send(finalText, files)
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (running) {
      void stop()
      return
    }
    void submitMessage()
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void submitMessage()
    }
  }

  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.clipboardData.files || [])
    if (files.length > 0) {
      event.preventDefault()
      void addFiles(files)
    }
  }

  function onDrop(event: DragEvent<HTMLFormElement>) {
    event.preventDefault()
    setDragging(false)
    if (event.dataTransfer.files?.length) void addFiles(event.dataTransfer.files)
  }

  function toggleMic() {
    const SR = (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
      .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition
    if (!SR) {
      toast("Ditado por voz não está disponível neste navegador", "error")
      return
    }
    if (listening) {
      ;(recognitionRef.current as { stop?: () => void } | null)?.stop?.()
      setListening(false)
      return
    }
    const recognition = new SR() as {
      lang: string
      interimResults: boolean
      continuous: boolean
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
      onend: () => void
      onerror: () => void
      start: () => void
      stop: () => void
    }
    recognition.lang = "pt-BR"
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onresult = (event) => {
      const transcript = Array.from({ length: event.results.length })
        .map((_, index) => event.results[index][0].transcript)
        .join(" ")
      setText((prev) => (prev ? prev + " " : "") + transcript)
    }
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognition.start()
    recognitionRef.current = recognition
    setListening(true)
  }

  const canSend = !!text.trim() || attachments.length > 0
  const disabled = !running && !canSend
  const plain = activeAgent?.kind === "chat"
  const spentToday = spend?.output?.ok ? spend.output.dollars?.today : undefined
  const draftTokens = text.trim() ? Math.max(1, Math.ceil(text.trim().length / 4)) : 0
  const hint = running
    ? "Enter enfileira · botão para parar"
    : [
        draftTokens ? `~${formatTokens(draftTokens)} tok` : "",
        spentToday !== undefined
          ? `${formatMoney(spentToday)} hoje`
          : activeChat?.cost
            ? formatMoney(activeChat.cost)
            : "Go",
        "Enter envia",
      ]
        .filter(Boolean)
        .join(" · ")

  return (
    <div className="composer-wrap">
      <form
        className={cn("composer")}
        data-drag={dragging || undefined}
        onSubmit={onSubmit}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {dragging ? (
          <div className="composer__drop" aria-hidden="true">
            <Paperclip /> Solte para anexar
          </div>
        ) : null}
        {attachments.length > 0 ? (
          <div className="composer__attachments">
            {attachments.map((file) => (
              <div className="attachment" key={file.id}>
                {file.preview ? <img src={file.preview} alt="" /> : <Paperclip style={{ width: 18, height: 18 }} />}
                <div className="attachment__meta">
                  <div className="attachment__name">{file.displayName || file.name}</div>
                  <div className="attachment__size">{(file.size / 1024).toFixed(0)} KB</div>
                </div>
                <button
                  type="button"
                  className="attachment__remove"
                  aria-label={`Remover ${file.name}`}
                  onClick={() => {
                    setAttachments((prev) => prev.filter((item) => item.id !== file.id))
                    setText((prev) =>
                      prev
                        .replace(`@${file.name}`, "")
                        .replace(/[ \t]{2,}/g, " ")
                        .replace(/^\s+|\s+$/g, ""),
                    )
                  }}
                >
                  <X />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <textarea
          ref={textareaRef}
          className="composer__input"
          rows={1}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          placeholder={
            running
              ? plain
                ? "Chat em andamento — Enter enfileira"
                : `${activeAgent?.name || "A agente"} tá na tarefa — Enter enfileira`
              : plain
                ? "Escreva uma mensagem…"
                : `Manda pra ${activeAgent?.name || "a agente"}…`
          }
          aria-label="Mensagem"
          spellCheck
        />

        <div className="composer__foot">
          <div className="composer__tools">
            <input
              ref={fileRef}
              type="file"
              multiple
              hidden
              onChange={(event) => {
                if (event.target.files) void addFiles(event.target.files)
                event.target.value = ""
              }}
            />
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              aria-label="Mídia: gerar imagem ou vídeo"
              title="Mídia: gerar imagem ou vídeo"
              onClick={onOpenMedia}
            >
              <ImageIcon />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              aria-label="Anexar arquivo"
              onClick={() => fileRef.current?.click()}
            >
              <Paperclip />
            </button>
            <button
              type="button"
              className={cn("icon-btn icon-btn--sm", listening && "recording")}
              aria-label={listening ? "Parar ditado" : "Ditar por voz"}
              aria-pressed={listening}
              onClick={toggleMic}
            >
              <Mic />
            </button>
            <div style={{ position: "relative" }} ref={modelAnchor}>
              <button
                type="button"
                className="model-btn"
                aria-haspopup="dialog"
                aria-expanded={modelsOpen}
                onClick={() => setModelsOpen((value) => !value)}
              >
                <Chip />
                <span className="model-btn__name">{modelName}</span>
                {model?.variant ? <span className="model-btn__variant">{model.variant}</span> : null}
              </button>
              <ModelMenu
                models={models}
                value={model}
                open={modelsOpen}
                placement="up"
                anchorRef={modelAnchor}
                onSelect={(next) => void setModel(next)}
                onClose={() => setModelsOpen(false)}
              />
            </div>
          </div>

          <span className="composer__hint">{hint}</span>

          {running ? (
            <button type="submit" className="stop-btn" aria-label="Parar geração">
              <Square />
            </button>
          ) : (
            <button type="submit" className="send-btn" aria-label="Enviar mensagem" disabled={disabled}>
              <ArrowUp />
            </button>
          )}
        </div>
      </form>
      <p className="composer__disclaimer">
        {plain
          ? "Conversa direta, com o contexto global. Você aprova o que for sensível."
          : `${activeAgent?.name || "A agente"} mexe nos arquivos da pasta do agente. Você aprova o que for sensível.`}
      </p>
    </div>
  )
}
