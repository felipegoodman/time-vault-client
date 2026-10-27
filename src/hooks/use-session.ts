import { useQuery } from "@tanstack/react-query"
import { useEffect, useSyncExternalStore } from "react"

import { ApiError, clearToken, getToken, subscribeToken } from "@/api/http"
import type { User } from "@/api/types"
import { me } from "@/api/users"

export type Session =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; user: User }

export function useSession(): Session {
  const token = useSyncExternalStore(subscribeToken, getToken, () => null)
  const query = useQuery({
    queryKey: ["me"],
    queryFn: me,
    enabled: Boolean(token),
    retry: false,
  })

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401) {
      clearToken()
    }
  }, [query.error])

  if (!token) {
    return { status: "anonymous" }
  }
  if (query.isPending) {
    return { status: "loading" }
  }
  if (query.data) {
    return { status: "authenticated", user: query.data }
  }
  return { status: "anonymous" }
}
