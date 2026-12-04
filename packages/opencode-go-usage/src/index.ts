import { Plugin } from "@opencode/plugin"
import { GoUsage } from "./rpc"

const USAGE_URL = "https://opencode.ai/inference/go/v1/usage"
const EXPORT_URL = "https://opencode.ai/console/api/v2/usage/export?range=30d"
const MODELS_URL = "https://opencode.ai/inference/go/v1/models"
const USAGE_TTL_MS = 20_000
const EXPORT_TTL_MS = 60_000
const MODELS_TTL_MS = 600_000

type Meter = { status: string; percent: number; resetsAt: string }
type Usage = { rolling: Meter; weekly: Meter; monthly: Meter }
type Dollars = { today: number; week: number; month: number; last30: number }
type Credential = { type: string; access?: string; key?: string }
type ModelRecord = {
  id: string
  name: string
  canonical_id?: string
  go?: { monthly_usage?: Record<string, number> }
}
type Limits = { modelID: string; name: string; plan: string; monthly: number; weekly: number; rolling: number }

const PLAN_NAMES: Record<string, string> = { go: "Go", "go-plus": "Go Plus", "go-teams": "Go Teams" }

const dayKey = (date: Date) => date.toISOString().slice(0, 10)

function shiftDays(iso: string, days: number): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return dayKey(new Date())
  date.setUTCDate(date.getUTCDate() + days)
  return dayKey(date)
}

function monthStart(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return dayKey(new Date())
  return dayKey(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1)))
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

function detectPlan(usage: Usage, dollars: Dollars | undefined, monthlyUsage: Record<string, number>, forced?: string): string {
  if (forced && monthlyUsage[forced] !== undefined) return forced
  if (!dollars) return "go"

  const samples: { percent: number; spend: number; factor: number }[] = []
  if (usage.monthly.percent > 1) samples.push({ percent: usage.monthly.percent, spend: dollars.month, factor: 1 })
  if (usage.weekly.percent > 1) samples.push({ percent: usage.weekly.percent, spend: dollars.week, factor: 0.5 })

  let best: { plan: string; score: number } | null = null
  for (const [plan, limit] of Object.entries(monthlyUsage)) {
    if (!Number.isFinite(limit) || limit <= 0) continue
    let score = 0
    let weight = 0
    for (const sample of samples) {
      const implied = sample.spend / (sample.percent / 100)
      const expected = limit * sample.factor
      score += (Math.abs(implied - expected) / expected) * sample.percent
      weight += sample.percent
    }
    if (weight === 0) continue
    const normalized = score / weight
    if (!best || normalized < best.score) best = { plan, score: normalized }
  }
  return best?.plan ?? "go"
}

export default Plugin.define({
  id: "go-usage",
  async setup(ctx) {
    const forcedPlan = typeof ctx.options?.plan === "string" ? (ctx.options.plan as string) : undefined

    let usageCache: { at: number; data: Usage } | null = null
    let usageInflight: Promise<Usage> | null = null
    let exportCache: { at: number; text: string } | null = null
    let exportInflight: Promise<{ at: number; text: string }> | null = null
    let modelsCache: { at: number; map: Map<string, ModelRecord> } | null = null
    let modelsInflight: Promise<Map<string, ModelRecord>> | null = null

    async function accessToken(): Promise<string> {
      const connection = await ctx.integration.connection.active("opencode")
      if (!connection) throw new Error("OpenCode account not connected")
      const credential = (await ctx.integration.connection.resolve(connection)) as Credential | undefined
      if (!credential) throw new Error("No stored credential")
      if (typeof credential.access === "string" && credential.access.length > 0) return credential.access
      if (typeof credential.key === "string" && credential.key.length > 0) return credential.key
      throw new Error("Unsupported credential type")
    }

    async function loadUsage(): Promise<Usage> {
      if (usageCache && Date.now() - usageCache.at < USAGE_TTL_MS) return usageCache.data
      if (usageInflight) return usageInflight

      usageInflight = (async () => {
        const token = await accessToken()
        const response = await fetch(USAGE_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "User-Agent": "opencode-go-usage/1.2",
          },
        })
        if (!response.ok) {
          const body = await response.text().catch(() => "")
          throw new Error(`HTTP ${response.status}${body ? `: ${body.slice(0, 160)}` : ""}`)
        }
        const payload = (await response.json()) as { usage: Usage }
        if (!payload?.usage?.rolling) throw new Error("Malformed usage response")
        usageCache = { at: Date.now(), data: payload.usage }
        return payload.usage
      })()

      try {
        return await usageInflight
      } finally {
        usageInflight = null
      }
    }

    async function loadExport(): Promise<string> {
      if (exportCache && Date.now() - exportCache.at < EXPORT_TTL_MS) return exportCache.text
      if (exportInflight) return (await exportInflight).text

      exportInflight = (async () => {
        const token = await accessToken()
        const response = await fetch(EXPORT_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "text/csv",
            "User-Agent": "opencode-go-usage/1.2",
          },
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const text = await response.text()
        exportCache = { at: Date.now(), text }
        return exportCache
      })()

      try {
        return (await exportInflight).text
      } finally {
        exportInflight = null
      }
    }

    async function loadModels(): Promise<Map<string, ModelRecord>> {
      if (modelsCache && Date.now() - modelsCache.at < MODELS_TTL_MS) return modelsCache.map
      if (modelsInflight) return modelsInflight

      modelsInflight = (async () => {
        const token = await accessToken()
        const response = await fetch(MODELS_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "User-Agent": "opencode-go-usage/1.2",
          },
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const payload = (await response.json()) as { data?: ModelRecord[] }
        const map = new Map<string, ModelRecord>()
        for (const model of payload.data ?? []) {
          map.set(model.id, model)
          if (model.canonical_id) map.set(model.canonical_id, model)
        }
        modelsCache = { at: Date.now(), map }
        return map
      })()

      try {
        return await modelsInflight
      } finally {
        modelsInflight = null
      }
    }

    function parseDollars(usage: Usage, csv: string): Dollars {
      const today = dayKey(new Date())
      const weekFrom = shiftDays(usage.weekly.resetsAt, -7)
      const monthFrom = monthStart(usage.monthly.resetsAt)

      let todayTotal = 0
      let week = 0
      let month = 0
      let last30 = 0

      const lines = csv.split(/\r?\n/)
      for (let index = 1; index < lines.length; index += 1) {
        const line = lines[index]
        if (!line) continue
        const columns = line.split(",")
        if (columns.length < 14) continue
        if (columns[4] !== "opencode-go") continue

        const day = columns[0]
        const cost = Number(columns[13])
        if (!Number.isFinite(cost)) continue

        last30 += cost
        if (day === today) todayTotal += cost
        if (day >= weekFrom) week += cost
        if (day >= monthFrom) month += cost
      }

      return {
        today: round(todayTotal),
        week: round(week),
        month: round(month),
        last30: round(last30),
      }
    }

    function buildLimits(
      model: ModelRecord | undefined,
      usage: Usage,
      dollars: Dollars | undefined,
    ): Limits | undefined {
      if (!model) return undefined
      const usageMap = model.go?.monthly_usage
      if (!usageMap) return undefined
      const plan = detectPlan(usage, dollars, usageMap, forcedPlan)
      const monthly = usageMap[plan]
      if (!Number.isFinite(monthly) || monthly <= 0) return undefined
      return {
        modelID: model.id,
        name: model.name ?? model.id,
        plan: PLAN_NAMES[plan] ?? plan,
        monthly: round(monthly),
        weekly: round(monthly * 0.5),
        rolling: round(monthly * 0.2),
      }
    }

    try {
      await ctx.rpc.register(GoUsage, {
        get: async (input) => {
          const requested = (input as { model?: string } | undefined)?.model
          let modelID = requested

          if (!modelID) {
            try {
              const fallback = await ctx.model.default()
              modelID = fallback?.modelID
            } catch {
              // no default model available
            }
          }

          const [usageResult, exportResult] = await Promise.allSettled([loadUsage(), loadExport()])
          if (usageResult.status === "rejected") {
            return {
              ok: false,
              error: usageResult.reason instanceof Error ? usageResult.reason.message : String(usageResult.reason),
              fetchedAt: Date.now(),
            }
          }

          const usage = usageResult.value
          const result: Record<string, unknown> = {
            ok: true,
            fetchedAt: Date.now(),
            rolling: usage.rolling,
            weekly: usage.weekly,
            monthly: usage.monthly,
          }

          let dollars: Dollars | undefined
          if (exportResult.status === "fulfilled") {
            try {
              dollars = parseDollars(usage, exportResult.value)
              result.dollars = dollars
            } catch {
              // percentages still work without the export
            }
          }

          if (modelID) {
            try {
              const models = await loadModels()
              const model = models.get(modelID) ?? models.get(modelID.replace(/^[^/]+\//, ""))
              const limits = buildLimits(model, usage, dollars)
              if (limits) result.limits = limits
            } catch {
              // limits are optional
            }
          }

          return result
        },
      })
    } catch (error) {
      console.error("[go-usage] setup failed", error)
    }
  },
})
