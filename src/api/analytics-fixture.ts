import { addAppDays, startOfAppToday, toAppDateString } from "@/lib/time"

import type { AnalyticsRow } from "./types"

function dayOffset(daysAgo: number): string {
  return toAppDateString(addAppDays(startOfAppToday(), -daysAgo))
}

export const ANALYTICS_FIXTURE: AnalyticsRow[] = [6, 5, 4, 3, 2, 1, 0].flatMap(
  (daysAgo) => {
    const day = dayOffset(daysAgo)
    return [
      { day, project_id: 101, user_id: 201, total_seconds: 3600 + daysAgo * 600 },
      { day, project_id: 102, user_id: 201, total_seconds: 1800 },
      { day, project_id: 103, user_id: 202, total_seconds: 7200 - daysAgo * 300 },
      { day, project_id: 101, user_id: 202, total_seconds: 900 },
    ]
  },
)
