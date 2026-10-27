import { request } from "./http"
import type { User } from "./types"

export function me(): Promise<User> {
  return request<User>("/api/v1/users/me")
}

export function listUsers(
  limit = 100,
  offset = 0,
): Promise<User[]> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  })
  return request<User[]>(`/api/v1/users?${params}`)
}
