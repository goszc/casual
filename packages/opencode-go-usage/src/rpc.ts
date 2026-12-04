import { Rpc } from "@opencode/plugin/rpc"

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

export const GoUsage = Rpc.define({
  id: "go.usage",
  methods: {
    get: {
      input: {
        type: "object",
        properties: {
          model: { type: "string" },
        },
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
