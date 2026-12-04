import { ComposerPill, Command, Plugin } from "@opencode/plugin/gui"
import { createSignal } from "solid-js"
import { GoUsage } from "./rpc"

type Meter = { status: string; percent: number; resetsAt: string }
type Usage = { rolling: Meter; weekly: Meter; monthly: Meter }
type Dollars = { today: number; week: number; month: number; last30: number }
type Payload = {
  ok: boolean
  error?: string
  fetchedAt: number
  rolling?: Meter
  weekly?: Meter
  monthly?: Meter
  dollars?: Dollars
}

const ALERT_KEY = "opencode-go-usage.alerted"

const [usage, setUsage] = createSignal<Usage | null>(null)
let latest: any = null
let started = false
let alerted: Set<string> | null = null

function clamp(percent: number) {
  return Math.max(0, Math.min(999, Math.round(percent)))
}

function unwrap(value: unknown): Payload {
  const box = value as { output?: Payload; data?: Payload }
  return (box?.output ?? box?.data ?? (value as Payload)) as Payload
}

function reset(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "?"
  return date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
}

/* ---------------------------------------------------------------- alerts */

function alertStore() {
  if (alerted) return alerted
  try {
    alerted = new Set(JSON.parse(localStorage.getItem(ALERT_KEY) || "[]"))
  } catch {
    alerted = new Set()
  }
  return alerted
}

function saveAlerts() {
  try {
    localStorage.setItem(ALERT_KEY, JSON.stringify([...alertStore()].slice(-200)))
  } catch {
    // no storage, no persistence
  }
}

function alertThresholds(ctx: any) {
  const value = ctx?.options?.alertAt
  const list = Array.isArray(value)
    ? value.map(Number).filter((number: number) => Number.isFinite(number) && number > 0)
    : [70, 90, 100]
  return list.length ? [...new Set<number>(list)].sort((a, b) => a - b) : [70, 90, 100]
}

function checkAlerts(ctx: any, payload: Payload) {
  const meters: [string, Meter | undefined][] = [
    ["rolling", payload.rolling],
    ["weekly", payload.weekly],
    ["monthly", payload.monthly],
  ]
  const store = alertStore()
  let changed = false

  for (const [name, meter] of meters) {
    if (!meter) continue
    const percent = clamp(meter.percent)
    const resetsAt = String(meter.resetsAt || "")
    for (const threshold of alertThresholds(ctx)) {
      if (percent < threshold) continue
      const key = `${name}:${threshold}:${resetsAt}`
      if (store.has(key)) continue
      store.add(key)
      changed = true

      const variant = threshold >= 100 ? "error" : "default"
      const title = threshold >= 100 ? ctx.t("alert.full") : ctx.t("alert.title")
      const description = `${ctx.t("alert." + name)} em ${percent}% · ${ctx.t("alert.resets")} ${reset(resetsAt)}`
      ctx.toast.show({ variant, title, description, duration: 8000 })
      void ctx.attention.notify({ title, message: `${title} — ${description}`, variant, id: `go-usage:${key}` })
    }
  }

  if (changed) saveAlerts()
}

/* ---------------------------------------------------------------- plugin */

async function refresh() {
  if (!latest) return
  try {
    const payload = unwrap(await latest.client.rpc(GoUsage).get({}))
    if (payload.ok && payload.rolling && payload.weekly && payload.monthly) {
      setUsage({ rolling: payload.rolling, weekly: payload.weekly, monthly: payload.monthly })
      checkAlerts(latest, payload)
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
  const seconds = Math.max(10, Number(ctx?.options?.refreshSeconds) || 30)
  setInterval(() => void refresh(), seconds * 1000)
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

export default Plugin.define({
  i18n: {
    en: {
      "command": "OpenCode Go: show quota",
      "alert.title": "OpenCode Go quota",
      "alert.full": "OpenCode Go quota is full",
      "alert.resets": "resets",
      "alert.rolling": "5 hours",
      "alert.weekly": "Week",
      "alert.monthly": "Month",
    },
    pt: {
      "command": "OpenCode Go: ver cota",
      "alert.title": "Cota do OpenCode Go",
      "alert.full": "Cota do OpenCode Go esgotada",
      "alert.resets": "reseta",
      "alert.rolling": "5 horas",
      "alert.weekly": "Semana",
      "alert.monthly": "Mês",
    },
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
          title: ctx.t("alert.title"),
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
