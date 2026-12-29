const FALLBACK_TIMEZONE = "America/Bogota"

function isValidTimeZone(value: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: value })
    return true
  } catch {
    return false
  }
}

function resolveAppTimeZone(): string {
  const raw = import.meta.env.VITE_APP_TIMEZONE?.trim()
  if (!raw) {
    if (import.meta.env.DEV || import.meta.env.MODE === "test") {
      return FALLBACK_TIMEZONE
    }
    throw new Error("VITE_APP_TIMEZONE is required")
  }
  if (!isValidTimeZone(raw)) {
    throw new Error(`Invalid VITE_APP_TIMEZONE: ${raw}`)
  }
  return raw
}

export const APP_TIMEZONE = resolveAppTimeZone()
