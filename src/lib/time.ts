import { format, isAfter, startOfDay } from "date-fns"

export function pad(value: number): string {
  return String(value).padStart(2, "0")
}

export function formatClock(iso: string): string {
  return format(new Date(iso), "HH:mm")
}

export function formatDayHeading(iso: string): string {
  return format(new Date(iso), "PPP")
}

export function localDayKey(iso: string): string {
  return format(new Date(iso), "yyyy-MM-dd")
}

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  return `${pad(hours)}:${pad(minutes)}:${pad(rest)}`
}

export function toIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd")
}

export function combineLocalIso(date: Date, time: string): string {
  const [hours, minutes] = time.split(":").map(Number)
  const local = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    hours,
    minutes,
    0,
    0,
  )
  return local.toISOString()
}

export function isFutureLocalDay(date: Date): boolean {
  return isAfter(startOfDay(date), startOfDay(new Date()))
}

export function secondsBetween(startIso: string, endIso: string): number {
  return Math.round(
    (new Date(endIso).getTime() - new Date(startIso).getTime()) / 1000,
  )
}
