import type { Locale } from "date-fns"

import {
  SingleDatePicker,
  type DateLabelFormat,
} from "@/components/single-date-picker"
import {
  setRangeEnd,
  setRangeStart,
  startOfLocalToday,
  type LocalDateRange,
} from "@/lib/date-range"
import { cn } from "@/lib/utils"

type DateRangeFieldsProps = {
  value: LocalDateRange
  onChange: (value: LocalDateRange) => void
  locale: Locale
  i18nLanguage: string
  startLabel: string
  endLabel: string
  startAriaLabel: string
  endAriaLabel: string
  startId?: string
  endId?: string
  className?: string
  startTriggerClassName?: string
  endTriggerClassName?: string
  align?: "start" | "center" | "end"
  labelFormat?: DateLabelFormat
  /** When set, show labels above each button (e.g. reports form). */
  showFieldLabels?: boolean
}

export function DateRangeFields({
  value,
  onChange,
  locale,
  i18nLanguage,
  startLabel,
  endLabel,
  startAriaLabel,
  endAriaLabel,
  startId,
  endId,
  className,
  startTriggerClassName,
  endTriggerClassName,
  align = "start",
  labelFormat = "iso",
  showFieldLabels = false,
}: DateRangeFieldsProps) {
  const today = startOfLocalToday()

  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-2",
        showFieldLabels && "grid gap-4 sm:grid-cols-2",
        className,
      )}
    >
      <SingleDatePicker
        value={value.from}
        locale={locale}
        i18nLanguage={i18nLanguage}
        label={showFieldLabels ? startLabel : undefined}
        buttonLabel={showFieldLabels ? undefined : startLabel}
        ariaLabel={startAriaLabel}
        triggerId={startId}
        triggerClassName={cn(showFieldLabels && "w-full", startTriggerClassName)}
        align={align}
        labelFormat={labelFormat}
        maxDate={value.to > today ? today : value.to}
        onChange={(from) => onChange(setRangeStart(from, value))}
      />
      <SingleDatePicker
        value={value.to}
        locale={locale}
        i18nLanguage={i18nLanguage}
        label={showFieldLabels ? endLabel : undefined}
        buttonLabel={showFieldLabels ? undefined : endLabel}
        ariaLabel={endAriaLabel}
        triggerId={endId}
        triggerClassName={cn(showFieldLabels && "w-full", endTriggerClassName)}
        align={align}
        labelFormat={labelFormat}
        minDate={value.from}
        maxDate={today}
        onChange={(to) => onChange(setRangeEnd(to, value))}
      />
    </div>
  )
}