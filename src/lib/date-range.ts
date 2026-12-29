import { isAfter, isBefore, startOfDay, startOfMonth } from "date-fns"

export type LocalDateRange = {
  from: Date
  to: Date
}

const NAV_YEARS_BACK = 100

export function startOfLocalToday(): Date {
  return startOfDay(new Date())
}

export function datePickerNavStart(): Date {
  const anchor = startOfLocalToday()
  anchor.setFullYear(anchor.getFullYear() - NAV_YEARS_BACK)
  return startOfMonth(anchor)
}

export function normalizeLocalDateRange(from: Date, to: Date): LocalDateRange {
  const today = startOfLocalToday()
  let nextFrom = startOfDay(from)
  let nextTo = startOfDay(to)
  if (nextFrom > today) nextFrom = today
  if (nextTo > today) nextTo = today
  if (nextTo < nextFrom) nextTo = nextFrom
  return { from: nextFrom, to: nextTo }
}

export function setRangeStart(from: Date, current: LocalDateRange): LocalDateRange {
  return normalizeLocalDateRange(from, current.to)
}

export function setRangeEnd(to: Date, current: LocalDateRange): LocalDateRange {
  return normalizeLocalDateRange(current.from, to)
}

export function isBeforeLocalDay(date: Date, other: Date): boolean {
  return isBefore(startOfDay(date), startOfDay(other))
}

export function isAfterLocalDay(date: Date, other: Date): boolean {
  return isAfter(startOfDay(date), startOfDay(other))
}