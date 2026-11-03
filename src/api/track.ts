import { secondsBetween } from "@/lib/time"

import { apiGapsEnabled, request } from "./http"
import {
  addPendingEntry,
  applyLocalHistory,
  deletePendingEntry,
  getPendingActive,
  setPendingActive,
  updatePendingEntry,
} from "./pending"
import type { HistoryResponse, StartResponse, TimeEntry } from "./types"

export interface EntryWrite {
  project_id: number
  start_time: string
  end_time: string
  description: string | null
  user_id?: number
}

export function start(projectId: number): Promise<StartResponse> {
  return request<StartResponse>("/api/v1/track/start", {
    method: "POST",
    body: JSON.stringify({ project_id: projectId }),
  })
}

export function stop(
  entryId: number,
  description?: string | null,
): Promise<TimeEntry> {
  return request<TimeEntry>(`/api/v1/track/${entryId}/stop`, {
    method: "PUT",
    body:
      description === undefined
        ? undefined
        : JSON.stringify({ description }),
  })
}

export async function history(params: {
  page?: number
  page_size?: number
  start_date?: string
  end_date?: string
  user_id?: number
  project_id?: number
}): Promise<HistoryResponse> {
  const search = new URLSearchParams()
  if (params.page !== undefined) search.set("page", String(params.page))
  if (params.page_size !== undefined) search.set("page_size", String(params.page_size))
  if (params.start_date) search.set("start_date", params.start_date)
  if (params.end_date) search.set("end_date", params.end_date)
  if (params.user_id !== undefined) search.set("user_id", String(params.user_id))
  if (params.project_id !== undefined) {
    search.set("project_id", String(params.project_id))
  }
  const response = await request<HistoryResponse>(
    `/api/v1/track/history?${search}`,
  )
  if (apiGapsEnabled()) {
    return response
  }
  return { ...response, items: applyLocalHistory(response.items) }
}

export async function getActive(): Promise<TimeEntry | null> {
  if (!apiGapsEnabled()) {
    return getPendingActive()
  }
  const entry = await request<TimeEntry | undefined>("/api/v1/track/active")
  return entry ?? null
}

export async function createEntry(body: EntryWrite): Promise<TimeEntry> {
  if (apiGapsEnabled()) {
    return request<TimeEntry>("/api/v1/track/entries", {
      method: "POST",
      body: JSON.stringify({
        project_id: body.project_id,
        start_time: body.start_time,
        end_time: body.end_time,
        description: body.description,
      }),
    })
  }
  return addPendingEntry({
    project_id: body.project_id,
    start_time: body.start_time,
    end_time: body.end_time,
    duration_seconds: secondsBetween(body.start_time, body.end_time),
    description: body.description,
    user_id: body.user_id ?? 0,
  })
}

export async function updateEntry(
  entryId: number,
  body: EntryWrite,
): Promise<TimeEntry> {
  const next: TimeEntry = {
    id: entryId,
    project_id: body.project_id,
    start_time: body.start_time,
    end_time: body.end_time,
    duration_seconds: secondsBetween(body.start_time, body.end_time),
    description: body.description,
    user_id: body.user_id ?? 0,
  }
  if (apiGapsEnabled()) {
    return request<TimeEntry>(`/api/v1/track/entries/${entryId}`, {
      method: "PATCH",
      body: JSON.stringify({
        start_time: body.start_time,
        end_time: body.end_time,
        description: body.description,
      }),
    })
  }
  return updatePendingEntry(entryId, next) ?? next
}

export async function updateDescription(
  entryId: number,
  description: string | null,
): Promise<void> {
  if (apiGapsEnabled()) {
    await request<TimeEntry>(`/api/v1/track/entries/${entryId}`, {
      method: "PATCH",
      body: JSON.stringify({ description }),
    })
    return
  }
  const active = getPendingActive()
  if (active?.id === entryId) {
    setPendingActive({ ...active, description })
  }
}

export async function deleteEntry(entryId: number): Promise<void> {
  if (apiGapsEnabled()) {
    await request<void>(`/api/v1/track/entries/${entryId}`, {
      method: "DELETE",
    })
    return
  }
  deletePendingEntry(entryId)
}
