import { Plugin } from "@opencode/plugin/tui"
import { createSignal } from "solid-js"
import { GoUsage } from "./rpc"

type Meter = { status: string; percent: number; resetsAt: string }
type Dollars = { today: number; week: number; month: number; last30: number }
type Limits = { modelID: string; name: string; plan: string; monthly: number; weekly: number; rolling: number }
type Usage = { rolling: Meter; weekly: Meter; monthly: Meter; dollars?: Dollars; limits?: Limits }
type Payload = {
  ok: boolean
  error?: string
  fetchedAt: number
  rolling?: Meter
  weekly?: Meter
  monthly?: Meter
  dollars?: Dollars
  limits?: Limits
}

const INTERVAL_MS = 30_000

function clamp(percent: number) {
  return Math.max(0, Math.min(999, Math.round(percent)))
}

function money(value: number) {
  return "$" + value.toFixed(2)
}

function shortReset(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "?"
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}

function longReset(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "?"
  return date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
}

function unwrap(value: unknown): Payload {
  const box = value as { output?: Payload; data?: Payload }
  return (box?.output ?? box?.data ?? (value as Payload)) as Payload
}

export default Plugin.define({
  id: "go-usage.tui",
  setup(context) {
    const [usage, setUsage] = createSignal<Usage | null>(null)
    const [error, setError] = createSignal<string | null>(null)
    const [loading, setLoading] = createSignal(true)

    let lastRequest = 0
    let timer: ReturnType<typeof setTimeout> | undefined

    const base = context.theme.text.base
    const muted = context.theme.text.muted
    const warn = context.theme.text.feedback.warning.base
    const danger = context.theme.text.feedback.error.base

    const tone = (percent: number) => (percent >= 100 ? danger : percent >= 80 ? warn : base)

    async function refresh(force = false) {
      const now = Date.now()
      if (!force && now - lastRequest < 2_500) return
      lastRequest = now
      setLoading(true)
      try {
        const model = context.ui.model.current()?.modelID
        const payload = unwrap(await context.client.rpc(GoUsage).get(model ? { model } : {}))
        if (payload.ok && payload.rolling && payload.weekly && payload.monthly) {
          setUsage({
            rolling: payload.rolling,
            weekly: payload.weekly,
            monthly: payload.monthly,
            dollars: payload.dollars,
            limits: payload.limits,
          })
          setError(null)
        } else {
          setError(payload.error ?? "sem dados")
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause))
      } finally {
        setLoading(false)
      }
    }

    function schedule() {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => void refresh(true), 1_500)
    }

    const line = () => {
      const current = usage()
      if (!current) {
        if (loading()) return { text: "Go ···", color: muted }
        return { text: error() ? "Go !" : "Go —", color: error() ? danger : muted }
      }
      const r = clamp(current.rolling.percent)
      const w = clamp(current.weekly.percent)
      const m = clamp(current.monthly.percent)
      const limited =
        current.rolling.status !== "ok" || current.weekly.status !== "ok" || current.monthly.status !== "ok"
      const spend = current.dollars ? ` · ${money(current.dollars.today)} hj` : ""
      return {
        text: `Go 5h ${r}% · 7d ${w}% · 30d ${m}%${spend}${limited ? " (!)" : ""}`,
        color: tone(Math.max(r, w, m)),
      }
    }

    const pill = () => <text fg={line().color}>{line().text}</text>

    const disposePrompt = context.ui.slot({ append: "prompt.footer.status", render: pill })
    const disposeHome = context.ui.slot({ append: "home.footer.status", render: pill })

    context.keymap.layer(() => ({
      mode: "global",
      commands: [
        {
          id: "go-usage.show",
          title: "OpenCode Go: ver cota",
          group: "OpenCode Go",
          palette: true,
          slash: { name: "gousage", aliases: ["quota"] },
          run: async () => {
            await refresh(true)
            const current = usage()
            if (!current) {
              await context.ui.dialog.alert({
                title: "OpenCode Go",
                message: `Não foi possível ler a cota.\n${error() ?? "Sem dados"}`,
              })
              return
            }
            const spend = current.dollars
            const limits = current.limits
            const lines = [
              `5 horas: ${clamp(current.rolling.percent)}% (${current.rolling.status}) — reseta ${shortReset(current.rolling.resetsAt)}`,
              `Semana:  ${clamp(current.weekly.percent)}% (${current.weekly.status}) — reseta ${longReset(current.weekly.resetsAt)}`,
              `Mês:     ${clamp(current.monthly.percent)}% (${current.monthly.status}) — reseta ${longReset(current.monthly.resetsAt)}`,
            ]
            if (limits) {
              const used = clamp(current.monthly.percent) / 100
              lines.push(
                "",
                `Modelo: ${limits.name}`,
                `Plano: ${limits.plan}`,
                `Limite 5h: ${money(limits.rolling)}`,
                `Limite semana: ${money(limits.weekly)}`,
                `Limite mês: ${money(limits.monthly)}`,
                `Restante no mês: ~${money(limits.monthly * (1 - used))}`,
              )
            }
            if (spend) {
              lines.push(
                "",
                `Hoje: ${money(spend.today)}`,
                `Semana (período): ${money(spend.week)}`,
                `Mês (período): ${money(spend.month)}`,
                `Últimos 30 dias: ${money(spend.last30)}`,
              )
            }
            lines.push("", `Atualizado ${new Date().toLocaleTimeString("pt-BR")}`)
            await context.ui.dialog.alert({ title: "OpenCode Go — cota", message: lines.join("\n") })
          },
        },
      ],
    }))

    void refresh(true)
    const interval = setInterval(() => void refresh(), INTERVAL_MS)
    const stopSuccess = context.data.on("session.execution.succeeded", schedule)

    return () => {
      clearInterval(interval)
      if (timer) clearTimeout(timer)
      stopSuccess()
      disposePrompt()
      disposeHome()
    }
  },
})
