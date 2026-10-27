import type { PendingTimeEntry, TimeEntry } from "./types"

// Reloads clear this module. Restore the timer with GET /api/v1/track/active
// when VITE_USE_API_GAPS is true.

const listeners = new Set<() => void>()

let active: TimeEntry | null = null
let nextPendingId = -1
const pendingRows: PendingTimeEntry[] = []
const overlays = new Map<number, TimeEntry>()
const deletedIds = new Set<number>()

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function subscribePending(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getPendingSnapshot(): number {
  return pendingRows.length + overlays.size + deletedIds.size + (active ? 1 : 0)
}

export function getPendingActive(): TimeEntry | null {
  return active
}

export function setPendingActive(entry: TimeEntry | null): void {
  active = entry
  notify()
}

export function listPendingEntries(): PendingTimeEntry[] {
  return [...pendingRows]
}

export function addPendingEntry(
  entry: Omit<TimeEntry, "id">,
): PendingTimeEntry {
  const row: PendingTimeEntry = {
    ...entry,
    id: nextPendingId,
    pending: true,
  }
  nextPendingId -= 1
  pendingRows.unshift(row)
  notify()
  return row
}

export function updatePendingEntry(
  id: number,
  patch: TimeEntry,
): TimeEntry | null {
  if (id < 0) {
    const index = pendingRows.findIndex((row) => row.id === id)
    if (index === -1) {
      return null
    }
    const next: PendingTimeEntry = { ...pendingRows[index], ...patch, pending: true }
    pendingRows[index] = next
    notify()
    return next
  }
  overlays.set(id, patch)
  notify()
  return patch
}

export function deletePendingEntry(id: number): void {
  if (id < 0) {
    const index = pendingRows.findIndex((row) => row.id === id)
    if (index !== -1) {
      pendingRows.splice(index, 1)
    }
  } else {
    deletedIds.add(id)
    overlays.delete(id)
  }
  if (active?.id === id) {
    active = null
  }
  notify()
}

export function applyLocalHistory(items: TimeEntry[]): TimeEntry[] {
  return items
    .filter((item) => !deletedIds.has(item.id))
    .map((item) => overlays.get(item.id) ?? item)
}

export function isPendingEntry(
  entry: TimeEntry,
): entry is PendingTimeEntry {
  return "pending" in entry && (entry as PendingTimeEntry).pending === true
}
