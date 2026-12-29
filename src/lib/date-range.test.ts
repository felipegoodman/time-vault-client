import { describe, expect, it } from "vitest"

import {
  normalizeLocalDateRange,
  setRangeEnd,
  setRangeStart,
  startOfLocalToday,
} from "@/lib/date-range"

describe("date-range", () => {
  it("keeps end on or after start and not after today", () => {
    const today = startOfLocalToday()
    const yesterday = new Date(today)
    yesterday.setDate(today.getDate() - 1)

    expect(normalizeLocalDateRange(yesterday, yesterday)).toEqual({
      from: yesterday,
      to: yesterday,
    })

    const range = setRangeStart(today, { from: yesterday, to: yesterday })
    expect(range.from.getTime()).toBe(today.getTime())
    expect(range.to.getTime()).toBe(today.getTime())
  })

  it("bumps end up to start when end is earlier", () => {
    const today = startOfLocalToday()
    const weekAgo = new Date(today)
    weekAgo.setDate(today.getDate() - 7)

    const range = setRangeEnd(weekAgo, { from: today, to: today })
    expect(range.from.getTime()).toBe(today.getTime())
    expect(range.to.getTime()).toBe(today.getTime())
  })
})
