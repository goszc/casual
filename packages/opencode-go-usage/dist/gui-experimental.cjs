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
    }
  } catch {
    // keep the last known values
  }
}

function detail(iso, limit) {
  return `reseta ${reset(iso)}` + (limit ? ` · limite ${money(limit)}` : "")
}

const definition = gui.Plugin.define({
  i18n: {
    en: { command: "OpenCode Go: show quota" },
    pt: { command: "OpenCode Go: ver cota" },
  },
  setup(ctx) {
    ctxRef = ctx
    if (!signal) signal = solid.createSignal(null)
    if (!started) {
      started = true
      void refresh()
      timer = setInterval(() => void refresh(), 30_000)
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
