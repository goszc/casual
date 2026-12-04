import type { ReactNode, SVGProps } from "react"

/**
 * Casual's hand-set icon family.
 * One 24px grid, 1.8px ink stroke, round terminals and a few deliberate
 * "printer's marks" (offset dots, clipped corners) so the set does not read
 * like a generic icon library.
 */
export type GlyphName =
  | "mark"
  | "spark"
  | "chat"
  | "chat-plus"
  | "message"
  | "search"
  | "plus"
  | "close"
  | "edit"
  | "menu"
  | "more"
  | "panel"
  | "moon"
  | "sun"
  | "gem"
  | "coins"
  | "branch"
  | "sliders"
  | "globe"
  | "attach"
  | "mic"
  | "send"
  | "stop"
  | "copy"
  | "check"
  | "check-circle"
  | "x-circle"
  | "chevron"
  | "chevron-down"
  | "arrow-up"
  | "arrow-down"
  | "arrow-right"
  | "arrow-up-right"
  | "shield"
  | "shield-check"
  | "shield-alert"
  | "folder"
  | "folder-open"
  | "file"
  | "bolt"
  | "command"
  | "calendar"
  | "wifi"
  | "wifi-off"
  | "list-tree"
  | "activity"
  | "external"
  | "download"
  | "trash"
  | "refresh"
  | "alert"
  | "logout"
  | "bot"
  | "palette"
  | "type"
  | "user"
  | "volume"
  | "compass"
  | "cap"
  | "pen-line"
  | "wrench"
  | "film"

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

const glyphs: Record<GlyphName, ReactNode> = {
  mark: (
    <>
      <path d="M18.6 7.2A7.4 7.4 0 1 0 18.6 16.8" />
      <circle cx="19.3" cy="12" r="1.15" fill="currentColor" stroke="none" />
    </>
  ),
  spark: (
    <>
      <path d="M12 2.8c.7 5 4.2 8.5 9.2 9.2-5 .7-8.5 4.2-9.2 9.2-.7-5-4.2-8.5-9.2-9.2 5-.7 8.5-4.2 9.2-9.2Z" />
      <circle cx="18.9" cy="5.1" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  chat: (
    <>
      <path d="M5.5 4.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7.2l-4.8 3.3v-3.3h-1a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" />
      <path d="M8.5 9.5h7M8.5 13h4.5" />
    </>
  ),
  "chat-plus": (
    <>
      <path d="M5.5 4.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7.2l-4.8 3.3v-3.3h-1a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" />
      <path d="M12 8.2v4.6M9.7 10.5h4.6" />
    </>
  ),
  message: (
    <path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4.5 3v-3h-.5a2 2 0 0 1-2-2v-8Z" />
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="5.8" />
      <path d="m15 15 5 5" />
      <circle cx="20" cy="20" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  edit: (
    <>
      <path d="m14.2 4.8 5 5L9.5 19.5l-6 1.5 1.5-6L14.2 4.8Z" />
      <path d="m12.8 6.2 5 5" />
    </>
  ),
  menu: <path d="M4 7.5h16M4 12h11M4 16.5h14" />,
  more: (
    <>
      <circle cx="6" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  panel: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.2" />
      <path d="M14.5 5v14" />
      <circle cx="17.5" cy="9.5" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  moon: (
    <>
      <path d="M19.2 14.7A8 8 0 0 1 9.3 4.8a7.9 7.9 0 1 0 9.9 9.9Z" />
      <circle cx="18.6" cy="5.6" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
    </>
  ),
  gem: (
    <>
      <path d="M7.5 4h9L21 9.5 12 20 3 9.5 7.5 4Z" />
      <path d="M3 9.5h18M9 4l3 5.5L15 4M12 9.5V20" />
    </>
  ),
  coins: (
    <>
      <ellipse cx="12" cy="7" rx="7.5" ry="3.2" />
      <path d="M4.5 7v9.5c0 1.8 3.4 3.2 7.5 3.2s7.5-1.4 7.5-3.2V7" />
      <path d="M4.5 11.8c0 1.8 3.4 3.2 7.5 3.2s7.5-1.4 7.5-3.2" />
    </>
  ),
  branch: (
    <>
      <circle cx="6" cy="6" r="2.2" />
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="9" r="2.2" />
      <path d="M6 8.2v7.6M6 12.5c0-3.2 2.4-5.8 5.6-5.8H16" />
    </>
  ),
  sliders: (
    <>
      <path d="M3.5 7h17M3.5 12h17M3.5 17h17" />
      <circle cx="9" cy="7" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="16" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="11" cy="17" r="1.7" fill="currentColor" stroke="none" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4c3.2 2.8 3.2 13.2 0 16M4 12h16" />
      <circle cx="17" cy="7.5" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  attach: (
    <>
      <path d="m8.2 12.6 6.4-6.4a3.1 3.1 0 0 1 4.4 4.4l-8.4 8.4a4.6 4.6 0 0 1-6.5-6.5l7.6-7.6" />
      <path d="m7 14 6.4-6.4" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5M9 20.5h6" />
    </>
  ),
  send: (
    <>
      <path d="M20.5 4.2 3.8 11.1l6.7 2.4 2.4 6.7 7.6-16Z" />
      <path d="m10.5 13.5 10-9.3" />
    </>
  ),
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2.2" />,
  copy: (
    <>
      <path d="M9 4.5h7l4 4v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z" />
      <path d="M16 4.5v4h4M5 9.5v10a2 2 0 0 0 2 2h8" />
    </>
  ),
  check: <path d="m4.5 12.5 4.6 4.6L19.5 6.8" />,
  "check-circle": (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="m8.2 12.2 2.6 2.6 5-5.2" />
    </>
  ),
  "x-circle": (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
  chevron: <path d="m9 5.5 6.5 6.5L9 18.5" />,
  "chevron-down": <path d="m5.5 9 6.5 6.5L18.5 9" />,
  "arrow-up": <path d="M12 20V4M5.5 10.5 12 4l6.5 6.5" />,
  "arrow-down": <path d="M12 4v16M5.5 13.5 12 20l6.5-6.5" />,
  "arrow-right": <path d="M4 12h16M14 6l6 6-6 6" />,
  "arrow-up-right": <path d="M6.5 17.5 17.5 6.5M9 6.5h8.5V15" />,
  shield: <path d="M12 3.5 19 6v5.4c0 4.2-2.8 7.4-7 9.1-4.2-1.7-7-4.9-7-9.1V6l7-2.5Z" />,
  "shield-check": (
    <>
      <path d="M12 3.5 19 6v5.4c0 4.2-2.8 7.4-7 9.1-4.2-1.7-7-4.9-7-9.1V6l7-2.5Z" />
      <path d="m8.7 11.8 2.3 2.3 4.4-4.6" />
    </>
  ),
  "shield-alert": (
    <>
      <path d="M12 3.5 19 6v5.4c0 4.2-2.8 7.4-7 9.1-4.2-1.7-7-4.9-7-9.1V6l7-2.5Z" />
      <path d="M12 8.5v4" />
      <circle cx="12" cy="15.3" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  folder: (
    <>
      <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z" />
      <path d="M3.5 10.5h17" />
    </>
  ),
  "folder-open": (
    <>
      <path d="M3.5 8V6.8a2 2 0 0 1 2-2h4l2 2h6.5a2 2 0 0 1 2 2v1.7" />
      <path d="M4.2 10.5h16l-2 8.2H6.2l-2-8.2Z" />
    </>
  ),
  file: (
    <>
      <path d="M6 3.5h7l5 5v12H6z" />
      <path d="M13 3.5v5h5M9 13h6M9 16.5h4" />
    </>
  ),
  bolt: <path d="M13.8 2.5 5.2 13.2h5.1l-1 8.3 8.5-10.7h-5l.9-8.3Z" />,
  command: (
    <>
      <path d="M9 9h6v6H9z" />
      <path d="M9 9H6.8a2.8 2.8 0 1 1 2.8-2.8V9ZM15 9h2.2a2.8 2.8 0 1 0-2.8-2.8V9ZM9 15H6.8a2.8 2.8 0 1 0 2.8 2.8V15ZM15 15h2.2a2.8 2.8 0 1 1-2.8 2.8V15Z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 9.5h17" />
      <circle cx="12" cy="14.5" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  wifi: (
    <>
      <path d="M3 9.5a13 13 0 0 1 18 0M6.8 13.2a7.5 7.5 0 0 1 10.4 0" />
      <circle cx="12" cy="18" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  "wifi-off": (
    <>
      <path d="M3 3l18 18M8.5 8.7A11 11 0 0 1 21 9.5M3 9.5a11 11 0 0 1 3.2-1.4M6.8 13.2a7 7 0 0 1 3-1M17.2 13.2a7 7 0 0 0-1.7-.9" />
      <circle cx="12" cy="18" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  "list-tree": (
    <>
      <path d="M6 4v16M6 8.5h5a2 2 0 0 1 2 2v1M6 15.5h5a2 2 0 0 0 2-2v-1" />
      <circle cx="17" cy="11.5" r="1.5" />
      <circle cx="17" cy="15.5" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  activity: <path d="M3 12h4l2.2-6 4.2 12 2.4-6H21" />,
  external: (
    <>
      <path d="M13 4.5h6.5V11M19.5 4.5 11 13" />
      <path d="M18 14v4.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2H10" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12M6.5 10.5 12 16l5.5-5.5" />
      <path d="M4 17v2.5h16V17" />
    </>
  ),
  trash: <path d="M4.5 7h15M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />,
  refresh: (
    <>
      <path d="M20 8a8 8 0 0 0-14.5-1M4 16a8 8 0 0 0 14.5 1" />
      <path d="M20 3.5V8h-4.5M4 20.5V16h4.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.8 21 20H3L12 3.8Z" />
      <path d="M12 9v5" />
      <circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  logout: (
    <>
      <path d="M9 4.5H5.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H9M15 8l4 4-4 4M8.5 12H19" />
    </>
  ),
  bot: (
    <>
      <rect x="4.5" y="8" width="15" height="11" rx="3.5" />
      <path d="M12 8V5M9.5 5h5" />
      <circle cx="9" cy="13" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="13" r="1" fill="currentColor" stroke="none" />
      <path d="M9.5 16h5" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.5c4.8 0 8.5 3.3 8.5 7.4 0 2.5-1.7 4.3-4.1 4.3h-1.6a2 2 0 0 0-2 2c0 .5.2 1 .5 1.4.3.4.5.8.5 1.3 0 1.1-.9 2-2.1 2C6.6 22 3.5 18.1 3.5 13.3 3.5 7.9 7.2 3.5 12 3.5Z" />
      <circle cx="8" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="11" cy="7.8" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="9" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  type: <path d="M5 6.5V4.5h14v2M12 4.5V20M8.5 20h7" />,
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.7-4 3.4-6 7-6s6.3 2 7 6" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3l4-3.5v12l-4-3.5H4v-5Z" />
      <path d="M15 9a4.5 4.5 0 0 1 0 6M17.8 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  cap: (
    <>
      <path d="M2.8 9.5 12 5l9.2 4.5L12 14 2.8 9.5Z" />
      <path d="M6.5 11.5V16c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-4.5M21.2 9.5v5" />
    </>
  ),
  "pen-line": (
    <>
      <path d="m14.5 4.5 5 5L9.5 19.5l-6 1.5 1.5-6L14.5 4.5Z" />
      <path d="M4 22h16" />
    </>
  ),
  wrench: (
    <path d="M14.5 6.5a4.2 4.2 0 0 1 5-5l-2.7 2.7 2 2 2.7-2.7a4.2 4.2 0 0 1-5 5L7 18a2.1 2.1 0 1 1-3-3l9.5-8.5Z" />
  ),
  film: (
    <>
      <rect x="3.5" y="8" width="17" height="11" rx="2" />
      <path d="m4.5 8 2.2-4 4 1.6L12 4l4 1.6L18 4l1.8 4" />
      <path d="M9 8v11M15 8v11M3.5 13.5h17" />
    </>
  ),
}

export function Glyph({ name, size = 18, ...props }: IconProps & { name: GlyphName }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {glyphs[name]}
    </svg>
  )
}

const emojiGlyphs: Record<string, GlyphName> = {
  "🌙": "moon",
  "⚡": "bolt",
  "🎬": "film",
  "🔎": "search",
  "✍️": "pen-line",
  "✨": "spark",
  "🎓": "cap",
  "🛠️": "wrench",
  "🎨": "palette",
  "🧭": "compass",
}

export function AgentGlyph({ id, emoji, ...props }: IconProps & { id: string; emoji: string }) {
  const name: GlyphName | null =
    id === "luna" ? "moon" : id === "grok" ? "bolt" : id === "estudio" ? "film" : emojiGlyphs[emoji] || null
  if (name) return <Glyph {...props} name={name} />
  return <span aria-hidden="true">{emoji}</span>
}

/* Semantic aliases keep the call sites readable while the drawing stays ours. */
const icon = (name: GlyphName) => (props: IconProps) => <Glyph {...props} name={name} />

export const Mark = icon("mark")
export const Sparkles = icon("spark")
export const Chat = icon("chat")
export const MessageSquarePlus = icon("chat-plus")
export const MessageSquare = icon("message")
export const Search = icon("search")
export const Plus = icon("plus")
export const X = icon("close")
export const Pencil = icon("edit")
export const Menu = icon("menu")
export const MoreHorizontal = icon("more")
export const PanelRight = icon("panel")
export const MoonStar = icon("moon")
export const SunMedium = icon("sun")
export const Gem = icon("gem")
export const Coins = icon("coins")
export const Github = icon("branch")
export const Settings = icon("sliders")
export const Globe2 = icon("globe")
export const Paperclip = icon("attach")
export const Mic = icon("mic")
export const ArrowUp = icon("arrow-up")
export const ArrowDown = icon("arrow-down")
export const ArrowRight = icon("arrow-right")
export const ArrowUpRight = icon("arrow-up-right")
export const Shield = icon("shield")
export const ShieldCheck = icon("shield-check")
export const ShieldAlert = icon("shield-alert")
export const Folder = icon("folder")
export const FolderOpen = icon("folder-open")
export const FileText = icon("file")
export const Zap = icon("bolt")
export const Command = icon("command")
export const CalendarDays = icon("calendar")
export const Wifi = icon("wifi")
export const WifiOff = icon("wifi-off")
export const ListTree = icon("list-tree")
export const Activity = icon("activity")
export const ExternalLink = icon("external")
export const Download = icon("download")
export const Trash2 = icon("trash")
export const RefreshCw = icon("refresh")
export const AlertTriangle = icon("alert")
export const LogOut = icon("logout")
export const Bot = icon("bot")
export const Palette = icon("palette")
export const Type = icon("type")
export const UserRound = icon("user")
export const Volume2 = icon("volume")
export const Compass = icon("compass")
export const GraduationCap = icon("cap")
export const PenLine = icon("pen-line")
export const Wrench = icon("wrench")
export const Check = icon("check")
export const CheckCircle2 = icon("check-circle")
export const XCircle = icon("x-circle")
export const ChevronRight = icon("chevron")
export const ChevronDown = icon("chevron-down")
export const Copy = icon("copy")
export const Square = icon("stop")
