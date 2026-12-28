"use client"

import * as React from "react"
import { cva } from "class-variance-authority"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { cn } from "cn"
import {
  Button as AriaButton,
  Calendar as AriaCalendar,
  CalendarGridHeader as AriaCalendarGridHeader,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarHeaderCell,
  CalendarHeading,
  CalendarMonthPicker,
  CalendarYearPicker,
  type CalendarCellRenderProps,
  type CalendarProps,
  type DateValue,
} from "react-aria-components"

import { buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/calendar-select"

const cellVariants = cva(
  "group/day relative mt-2 aspect-square h-full w-full cursor-default rounded-(--cell-radius) p-0 text-center select-none [&:is(:last-child>[data-selected=true])>div]:rounded-r-(--cell-radius) [&:is(:first-child>[data-selected=true])>div]:rounded-l-(--cell-radius)",
  {
    variants: {
      isToday: {
        true: "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
      },
      isUnavailable: {
        true: "text-muted-foreground opacity-50 [&>div]:line-through",
      },
      isDisabled: {
        true: "text-muted-foreground opacity-50",
      },
      isOutsideMonth: {
        true: "text-muted-foreground aria-selected:text-muted-foreground",
      },
    },
  },
)

function Calendar<T extends DateValue, M extends "single" | "multiple" = "single">(
  props: Omit<CalendarProps<T, M>, "visibleDuration"> & {
    buttonVariant?: "default" | "outline" | "ghost" | "secondary" | "destructive" | "link"
    captionLayout?: "label" | "dropdown"
    numberOfMonths?: number
    headerFormat?: Intl.DateTimeFormatOptions
    renderCell?: (
      renderProps: CalendarCellRenderProps & {
        defaultChildren: React.ReactNode
      },
    ) => React.ReactNode
  },
) {
  const {
    captionLayout = "dropdown",
    buttonVariant = "ghost",
    numberOfMonths = 1,
    headerFormat,
    renderCell,
    className,
    ...rest
  } = props

  return (
    <AriaCalendar
      {...rest}
      data-slot="calendar"
      visibleDuration={{ months: numberOfMonths }}
      className={cn(
        "group/calendar w-fit bg-background p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
        className,
      )}
    >
      <CalendarInner
        captionLayout={captionLayout}
        buttonVariant={buttonVariant}
        numberOfMonths={numberOfMonths}
        headerFormat={headerFormat}
        renderCell={renderCell}
      />
    </AriaCalendar>
  )
}

function CalendarInner({
  captionLayout = "dropdown",
  buttonVariant = "ghost",
  numberOfMonths = 1,
  headerFormat,
  renderCell,
}: {
  buttonVariant?: "default" | "outline" | "ghost" | "secondary" | "destructive" | "link"
  captionLayout?: "label" | "dropdown"
  numberOfMonths?: number
  headerFormat?: Intl.DateTimeFormatOptions
  renderCell?: (
    renderProps: CalendarCellRenderProps & { defaultChildren: React.ReactNode },
  ) => React.ReactNode
}) {
  return (
    <div className="relative flex flex-col gap-4">
      <header className="absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1">
        <AriaButton
          slot="previous"
          className={cn(
            buttonVariants({ variant: buttonVariant, size: "icon" }),
            "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
          )}
        >
          <ChevronLeftIcon className="size-4" />
        </AriaButton>
        <AriaButton
          slot="next"
          className={cn(
            buttonVariants({ variant: buttonVariant, size: "icon" }),
            "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
          )}
        >
          <ChevronRightIcon className="size-4" />
        </AriaButton>
      </header>
      {Array.from({ length: numberOfMonths }, (_, i) => (
        <div key={i} className="flex w-full flex-col gap-4">
          <div className="flex h-(--cell-size) w-full items-center justify-center gap-1 px-(--cell-size)">
            {captionLayout === "dropdown" ? (
              <>
                <MonthDropdown format={headerFormat} />
                <YearDropdown format={headerFormat} />
              </>
            ) : (
              <CalendarHeading
                offset={{ months: i }}
                format={headerFormat}
                className="text-sm font-medium select-none"
              />
            )}
          </div>
          <CalendarGrid
            className="w-full border-collapse"
            offset={{ months: i }}
          >
            <AriaCalendarGridHeader>
              {(day) => (
                <CalendarHeaderCell className="rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none">
                  {day}
                </CalendarHeaderCell>
              )}
            </AriaCalendarGridHeader>
            <CalendarGridBody>
              {(date) => (
                <CalendarCell
                  date={date}
                  className={(renderProps) => cellVariants({ ...renderProps })}
                >
                  {(renderProps) => (
                    <div
                      data-selected-single={renderProps.isSelected}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "icon" }),
                        "relative isolate z-10 flex aspect-square h-full w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50 data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70",
                      )}
                    >
                      {renderCell
                        ? renderCell(renderProps)
                        : renderProps.defaultChildren}
                    </div>
                  )}
                </CalendarCell>
              )}
            </CalendarGridBody>
          </CalendarGrid>
        </div>
      ))}
    </div>
  )
}

function MonthDropdown({ format }: { format?: Intl.DateTimeFormatOptions }) {
  return (
    <CalendarMonthPicker format={format?.month}>
      {(props) => (
        <Select {...props} className="relative">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="min-w-0">
            <SelectGroup>
              {props.items.map((item) => (
                <SelectItem key={item.id} id={item.id}>
                  {item.formatted}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
    </CalendarMonthPicker>
  )
}

function YearDropdown({ format }: { format?: Intl.DateTimeFormatOptions }) {
  return (
    <CalendarYearPicker format={format}>
      {(props) => (
        <Select {...props} className="relative">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="min-w-0">
            {props.items.map((item) => (
              <SelectItem key={item.id} id={item.id}>
                {item.formatted}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </CalendarYearPicker>
  )
}

export { Calendar }