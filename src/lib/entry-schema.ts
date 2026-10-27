import { z } from "zod"

import { durationFromFields, isFutureLocalDay } from "@/lib/time"

export const intervalSchema = z
  .object({
    project_id: z.number(),
    date: z.date(),
    start_time: z.string().regex(/^\d{2}:\d{2}$/),
    hours: z.number().min(0).max(24),
    minutes: z.number().min(0).max(59),
    description: z.string(),
  })
  .superRefine((values, ctx) => {
    if (isFutureLocalDay(values.date)) {
      ctx.addIssue({
        code: "custom",
        path: ["date"],
        message: "dateInFuture",
      })
    }
    if (durationFromFields(values.hours, values.minutes) < 60) {
      ctx.addIssue({
        code: "custom",
        path: ["minutes"],
        message: "durationTooShort",
      })
    }
  })

export type IntervalValues = z.infer<typeof intervalSchema>
