import { z } from "zod"

import { combineAppDateTimeToUtc, isFutureAppDay } from "@/lib/time"

const clock = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/)

export const intervalSchema = z
  .object({
    project_id: z.number(),
    date: z.date(),
    start_time: clock,
    end_time: clock,
    description: z.string(),
  })
  .superRefine((values, ctx) => {
    if (isFutureAppDay(values.date)) {
      ctx.addIssue({
        code: "custom",
        path: ["date"],
        message: "dateInFuture",
      })
    }
    const start = new Date(combineAppDateTimeToUtc(values.date, values.start_time))
    const end = new Date(combineAppDateTimeToUtc(values.date, values.end_time))
    const seconds = (end.getTime() - start.getTime()) / 1000
    if (seconds <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["end_time"],
        message: "endBeforeStart",
      })
      return
    }
    if (seconds < 60) {
      ctx.addIssue({
        code: "custom",
        path: ["end_time"],
        message: "durationTooShort",
      })
    }
  })

export type IntervalValues = z.infer<typeof intervalSchema>
