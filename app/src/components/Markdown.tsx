import { Children, isValidElement, useRef, useState, type ReactNode } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeHighlight from "rehype-highlight"
import { Check, Copy } from "./Glyphs"

import { cn } from "../lib"

function CopyButton({
  text,
  label = "Copiar",
  compact = false,
}: {
  text: string
  label?: string
  compact?: boolean
}) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={done ? "action-btn done" : "action-btn"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          // clipboard can be blocked
        }
      }}
      aria-label={done ? "Copiado" : label}
      title={done ? "Copiado" : label}
    >
      {done ? <Check /> : <Copy />}
      {compact ? null : done ? "Copiado" : label}
    </button>
  )
}

function Pre({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLPreElement>(null)
  const [done, setDone] = useState(false)
  const child = Children.toArray(children)[0]
  const className = isValidElement(child) ? String((child.props as { className?: string }).className || "") : ""
  const language = /language-([\w-]+)/.exec(className)?.[1] || "código"

  return (
    <div className="code-block">
      <div className="code-block__head">
        <span>{language}</span>
        <button
          type="button"
          className="code-block__copy"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(ref.current?.textContent || "")
              setDone(true)
              setTimeout(() => setDone(false), 1500)
            } catch {
              // ignore
            }
          }}
        >
          {done ? "copiado" : "copiar"}
        </button>
      </div>
      <pre ref={ref}>{children}</pre>
    </div>
  )
}

export function Markdown({ children, live }: { children: string; live?: boolean }) {
  return (
    <div className={cn("prose", live && "prose--live")}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        components={{ pre: Pre as never }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}

export { CopyButton }
