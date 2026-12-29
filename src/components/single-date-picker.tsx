import { type Locale } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { useState, type ReactNode } from "react"
import type { DateValue } from "react-aria-components"
import { I18nProvider } from "react-aria-components"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  calendarDateToDate,
  dateToCalendarDate,
  dateValueToDate,
} from "@/lib/calendar-bridge"
import {
  datePickerNavStart,
  isAfterLocalDay,
  isBeforeLocalDay,
  startOfLocalToday,
} from "@/lib/date-range"
import { formatAppDate, isFutureAppDay, toAppDateString } from "@/lib/time"
import { cn } from "@/lib/utils"

export type DateLabelFormat = "iso" | "medium"

type SingleDatePickerProps = {
  value: Date
  onChange: (value: Date) => void
  locale: Locale
  i18nLanguage: string
  /** Visible label above the trigger; omit in compact toolbars. */
  label?: string
  /** Short label inside the trigger (e.g. From · 2026-12-15). */
  buttonLabel?: string
  ariaLabel: string
  triggerId?: string
  triggerClassName?: string
  align?: "start" | "center" | "end"
  labelFormat?: DateLabelFormat
  minDate?: Date
  maxDate?: Date
}

function formatDateLabel(
  date: Date,
  locale: Locale,
  labelFormat: DateLabelFormat,
): string {
  if (labelFormat === "iso") return toAppDateString(date)
  return formatAppDate(date.toISOString(), "MMM d, yyyy", locale)
}

export function SingleDatePicker({
  value,
  onChange,
  locale,
  i18nLanguage,
  label,
  buttonLabel,
  ariaLabel,
  triggerId,
  triggerClassName,
  align = "start",
  labelFormat = "iso",
  minDate,
  maxDate,
}: SingleDatePickerProps) {
  const [open, setOpen] = useState(false)
  const today = startOfLocalToday()
  const navStart = datePickerNavStart()
  const min = minDate ?? navStart
  const max = maxDate ?? today

  const minValue = dateToCalendarDate(min)
  const maxValue = dateToCalendarDate(max > today ? today : max)

  const dateText = formatDateLabel(value, locale, labelFormat)
  const triggerAriaLabel = buttonLabel
    ? `${buttonLabel}: ${dateText}`
    : ariaLabel

  function isUnavailable(date: DateValue) {
    const local = dateValueToDate(date)
    return (
      isFutureAppDay(local) ||
      isBeforeLocalDay(local, min) ||
      isAfterLocalDay(local, max)
    )
  }

  return (
    <OptionalField label={label}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={triggerId}
            type="button"
            variant="outline"
            aria-label={triggerAriaLabel}
            className={cn(
              "justify-start gap-1.5 px-2.5 font-normal",
              triggerClassName,
            )}
          >
            <CalendarIcon />
            {buttonLabel ? (
              <span className="tabular-nums">
                <span className="font-medium">{buttonLabel}:</span> {dateText}
              </span>
            ) : (
              <span className="tabular-nums">{dateText}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align={align}>
          <I18nProvider locale={i18nLanguage}>
            <Calendar
              aria-label={ariaLabel}
              captionLayout="dropdown"
              className="rounded-lg border"
              value={dateToCalendarDate(value)}
              minValue={minValue}
              maxValue={maxValue}
              isDateUnavailable={isUnavailable}
              onChange={(next) => {
                onChange(calendarDateToDate(next))
                setOpen(false)
              }}
            />
          </I18nProvider>
        </PopoverContent>
      </Popover>
    </OptionalField>
  )
}

function OptionalField({
  label,
  children,
}: {
  label?: string
  children: ReactNode
}) {
  if (!label) return <>{children}</>
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium leading-none">{label}</span>
      {children}
    </div>
  )
}