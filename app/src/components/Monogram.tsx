import type { Agent } from "../types"
import { cn } from "../lib"

export function AgentMonogram({
  agent,
  className,
  size = "md",
}: {
  agent: Pick<Agent, "name" | "color">
  className?: string
  size?: "xs" | "sm" | "md" | "lg"
}) {
  const letter = (agent.name || "?").trim().charAt(0).toUpperCase() || "?"
  return (
    <span
      className={cn("monogram", `monogram--${size}`, className)}
      style={{ ["--agent-color" as string]: agent.color }}
      aria-hidden="true"
    >
      {letter}
    </span>
  )
}
