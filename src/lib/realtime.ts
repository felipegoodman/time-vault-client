import type { QueryClient } from "@tanstack/react-query"

import type { TimeEntry } from "@/api/types"

export type EntryEventName =
  | "ENTRY_STARTED"
  | "ENTRY_STOPPED"
  | "ENTRY_CREATED"
  | "ENTRY_UPDATED"
  | "ENTRY_DELETED"

export interface EntryEvent {
  event: EntryEventName
  entry: TimeEntry
}

const EVENTS = new Set<EntryEventName>([
  "ENTRY_STARTED",
  "ENTRY_STOPPED",
  "ENTRY_CREATED",
  "ENTRY_UPDATED",
  "ENTRY_DELETED",
])

export function applyEntryEvent(
  queryClient: QueryClient,
  raw: string,
  currentUserId?: number,
): void {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return
  }
  if (!parsed || typeof parsed !== "object") {
    return
  }
  const candidate = parsed as Partial<EntryEvent>
  if (
    typeof candidate.event !== "string" ||
    !EVENTS.has(candidate.event) ||
    !candidate.entry ||
    typeof candidate.entry !== "object"
  ) {
    return
  }

  const event = candidate.event
  const entry = candidate.entry

  void queryClient.invalidateQueries({ queryKey: ["history"] })
  void queryClient.invalidateQueries({ queryKey: ["active"] })
  void queryClient.invalidateQueries({ queryKey: ["analytics"] })

  if (event === "ENTRY_STARTED" && currentUserId === entry.user_id) {
    queryClient.setQueryData(["active"], entry)
  }
  if (event === "ENTRY_STOPPED" || event === "ENTRY_DELETED") {
    const current = queryClient.getQueryData<TimeEntry | null>(["active"])
    if (current?.id === entry.id) {
      queryClient.setQueryData(["active"], null)
    }
  }
}

export function realtimeUrl(token: string): string {
  const explicit = import.meta.env.VITE_WS_URL
  const httpBase = import.meta.env.VITE_API_URL ?? "http://localhost:8000"
  const base = (explicit ?? httpBase.replace(/^http/, "ws")).replace(/\/$/, "")
  return `${base}/api/v1/ws?token=${encodeURIComponent(token)}`
}

const delays = [1000, 2000, 4000, 8000, 15000]

export function reconnectDelay(attempt: number): number {
  return delays[Math.min(attempt, delays.length - 1)]
}
