export const TOKEN_KEY = "tt_access_token"

const tokenListeners = new Set<() => void>()

export function subscribeToken(listener: () => void): () => void {
  tokenListeners.add(listener)
  return () => {
    tokenListeners.delete(listener)
  }
}

function notifyTokenListeners(): void {
  for (const listener of tokenListeners) {
    listener()
  }
}

export function apiGapsEnabled(): boolean {
  return import.meta.env.VITE_USE_API_GAPS === "true"
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
  notifyTokenListeners()
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  notifyTokenListeners()
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

const baseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:8000"

function parseDetail(body: unknown): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail
    if (typeof detail === "string") {
      return detail
    }
    if (
      Array.isArray(detail) &&
      detail[0] &&
      typeof detail[0] === "object" &&
      "msg" in detail[0]
    ) {
      return String((detail[0] as { msg: unknown }).msg)
    }
  }
  return "Request failed"
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  const token = getToken()
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  const response = await fetch(`${baseUrl}${path}`, { ...init, headers })

  if (!response.ok) {
    let message = "Request failed"
    try {
      message = parseDetail(await response.json())
    } catch {
      // keep default
    }
    throw new ApiError(response.status, message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}
