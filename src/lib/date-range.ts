import {
  addAppDays,
  appDateFromDayKey,
  startOfAppMonth,
  startOfAppToday,
  toAppDateString,
} from "@/lib/time"

export type LocalDateRange = {
  from: Date
  to: Date
}

const NAV_YEARS_BACK = 100

export function startOfLocalToday(): Date {
  return startOfAppToday()
}

export function startOfAppTodayDate(): Date {
  return startOfAppToday()
}

export function datePickerNavStart(): Date {
  const today = startOfAppToday()
  const past = addAppDays(today, -NAV_YEARS_BACK * 365)
  return startOfAppMonth(past)
}

export function normalizeLocalDateRange(from: Date, to: Date): LocalDateRange {
  const today = startOfAppToday()
  const todayKey = toAppDateString(today)
  let nextFrom = appDateFromDayKey(toAppDateString(from))
  let nextTo = appDateFromDayKey(toAppDateString(to))
  if (toAppDateString(nextFrom) > todayKey) nextFrom = today
  if (toAppDateString(nextTo) > todayKey) nextTo = today
  if (toAppDateString(nextTo) < toAppDateString(nextFrom)) nextTo = nextFrom
  return { from: nextFrom, to: nextTo }
}

export function setRangeStart(from: Date, current: LocalDateRange): LocalDateRange {
  return normalizeLocalDateRange(from, current.to)
}

export function setRangeEnd(to: Date, current: LocalDateRange): LocalDateRange {
  return normalizeLocalDateRange(current.from, to)
}

export function isBeforeLocalDay(date: Date, other: Date): boolean {
  return toAppDateString(date) < toAppDateString(other)
}

export function isAfterLocalDay(date: Date, other: Date): boolean {
  return toAppDateString(date) > toAppDateString(other)
}
