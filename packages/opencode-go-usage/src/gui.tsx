import { ComposerPill, Command, Plugin } from "@opencode/plugin/gui"
import { createSignal } from "solid-js"
import { GoUsage } from "./rpc"

type Meter = { status: string; percent: number; resetsAt: string }
type Usage = { rolling: Meter; weekly: Meter; monthly: Meter }
type Payload = {
  ok: boolean
  error?: string
  fetchedAt: number
  rolling?: Meter
  weekly?: Meter
  monthly?: Meter
}

const [usage, setUsage] = createSignal<Usage | null>(null)
let latest: any = null
let started = false

function clamp(percent: number) {
  return Math.max(0, Math.min(999, Math.round(percent)))
}

function unwrap(value: unknown): Payload {
  const box = value as { output?: Payload; data?: Payload }
  return (box?.output ?? box?.data ?? (value as Payload)) as Payload
}

async function refresh() {
  if (!latest) return
  try {
    const payload = unwrap(await latest.client.rpc(GoUsage).get({}))
    if (payload.ok && payload.rolling && payload.weekly && payload.monthly) {
      setUsage({ rolling: payload.rolling, weekly: payload.weekly, monthly: payload.monthly })
    }
  } catch {
    // keep the last known values
  }
}

function start(ctx: any) {
  latest = ctx
  if (started) return
  started = true
  void refresh()
  setInterval(() => void refresh(), 30_000)
}

function line() {
  const current = usage()
  if (!current) return undefined
  const rolling = clamp(current.rolling.percent)
  const weekly = clamp(current.weekly.percent)
  const monthly = clamp(current.monthly.percent)
  const peak = Math.max(rolling, weekly, monthly)
  return {
    rolling,
    weekly,
    monthly,
    tone: peak >= 100 ? ("danger" as const) : peak >= 80 ? ("warning" as const) : undefined,
  }
}

function reset(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "?"
  return date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
}

export default Plugin.define({
  i18n: {
    en: { title: "OpenCode Go usage", command: "OpenCode Go: show quota" },
    pt: { title: "Uso do OpenCode Go", command: "OpenCode Go: ver cota" },
  },
  setup(ctx) {
    start(ctx)

    ctx.add(ComposerPill, {
      id: "quota",
      order: 10,
      show: () => {
        const state = line()
        if (!state) return undefined
        return {
          label: `Go 5h ${state.rolling}% · 7d ${state.weekly}% · 30d ${state.monthly}%`,
          title: ctx.t("title"),
          tone: state.tone,
          rows: [
            { id: "rolling", label: `5 horas: ${state.rolling}%`, detail: `reseta ${reset(usage()!.rolling.resetsAt)}` },
            { id: "weekly", label: `Semana: ${state.weekly}%`, detail: `reseta ${reset(usage()!.weekly.resetsAt)}` },
            { id: "monthly", label: `Mês: ${state.monthly}%`, detail: `reseta ${reset(usage()!.monthly.resetsAt)}` },
            {
              id: "console",
              label: "Abrir console do OpenCode",
              run: () => ctx.system.openExternal("https://opencode.ai/console/go"),
            },
          ],
        }
      },
    })

    ctx.add(Command, () => ({
      id: "show",
      title: ctx.t("command"),
      group: "OpenCode Go",
      slash: { name: "gousage" },
      run: async () => {
        await refresh()
        ctx.system.openExternal("https://opencode.ai/console/go")
      },
    }))
  },
})
