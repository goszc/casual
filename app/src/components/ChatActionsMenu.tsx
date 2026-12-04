import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react"
import { Archive, InboxArrowUp, Pencil, Trash2 } from "./Glyphs"
import { useCasual } from "../store"
import type { Chat } from "../types"

export type ChatMenuAnchor = {
  chat: Chat
  x: number
  y: number
  trigger: HTMLElement | null
}

/**
 * Pointer/overflow-safe menu for a chat row. It lives in a fixed layer so the
 * sidebar scroll area never clips it, and returns focus to the trigger on Esc.
 */
export function ChatActionsMenu({
  anchor,
  onClose,
  onArchived,
}: {
  anchor: ChatMenuAnchor
  onClose: (restoreFocus?: boolean) => void
  onArchived?: () => void
}) {
  const { archiveChat, deleteChat, renameChat, toast } = useCasual()
  const menuRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ left: anchor.x, top: anchor.y })

  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!menu) return
    const margin = 8
    const rect = menu.getBoundingClientRect()
    setPosition({
      left: Math.max(margin, Math.min(anchor.x, window.innerWidth - rect.width - margin)),
      top: Math.max(margin, Math.min(anchor.y, window.innerHeight - rect.height - margin)),
    })
    menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true })
  }, [anchor.x, anchor.y])

  useEffect(() => {
    function onPointer(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) onClose(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      event.preventDefault()
      event.stopPropagation()
      onClose(true)
    }
    function onScroll() {
      onClose(false)
    }
    document.addEventListener("pointerdown", onPointer, true)
    document.addEventListener("keydown", onKey, true)
    window.addEventListener("scroll", onScroll, true)
    window.addEventListener("resize", onScroll)
    return () => {
      document.removeEventListener("pointerdown", onPointer, true)
      document.removeEventListener("keydown", onKey, true)
      window.removeEventListener("scroll", onScroll, true)
      window.removeEventListener("resize", onScroll)
    }
  }, [onClose])

  function fail(error: unknown) {
    toast(error instanceof Error ? error.message : String(error), "error")
  }

  function rename() {
    const chat = anchor.chat
    onClose(true)
    window.setTimeout(() => {
      const title = window.prompt("Novo nome da conversa", chat.title)
      if (!title?.trim()) return
      void renameChat(chat.id, title.trim()).catch(fail)
    }, 0)
  }

  function toggleArchive() {
    const chat = anchor.chat
    const next = !chat.archived
    onClose(true)
    void archiveChat(chat.id, next)
      .then(() => {
        if (next) onArchived?.()
        toast(next ? "Conversa arquivada" : "Conversa desarquivada", "success")
      })
      .catch(fail)
  }

  function remove() {
    const chat = anchor.chat
    onClose(true)
    window.setTimeout(() => {
      if (!window.confirm(`Apagar "${chat.title}"? Não há como desfazer.`)) return
      void deleteChat(chat.id)
        .then(() => toast("Conversa apagada", "success"))
        .catch(fail)
    }, 0)
  }

  function moveFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    if (items.length === 0) return
    const current = items.indexOf(document.activeElement as HTMLElement)
    if (event.key === "ArrowDown") {
      event.preventDefault()
      items[(current + 1) % items.length]?.focus()
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      items[(current - 1 + items.length) % items.length]?.focus()
    } else if (event.key === "Home") {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === "End") {
      event.preventDefault()
      items[items.length - 1]?.focus()
    } else if (event.key === "Tab") {
      onClose(true)
    }
  }

  return (
    <div
      ref={menuRef}
      className="chat-menu chat-menu--pointer"
      role="menu"
      aria-label={`Ações de ${anchor.chat.title}`}
      style={{ left: position.left, top: position.top }}
      onKeyDown={moveFocus}
      onContextMenu={(event) => event.preventDefault()}
    >
      <button type="button" role="menuitem" tabIndex={-1} onClick={rename}>
        <Pencil /> Renomear
      </button>
      <button type="button" role="menuitem" tabIndex={-1} onClick={toggleArchive}>
        {anchor.chat.archived ? <InboxArrowUp /> : <Archive />}
        {anchor.chat.archived ? "Desarquivar" : "Arquivar"}
      </button>
      <button type="button" role="menuitem" tabIndex={-1} className="danger" onClick={remove}>
        <Trash2 /> Excluir
      </button>
    </div>
  )
}
