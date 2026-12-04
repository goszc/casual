import { useEffect, useRef, useState, type RefObject } from "react"
import { Check, ChevronDown, Search } from "./Glyphs"
import type { ModelInfo, ModelRef } from "../types"
import { cn } from "../lib"

export function ModelMenu({
  models,
  value,
  open,
  placement = "down",
  anchorRef,
  onSelect,
  onClose,
}: {
  models: ModelInfo[]
  value: ModelRef | null
  open: boolean
  placement?: "up" | "down"
  anchorRef?: RefObject<HTMLElement | null>
  onSelect: (model: ModelRef) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery("")
    setTimeout(() => inputRef.current?.focus(), 30)
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    function onPointer(event: PointerEvent) {
      const target = event.target as Node
      if (rootRef.current?.contains(target)) return
      if (anchorRef?.current?.contains(target)) return
      onClose()
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPointer)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPointer)
    }
  }, [open, onClose, anchorRef])

  if (!open) return null

  const filtered = models.filter(
    (model) =>
      !query.trim() ||
      model.name.toLowerCase().includes(query.toLowerCase()) ||
      model.modelID.toLowerCase().includes(query.toLowerCase()),
  )
  const providers = ["opencode-go", "opencode"]
  const other = filtered.filter((model) => !providers.includes(model.providerID))
  const groups = [...providers, ...new Set(other.map((model) => model.providerID))]

  return (
    <div
      ref={rootRef}
      className={cn("model-pop", placement === "up" ? "model-pop--up" : "model-pop--down")}
      role="dialog"
      aria-label="Escolher modelo"
    >
      <div className="model-pop__search">
          <Search />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar modelo…"
            aria-label="Buscar modelo"
          />
        </div>
        <div className="model-pop__list">
          {groups.map((provider) => {
            const list = filtered.filter((model) => model.providerID === provider)
            if (list.length === 0) return null
            return (
              <div key={provider} className="model-pop__group">
                <div className="model-pop__label">
                  {provider === "opencode-go" ? "OpenCode Go" : provider === "opencode" ? "Grátis" : provider}
                </div>
                {list.map((model) => {
                  const selected = value?.providerID === model.providerID && value?.modelID === model.modelID
                  return (
                    <div key={`${model.providerID}:${model.modelID}`} className={cn("model-row", selected && "is-selected")}>
                      <button
                        type="button"
                        className="model-row__main"
                        onClick={() => {
                          onSelect({ providerID: model.providerID, modelID: model.modelID, variant: value?.variant })
                          onClose()
                        }}
                      >
                        <span className="model-row__name">{model.name}</span>
                        <span className="model-row__meta">
                          {model.cost
                            ? `$${model.cost.input.toFixed(2)} in · $${model.cost.output.toFixed(2)} out /1M`
                            : model.context
                              ? `${Math.round(model.context / 1000)}k ctx`
                              : model.modelID}
                        </span>
                        {selected ? <Check className="model-row__check" /> : null}
                      </button>
                      {selected && model.variants.length > 0 ? (
                        <div className="variant-row" role="group" aria-label="Esforço de raciocínio">
                          {model.variants.map((variant) => (
                            <button
                              key={variant}
                              type="button"
                              className={cn("variant", value?.variant === variant && "is-active")}
                              onClick={() => {
                                onSelect({ providerID: model.providerID, modelID: model.modelID, variant })
                                onClose()
                              }}
                            >
                              {variant}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )
          })}
          {filtered.length === 0 ? <div className="palette__empty">Nenhum modelo para “{query}”.</div> : null}
        </div>
        <div className="model-pop__foot">
          <ChevronDown style={{ width: 12, height: 12 }} />
          variante define o esforço de raciocínio
        </div>
      </div>
  )
}
