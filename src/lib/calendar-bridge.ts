import {
  CalendarDate,
  type DateValue,
  parseDate,
  today,
} from "@internationalized/date"

import { APP_TIMEZONE } from "@/config/app-timezone"
import { appDateFromDayKey, toAppDateString } from "@/lib/time"

export function localToday(): CalendarDate {
  return today(APP_TIMEZONE)
}

export function dateToCalendarDate(value: Date): CalendarDate {
  const [year, month, day] = toAppDateString(value).split("-").map(Number)
  return new CalendarDate(year, month, day)
}

export function calendarDateToDate(value: CalendarDate): Date {
  return appDateFromDayKey(value.toString())
}

export function isoToCalendarDate(iso: string): CalendarDate {
  return parseDate(iso)
}

export function calendarDateToIso(value: CalendarDate): string {
  return value.toString()
}

export function dateValueToDate(value: DateValue): Date {
  return appDateFromDayKey(value.toString().slice(0, 10))
}
