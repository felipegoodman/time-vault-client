import { describe, expect, it } from "vitest"

import {
  normalizeLocalDateRange,
  setRangeEnd,
  setRangeStart,
  startOfLocalToday,
} from "@/lib/date-range"
import { addAppDays, toAppDateString } from "@/lib/time"

describe("date-range", () => {
  it("keeps end on or after start and not after today", () => {
    const today = startOfLocalToday()
    const yesterday = addAppDays(today, -1)

    expect(normalizeLocalDateRange(yesterday, yesterday)).toEqual({
      from: yesterday,
      to: yesterday,
    })

    const range = setRangeStart(today, { from: yesterday, to: yesterday })
    expect(toAppDateString(range.from)).toBe(toAppDateString(today))
    expect(toAppDateString(range.to)).toBe(toAppDateString(today))
  })

  it("bumps end up to start when end is earlier", () => {
    const today = startOfLocalToday()
    const weekAgo = addAppDays(today, -7)

    const range = setRangeEnd(weekAgo, { from: today, to: today })
    expect(toAppDateString(range.from)).toBe(toAppDateString(today))
    expect(toAppDateString(range.to)).toBe(toAppDateString(today))
  })
})
