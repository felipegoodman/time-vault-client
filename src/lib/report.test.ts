import { describe, expect, it } from "vitest"

import { formatDecimalHours, formatReportDuration, summarizeReport } from "./report"

describe("formatReportDuration", () => {
  it("renders hours without a leading zero", () => {
    expect(formatReportDuration(6000)).toBe("1:40:00")
  })

  it("pads minutes and seconds", () => {
    expect(formatReportDuration(3661)).toBe("1:01:01")
  })

  it("keeps totals longer than a day", () => {
    expect(formatReportDuration(100 * 3600)).toBe("100:00:00")
  })
})

describe("formatDecimalHours", () => {
  it("drops a trailing zero", () => {
    expect(formatDecimalHours(3600)).toBe("1")
  })

  it("keeps a single decimal", () => {
    expect(formatDecimalHours(5400)).toBe("1.5")
  })
})

describe("summarizeReport", () => {
  it("returns zeros when there are no entries", () => {
    expect(summarizeReport([])).toEqual({
      totalSeconds: 0,
      entryCount: 0,
      activeDayCount: 0,
      averageDailySeconds: 0,
    })
  })

  it("averages across the days that contain entries", () => {
    expect(
      summarizeReport([
        { start_time: "2026-11-05T15:00:00.000Z", duration_seconds: 3600 },
        { start_time: "2026-11-05T18:00:00.000Z", duration_seconds: 1800 },
        { start_time: "2026-11-06T15:00:00.000Z", duration_seconds: 3600 },
      ]),
    ).toEqual({
      totalSeconds: 9000,
      entryCount: 3,
      activeDayCount: 2,
      averageDailySeconds: 4500,
    })
  })
})
