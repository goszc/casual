import type { KubaiIconComponent, KubaiIconProps } from "kubai-icons-react/line"
import {
  Activity as KActivity,
  Archive as KArchive,
  ArrowDown as KArrowDown,
  ArrowRight as KArrowRight,
  ArrowUp as KArrowUp,
  ArrowUpRight as KArrowUpRight,
  Bot as KBot,
  CalendarDays as KCalendarDays,
  ChevronDown as KChevronDown,
  ChevronRight as KChevronRight,
  CircleCheck as KCircleCheck,
  CirclePlus as KCirclePlus,
  CircleX as KCircleX,
  Clapperboard as KClapperboard,
  Coins as KCoins,
  Command as KCommand,
  Compass as KCompass,
  Copy as KCopy,
  Cpu as KCpu,
  Download as KDownload,
  ExternalLink as KExternalLink,
  FileText as KFileText,
  FolderOpen as KFolderOpen,
  GitBranch as KGitBranch,
  Globe as KGlobe,
  GraduationCap as KGraduationCap,
  Image as KImage,
  InboxArrowUp as KInboxArrowUp,
  ListTree as KListTree,
  LogOut as KLogOut,
  Menu as KMenu,
  MessageSquare as KMessageSquare,
  MessageSquarePlus as KMessageSquarePlus,
  Mic as KMic,
  Moon as KMoon,
  MoreHorizontal as KMoreHorizontal,
  Palette as KPalette,
  Paperclip as KPaperclip,
  Pen as KPen,
  RotateCw as KRotateCw,
  Search as KSearch,
  Shield as KShield,
  ShieldAlert as KShieldAlert,
  ShieldCheck as KShieldCheck,
  Sidebar as KSidebar,
  Sliders as KSliders,
  Sparkles as KSparkles,
  Stop as KStop,
  Sun as KSun,
  Trash as KTrash,
  TriangleAlert as KTriangleAlert,
  Type as KType,
  User as KUser,
  Video as KVideo,
  Volume as KVolume,
  Wand as KWand,
  Wifi as KWifi,
  WifiOff as KWifiOff,
  Wrench as KWrench,
  Zap as KZap,
} from "kubai-icons-react/line"

/**
 * Casual's interface glyphs.
 *
 * Built on the Kubai Icons line family (MIT): rounded 24px drawings with a
 * two-tone fill and a small motion for each object. The wrapper keeps one
 * stroke/variant across the app, and the brand mark + close cross stay custom
 * so the shell does not look like a stock icon pack.
 */
type IconProps = KubaiIconProps

const make = (Component: KubaiIconComponent) =>
  function Icon({ size = 18, strokeWidth = 2, variant = "line-duo", trigger = "parent", ...props }: IconProps) {
    return (
      <Component
        {...props}
        size={size}
        strokeWidth={strokeWidth}
        variant={variant}
        trigger={trigger}
      />
    )
  }

export function Mark({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M18.6 7.2A7.4 7.4 0 1 0 18.6 16.8" />
      <circle cx="19.3" cy="12" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** The one bare cross in the set: a circled X reads as “cancel”, not “close”. */
export function X({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

export const Activity = make(KActivity)
export const AlertTriangle = make(KTriangleAlert)
export const Archive = make(KArchive)
export const ArrowDown = make(KArrowDown)
export const ArrowRight = make(KArrowRight)
export const ArrowUp = make(KArrowUp)
export const ArrowUpRight = make(KArrowUpRight)
export const Bot = make(KBot)
export const CalendarDays = make(KCalendarDays)
export const Check = make(KCircleCheck)
export const CheckCircle2 = make(KCircleCheck)
export const ChevronDown = make(KChevronDown)
export const ChevronRight = make(KChevronRight)
export const Chip = make(KCpu)
export const Coins = make(KCoins)
export const Command = make(KCommand)
export const Compass = make(KCompass)
export const Copy = make(KCopy)
export const Download = make(KDownload)
export const ExternalLink = make(KExternalLink)
export const FileText = make(KFileText)
export const FolderOpen = make(KFolderOpen)
export const Github = make(KGitBranch)
export const Globe2 = make(KGlobe)
export const GraduationCap = make(KGraduationCap)
export const ImageIcon = make(KImage)
export const InboxArrowUp = make(KInboxArrowUp)
export const VideoIcon = make(KVideo)
export const Wand = make(KWand)
export const ListTree = make(KListTree)
export const LogOut = make(KLogOut)
export const Menu = make(KMenu)
export const MessageSquare = make(KMessageSquare)
export const MessageSquarePlus = make(KMessageSquarePlus)
export const Mic = make(KMic)
export const MoonStar = make(KMoon)
export const MoreHorizontal = make(KMoreHorizontal)
export const Palette = make(KPalette)
export const PanelRight = make(KSidebar)
export const Paperclip = make(KPaperclip)
export const PenLine = make(KPen)
export const Pencil = make(KPen)
export const Plus = make(KCirclePlus)
export const RefreshCw = make(KRotateCw)
export const Search = make(KSearch)
export const Settings = make(KSliders)
export const Shield = make(KShield)
export const ShieldAlert = make(KShieldAlert)
export const ShieldCheck = make(KShieldCheck)
export const Sparkles = make(KSparkles)
export const Square = make(KStop)
export const SunMedium = make(KSun)
export const Trash2 = make(KTrash)
export const Type = make(KType)
export const UserRound = make(KUser)
export const Volume2 = make(KVolume)
export const Wifi = make(KWifi)
export const WifiOff = make(KWifiOff)
export const Wrench = make(KWrench)
export const XCircle = make(KCircleX)
export const Zap = make(KZap)

const agentGlyphs: Record<string, KubaiIconComponent> = {
  moon: KMoon,
  bolt: KZap,
  film: KClapperboard,
  search: KSearch,
  pen: KPen,
  spark: KSparkles,
  cap: KGraduationCap,
  wrench: KWrench,
  palette: KPalette,
  compass: KCompass,
}

const emojiGlyphs: Record<string, string> = {
  "🌙": "moon",
  "⚡": "bolt",
  "🎬": "film",
  "🔎": "search",
  "✍️": "pen",
  "✨": "spark",
  "🎓": "cap",
  "🛠️": "wrench",
  "🎨": "palette",
  "🧭": "compass",
}

export function AgentGlyph({
  id,
  emoji,
  size = 18,
  ...props
}: IconProps & { id: string; emoji: string }) {
  const key =
    id === "luna" || id === "nana"
      ? "moon"
      : id === "grok"
        ? "bolt"
        : id === "estudio"
          ? "film"
          : emojiGlyphs[emoji] || ""
  const Component = agentGlyphs[key]
  if (Component) return <Component {...props} size={size} strokeWidth={2} variant="solid-tint" trigger="parent" />
  return <span aria-hidden="true">{emoji}</span>
}
