import { request } from "./http"
import type { TokenResponse, User } from "./types"

export function register(body: {
  email: string
  first_name: string
  last_name: string
  password: string
}): Promise<User> {
  return request<User>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  })
}

export function login(body: {
  email: string
  password: string
}): Promise<TokenResponse> {
  return request<TokenResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  })
}
