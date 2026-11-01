import { CalendarIcon, Clock } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { isFutureLocalDay, pad, toIsoDate } from "@/lib/time"
import { cn } from "@/lib/utils"

const hours = Array.from({ length: 24 }, (_, hour) => pad(hour))
const minutes = Array.from({ length: 60 }, (_, minute) => pad(minute))

export function DatePickerField({
  id,
  value,
  onChange,
}: {
  id?: string
  value: Date
  onChange: (value: Date) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-full justify-start font-normal"
        >
          <CalendarIcon />
          {toIsoDate(value)}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={(day) => {
            if (!day) return
            onChange(day)
            setOpen(false)
          }}
          disabled={(day) => isFutureLocalDay(day)}
        />
      </PopoverContent>
    </Popover>
  )
}

export function TimePickerField({
  id,
  value,
  onChange,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [hour = "09", minute = "00"] = value.split(":")

  function scrollIntoColumn(node: HTMLButtonElement | null) {
    const parent = node?.parentElement
    if (!node || !parent) return
    parent.scrollTop = node.offsetTop - parent.clientHeight / 2 + node.clientHeight / 2
  }

  function choose(nextHour: string, nextMinute: string) {
    onChange(`${nextHour}:${nextMinute}`)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-full justify-start font-normal"
        >
          <Clock />
          {`${hour}:${minute}`}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <div className="flex gap-2">
          <div className="max-h-56 overflow-y-auto">
            {hours.map((item) => (
              <button
                key={item}
                ref={item === hour ? scrollIntoColumn : undefined}
                type="button"
                className={cn(
                  "block w-12 rounded-md px-2 py-1 text-left text-sm hover:bg-muted",
                  item === hour && "bg-muted font-medium",
                )}
                onClick={() => choose(item, minute)}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="max-h-56 overflow-y-auto">
            {minutes.map((item) => (
              <button
                key={item}
                ref={item === minute ? scrollIntoColumn : undefined}
                type="button"
                className={cn(
                  "block w-12 rounded-md px-2 py-1 text-left text-sm hover:bg-muted",
                  item === minute && "bg-muted font-medium",
                )}
                onClick={() => choose(hour, item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
