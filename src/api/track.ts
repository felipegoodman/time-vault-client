import { request } from "./http"
import type { HistoryResponse, StartResponse, TimeEntry } from "./types"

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

export function history(params: {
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
  return request<HistoryResponse>(`/api/v1/track/history?${search}`)
}
