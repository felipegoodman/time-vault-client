import { request } from "./http"
import type { ReportEntry } from "./types"

export interface TimeReportQuery {
  start: string
  end: string
  clientId: number | null
  projectId: number | null
}

export function fetchTimeReport(query: TimeReportQuery): Promise<ReportEntry[]> {
  const search = new URLSearchParams({
    start: query.start,
    end: query.end,
  })
  if (query.clientId !== null) {
    search.set("client_id", String(query.clientId))
  }
  if (query.projectId !== null) {
    search.set("project_id", String(query.projectId))
  }
  return request<ReportEntry[]>(`/api/v1/reports/time-entries?${search}`)
}
