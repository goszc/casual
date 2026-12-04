"use strict"

const gui = require("@opencode/plugin/gui")
const { Rpc } = require("@opencode/plugin/rpc")
const solid = require("solid-js")

const meter = {
  type: "object",
  properties: {
    status: { type: "string" },
    percent: { type: "number" },
    resetsAt: { type: "string" },
  },
  required: ["status", "percent", "resetsAt"],
  additionalProperties: false,
}

const dollars = {
  type: "object",
  properties: {
    today: { type: "number" },
    week: { type: "number" },
    month: { type: "number" },
    last30: { type: "number" },
  },
  required: ["today", "week", "month", "last30"],
  additionalProperties: false,
}

const limits = {
  type: "object",
  properties: {
    modelID: { type: "string" },
    name: { type: "string" },
    plan: { type: "string" },
    monthly: { type: "number" },
    weekly: { type: "number" },
    rolling: { type: "number" },
  },
  required: ["modelID", "name", "plan", "monthly", "weekly", "rolling"],
  additionalProperties: false,
}

const GoUsage = Rpc.define({
  id: "go.usage",
  methods: {
    get: {
      input: {
        type: "object",
        properties: { model: { type: "string" } },
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          error: { type: "string" },
          fetchedAt: { type: "number" },
          rolling: meter,
          weekly: meter,
          monthly: meter,
          dollars: dollars,
          limits: limits,
        },
        required: ["ok", "fetchedAt"],
        additionalProperties: false,
      },
    },
  },
  events: {},
})

let ctxRef = null
let signal = null
let started = false
let timer = null
let currentModel = null

function state() {
  return signal ? signal[0]() : null
}

function set(value) {
  if (signal) signal[1](value)
}

function clamp(value) {
  const number = Math.round(Number(value) || 0)
  return Math.max(0, Math.min(999, number))
}

function money(value) {
  return "$" + Number(value).toFixed(2)
}

function unwrap(value) {
  if (!value) return {}
  return value.output || value.data || value
}

function reset(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "?"
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

async function refresh(model) {
  if (!ctxRef) return
  if (model !== undefined) currentModel = model
  try {
    const payload = unwrap(await ctxRef.client.rpc(GoUsage).get(currentModel ? { model: currentModel } : {}))
    if (payload && payload.ok && payload.rolling && payload.weekly && payload.monthly) {
      set({
        rolling: payload.rolling,
        weekly: payload.weekly,
        monthly: payload.monthly,
        dollars: payload.dollars,
        limits: payload.limits,
      })
      checkAlerts(ctxRef, payload)
    }
  } catch {
    // keep the last known values
  }
}

const ALERT_KEY = "opencode-go-usage.alerted"
let alerted = null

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

function alertThresholds(ctx) {
  const value = ctx && ctx.options && ctx.options.alertAt
  const list = Array.isArray(value)
    ? value.map(Number).filter((number) => Number.isFinite(number) && number > 0)
    : [70, 90, 100]
  return list.length ? [...new Set(list)].sort((a, b) => a - b) : [70, 90, 100]
}

function checkAlerts(ctx, payload) {
  const meters = [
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
      void ctx.attention.notify({
        title,
        message: `${title} — ${description}`,
        variant,
        id: `go-usage:${key}`,
      })
    }
  }

  if (changed) saveAlerts()
}

function detail(iso, limit) {
  return `reseta ${reset(iso)}` + (limit ? ` · limite ${money(limit)}` : "")
}

const definition = gui.Plugin.define({
  i18n: {
    en: {
      command: "OpenCode Go: show quota",
      "alert.title": "OpenCode Go quota",
      "alert.full": "OpenCode Go quota is full",
      "alert.resets": "resets",
      "alert.rolling": "5 hours",
      "alert.weekly": "Week",
      "alert.monthly": "Month",
    },
    pt: {
      command: "OpenCode Go: ver cota",
      "alert.title": "Cota do OpenCode Go",
      "alert.full": "Cota do OpenCode Go esgotada",
      "alert.resets": "reseta",
      "alert.rolling": "5 horas",
      "alert.weekly": "Semana",
      "alert.monthly": "Mês",
    },
  },
  setup(ctx) {
    ctxRef = ctx
    if (!signal) signal = solid.createSignal(null)
    if (!started) {
      started = true
      void refresh()
      const seconds = Math.max(10, Number(ctx.options && ctx.options.refreshSeconds) || 30)
      timer = setInterval(() => void refresh(), seconds * 1000)
    }

    ctx.add(gui.ComposerPill, {
      id: "quota",
      order: 10,
      show: (input) => {
        const model = input && input.screen && input.screen.composer && input.screen.composer.model
          ? input.screen.composer.model()?.modelID
          : undefined
        if (model && model !== currentModel) {
          currentModel = model
          void refresh(model)
        }

        const current = state()
        if (!current) return undefined
        const rolling = clamp(current.rolling.percent)
        const weekly = clamp(current.weekly.percent)
        const monthly = clamp(current.monthly.percent)
        const peak = Math.max(rolling, weekly, monthly)
        const spend = current.dollars
        const model_limits = current.limits

        const rows = [
          {
            id: "rolling",
            label: `5 horas: ${rolling}%`,
            detail: detail(current.rolling.resetsAt, model_limits && model_limits.rolling),
          },
          {
            id: "weekly",
            label: `Semana: ${weekly}%`,
            detail: detail(current.weekly.resetsAt, model_limits && model_limits.weekly),
          },
          {
            id: "monthly",
            label: `Mês: ${monthly}%`,
            detail: detail(current.monthly.resetsAt, model_limits && model_limits.monthly),
          },
        ]

        if (model_limits) {
          const remaining = model_limits.monthly * (1 - monthly / 100)
          rows.push({
            id: "model",
            label: `Modelo: ${model_limits.name}`,
            detail: `${model_limits.plan} · resta ~${money(remaining)} no mês`,
          })
        }

        if (spend) {
          rows.push(
            { id: "today", label: `Hoje: ${money(spend.today)}`, detail: `${money(spend.month)} no mês` },
            { id: "week-money", label: `Semana: ${money(spend.week)}`, detail: `${money(spend.last30)} em 30 dias` },
          )
        }

        rows.push({
          id: "console",
          label: "Abrir console do OpenCode",
          run: () => ctx.system.openExternal("https://opencode.ai/console/go"),
        })

        return {
          label: `Go 5h ${rolling}% · 7d ${weekly}% · 30d ${monthly}%${spend ? ` · ${money(spend.today)} hj` : ""}`,
          title: "OpenCode Go",
          tone: peak >= 100 ? "danger" : peak >= 80 ? "warning" : undefined,
          rows,
        }
      },
    })

    ctx.add(gui.Command, () => ({
      id: "show",
      title: ctx.t("command"),
      group: "OpenCode Go",
      slash: { name: "gousage" },
      run: async () => {
        await refresh()
        ctx.system.openExternal("https://opencode.ai/console/go")
      },
    }))

    return () => {
      if (timer) clearInterval(timer)
      timer = null
      started = false
    }
  },
})

module.exports = definition
module.exports.default = definition
