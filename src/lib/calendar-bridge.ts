import {
  CalendarDate,
  type DateValue,
  getLocalTimeZone,
  parseDate,
  today,
} from "@internationalized/date"

export function localToday(): CalendarDate {
  return today(getLocalTimeZone())
}

export function dateToCalendarDate(value: Date): CalendarDate {
  return new CalendarDate(
    value.getFullYear(),
    value.getMonth() + 1,
    value.getDate(),
  )
}

export function calendarDateToDate(value: CalendarDate): Date {
  return value.toDate(getLocalTimeZone())
}

export function isoToCalendarDate(iso: string): CalendarDate {
  return parseDate(iso)
}

export function calendarDateToIso(value: CalendarDate): string {
  return value.toString()
}

export function dateValueToDate(value: DateValue): Date {
  return value.toDate(getLocalTimeZone())
}
