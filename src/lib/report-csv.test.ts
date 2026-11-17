import { describe, expect, it } from "vitest"

import type { ReportEntry } from "@/api/types"
import { formatClock, localDayKey } from "@/lib/time"
import { reportToCsv } from "./report-csv"

const labels = {
  description: "Description",
  project: "Project",
  date: "Date",
  start: "Start",
  end: "End",
  duration: "Duration",
}

function entry(overrides: Partial<ReportEntry> = {}): ReportEntry {
  return {
    id: 1,
    description: 'Notes, "quoted"',
    project_name: "Redesign",
    client_name: "Acme",
    start_time: "2026-11-05T15:00:00.000Z",
    end_time: "2026-11-05T16:40:00.000Z",
    duration_seconds: 6000,
    ...overrides,
  }
}

describe("reportToCsv", () => {
  it("exports the visible columns and escapes commas", () => {
    const row = entry()
    const csv = reportToCsv([row], labels, { includeDescription: true })
    const start = `${localDayKey(row.start_time)} ${formatClock(row.start_time)}`

    expect(csv.startsWith("Description,Project,Date,Start,End,Duration")).toBe(true)
    expect(csv).toContain('"Notes, ""quoted"""')
    expect(csv).toContain("Acme / Redesign")
    expect(csv).toContain(start)
    expect(csv).toContain("1:40:00")
  })

  it("omits the description when that column is hidden", () => {
    const csv = reportToCsv([entry()], labels, { includeDescription: false })

    expect(csv.startsWith("Project,Date,Start,End,Duration")).toBe(true)
    expect(csv).not.toContain("Notes")
  })
})
