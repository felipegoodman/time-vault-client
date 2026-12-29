import { localDayKey } from "@/lib/time"

export interface ReportSummary {
  totalSeconds: number
  entryCount: number
  activeDayCount: number
  averageDailySeconds: number
}

export function formatReportDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`
}

export function formatDecimalHours(totalSeconds: number): string {
  const rounded = Math.round((Math.max(0, totalSeconds) / 3600) * 10) / 10
  return Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)
}

export function summarizeReport(
  entries: { start_time: string; duration_seconds: number }[],
): ReportSummary {
  const totalSeconds = entries.reduce((sum, entry) => sum + entry.duration_seconds, 0)
  const activeDayCount = new Set(entries.map((entry) => localDayKey(entry.start_time))).size
  return {
    totalSeconds,
    entryCount: entries.length,
    activeDayCount,
    averageDailySeconds:
      activeDayCount === 0 ? 0 : Math.round(totalSeconds / activeDayCount),
  }
}
