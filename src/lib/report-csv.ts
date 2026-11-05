import type { ReportEntry } from "@/api/types"
import { formatReportDuration } from "@/lib/report"
import { formatClock, localDayKey } from "@/lib/time"

export interface ReportCsvLabels {
  description: string
  project: string
  date: string
  start: string
  end: string
  duration: string
}

function cell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`
  }
  return value
}

function stamp(iso: string): string {
  return `${localDayKey(iso)} ${formatClock(iso)}`
}

export function reportToCsv(
  entries: ReportEntry[],
  labels: ReportCsvLabels,
  options: { includeDescription: boolean },
): string {
  const header = [
    ...(options.includeDescription ? [labels.description] : []),
    labels.project,
    labels.date,
    labels.start,
    labels.end,
    labels.duration,
  ]
  const lines = entries.map((entry) => {
    const values = [
      ...(options.includeDescription ? [entry.description?.trim() ?? ""] : []),
      `${entry.client_name} / ${entry.project_name}`,
      localDayKey(entry.start_time),
      stamp(entry.start_time),
      stamp(entry.end_time),
      formatReportDuration(entry.duration_seconds),
    ]
    return values.map(cell).join(",")
  })
  return [header.map(cell).join(","), ...lines].join("\r\n")
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
