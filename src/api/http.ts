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
  code: string

  constructor(status: number, message: string, code = "REQUEST_FAILED") {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

interface ApiEnvelope<T> {
  success: boolean
  data: T | null
  message: string
  error?: { code: string }
}

const baseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:8000"

function readEnvelope<T>(body: unknown): ApiEnvelope<T> | null {
  if (!body || typeof body !== "object" || !("success" in body) || !("data" in body)) {
    return null
  }
  return body as ApiEnvelope<T>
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
  const text = await response.text()
  let parsed: unknown = null
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = null
    }
  }
  const envelope = readEnvelope<T>(parsed)

  if (!response.ok || envelope?.success === false) {
    throw new ApiError(
      response.status,
      envelope?.message ?? "Request failed",
      envelope?.error?.code ?? "REQUEST_FAILED",
    )
  }

  if (response.status === 204) {
    return undefined as T
  }
  if (envelope === null) {
    throw new ApiError(response.status, "Unexpected response", "INVALID_RESPONSE")
  }

  return envelope.data as T
}
