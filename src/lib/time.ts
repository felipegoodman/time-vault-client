import { format, type Locale } from "date-fns"
import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz"

import { APP_TIMEZONE } from "@/config/app-timezone"

export function pad(value: number): string {
  return String(value).padStart(2, "0")
}

export function formatClock(iso: string): string {
  return formatInTimeZone(iso, APP_TIMEZONE, "HH:mm")
}

export function formatDayHeading(iso: string, locale?: Locale): string {
  return formatInTimeZone(iso, APP_TIMEZONE, "PPP", locale ? { locale } : undefined)
}

export function formatAppDate(
  iso: string,
  pattern: string,
  locale?: Locale,
): string {
  return formatInTimeZone(
    iso,
    APP_TIMEZONE,
    pattern,
    locale ? { locale } : undefined,
  )
}

/** Civil day of a UTC instant in APP_TIMEZONE. */
export function appDayKey(iso: string): string {
  return formatInTimeZone(iso, APP_TIMEZONE, "yyyy-MM-dd")
}

/** @deprecated Use appDayKey. Kept while callers migrate. */
export const localDayKey = appDayKey

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  return `${pad(hours)}:${pad(minutes)}:${pad(rest)}`
}

/** Civil YYYY-MM-DD of a Date interpreted in APP_TIMEZONE. */
export function toAppDateString(value: Date): string {
  return formatInTimeZone(value, APP_TIMEZONE, "yyyy-MM-dd")
}

/** @deprecated Use toAppDateString. */
export const toIsoDate = toAppDateString

export function appDateFromDayKey(day: string): Date {
  return fromZonedTime(`${day}T00:00:00`, APP_TIMEZONE)
}

export function startOfAppToday(): Date {
  return appDateFromDayKey(appDayKey(new Date().toISOString()))
}

export function addAppDays(value: Date, days: number): Date {
  const zoned = toZonedTime(value, APP_TIMEZONE)
  zoned.setDate(zoned.getDate() + days)
  const key = format(zoned, "yyyy-MM-dd")
  return appDateFromDayKey(key)
}

export function startOfAppMonth(value: Date): Date {
  const key = toAppDateString(value)
  return appDateFromDayKey(`${key.slice(0, 8)}01`)
}

export function civilDaysBetween(from: Date, to: Date): number {
  const [fy, fm, fd] = toAppDateString(from).split("-").map(Number)
  const [ty, tm, td] = toAppDateString(to).split("-").map(Number)
  const start = Date.UTC(fy, fm - 1, fd)
  const end = Date.UTC(ty, tm - 1, td)
  return Math.round((end - start) / 86_400_000)
}

export function combineAppDateTimeToUtc(date: Date, time: string): string {
  const [hours, minutes] = time.split(":").map(Number)
  const day = toAppDateString(date)
  const clock = `${pad(hours)}:${pad(minutes)}:00`
  return fromZonedTime(`${day}T${clock}`, APP_TIMEZONE).toISOString()
}

/** @deprecated Use combineAppDateTimeToUtc. */
export const combineLocalIso = combineAppDateTimeToUtc

export function isFutureAppDay(date: Date): boolean {
  return toAppDateString(date) > toAppDateString(startOfAppToday())
}

/** @deprecated Use isFutureAppDay. */
export const isFutureLocalDay = isFutureAppDay

export function appDateFromIso(iso: string): Date {
  return appDateFromDayKey(appDayKey(iso))
}

export function secondsBetween(startIso: string, endIso: string): number {
  return Math.round(
    (new Date(endIso).getTime() - new Date(startIso).getTime()) / 1000,
  )
}
