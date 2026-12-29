import { describe, expect, it } from "vitest"

import { appDateFromDayKey, addAppDays, startOfAppToday } from "@/lib/time"
import { intervalSchema } from "./entry-schema"

function values(overrides: Record<string, unknown> = {}) {
  return {
    project_id: 1,
    date: appDateFromDayKey("2024-01-15"),
    start_time: "09:00",
    end_time: "10:00",
    description: "",
    ...overrides,
  }
}

describe("intervalSchema", () => {
  it("accepts an end time after the start", () => {
    expect(intervalSchema.safeParse(values()).success).toBe(true)
  })

  it("rejects an end time that is not after the start", () => {
    const result = intervalSchema.safeParse(values({ end_time: "08:30" }))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message === "endBeforeStart")).toBe(
        true,
      )
    }
  })

  it("rejects a future date", () => {
    const future = addAppDays(startOfAppToday(), 2)
    expect(intervalSchema.safeParse(values({ date: future })).success).toBe(false)
  })
})
