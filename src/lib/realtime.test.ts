import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it, vi } from "vitest"

import { applyEntryEvent } from "./realtime"

const entry = {
  id: 1,
  start_time: "2026-10-27T13:00:00Z",
  end_time: "2026-10-27T14:00:00Z",
  user_id: 7,
  project_id: 3,
  duration_seconds: 3600,
  description: null,
}

describe("applyEntryEvent", () => {
  it("invalidates history, active, and analytics on ENTRY_CREATED", () => {
    const queryClient = new QueryClient()
    const spy = vi.spyOn(queryClient, "invalidateQueries")

    applyEntryEvent(
      queryClient,
      JSON.stringify({ event: "ENTRY_CREATED", entry }),
    )

    expect(spy).toHaveBeenCalledWith({ queryKey: ["history"] })
    expect(spy).toHaveBeenCalledWith({ queryKey: ["active"] })
    expect(spy).toHaveBeenCalledWith({ queryKey: ["analytics"] })
    expect(spy).toHaveBeenCalledTimes(3)
  })

  it("ignores a malformed frame", () => {
    const queryClient = new QueryClient()
    const spy = vi.spyOn(queryClient, "invalidateQueries")

    applyEntryEvent(queryClient, "not-json")
    applyEntryEvent(queryClient, JSON.stringify({ hello: "world" }))

    expect(spy).not.toHaveBeenCalled()
  })
})
