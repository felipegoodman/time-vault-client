import { apiGapsEnabled, request } from "./http"
import {
  addPendingEntry,
  applyLocalHistory,
  deletePendingEntry,
  getPendingActive,
  updatePendingEntry,
} from "./pending"
import type { HistoryResponse, StartResponse, TimeEntry } from "./types"

export interface EntryWrite {
  project_id: number
  start_time: string
  duration_seconds: number
  description: string | null
  user_id?: number
  end_time?: string
}

export function start(projectId: number): Promise<StartResponse> {
  return request<StartResponse>("/api/v1/track/start", {
    method: "POST",
    body: JSON.stringify({ project_id: projectId }),
  })
}

export function stop(
  entryId: number,
  description?: string,
): Promise<TimeEntry> {
  return request<TimeEntry>(`/api/v1/track/${entryId}/stop`, {
    method: "PUT",
    body:
      description !== undefined && description !== ""
        ? JSON.stringify({ description })
        : undefined,
  })
}

export async function history(params: {
  limit?: number
  offset?: number
  start_date?: string
  end_date?: string
  user_id?: number
  project_id?: number
}): Promise<HistoryResponse> {
  const search = new URLSearchParams()
  if (params.limit !== undefined) search.set("limit", String(params.limit))
  if (params.offset !== undefined) search.set("offset", String(params.offset))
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
        duration_seconds: body.duration_seconds,
        description: body.description,
      }),
    })
  }
  const end = new Date(
    new Date(body.start_time).getTime() + body.duration_seconds * 1000,
  )
  return addPendingEntry({
    project_id: body.project_id,
    start_time: body.start_time,
    end_time: end.toISOString(),
    duration_seconds: body.duration_seconds,
    description: body.description,
    user_id: body.user_id ?? 0,
  })
}

export async function updateEntry(
  entryId: number,
  body: EntryWrite,
): Promise<TimeEntry> {
  const end = new Date(
    new Date(body.start_time).getTime() + body.duration_seconds * 1000,
  ).toISOString()
  const next: TimeEntry = {
    id: entryId,
    project_id: body.project_id,
    start_time: body.start_time,
    end_time: end,
    duration_seconds: body.duration_seconds,
    description: body.description,
    user_id: body.user_id ?? 0,
  }
  if (apiGapsEnabled()) {
    return request<TimeEntry>(`/api/v1/track/entries/${entryId}`, {
      method: "PATCH",
      body: JSON.stringify({
        start_time: body.start_time,
        duration_seconds: body.duration_seconds,
        description: body.description,
      }),
    })
  }
  return updatePendingEntry(entryId, next) ?? next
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
