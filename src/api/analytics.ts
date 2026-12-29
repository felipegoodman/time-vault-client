import { ANALYTICS_FIXTURE } from "./analytics-fixture"
import { apiGapsEnabled, request } from "./http"
import type { AnalyticsRow } from "./types"

export interface AnalyticsFilters {
  start: string
  end: string
  userIds: number[]
  projectIds: number[]
}

export function analytics(filters: AnalyticsFilters): Promise<AnalyticsRow[]> {
  if (!apiGapsEnabled()) {
    return Promise.resolve(
      ANALYTICS_FIXTURE.filter((row) => {
        const usersOk =
          filters.userIds.length === 0 || filters.userIds.includes(row.user_id)
        const projectsOk =
          filters.projectIds.length === 0 ||
          filters.projectIds.includes(row.project_id)
        return (
          usersOk &&
          projectsOk &&
          row.day >= filters.start &&
          row.day <= filters.end
        )
      }),
    )
  }

  const search = new URLSearchParams({
    start_date: filters.start,
    end_date: filters.end,
  })
  for (const id of filters.userIds) {
    search.append("user_id", String(id))
  }
  for (const id of filters.projectIds) {
    search.append("project_id", String(id))
  }
  return request<AnalyticsRow[]>(`/api/v1/track/analytics?${search}`)
}

export function chartColor(index: number): string {
  return `var(--chart-${(index % 5) + 1})`
}
