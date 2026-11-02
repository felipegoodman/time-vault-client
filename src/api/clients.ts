import { request } from "./http"
import type { Client } from "./types"

export function listClients(options?: { includeArchived?: boolean }): Promise<Client[]> {
  const search = new URLSearchParams()
  if (options?.includeArchived) {
    search.set("include_archived", "true")
  }
  const query = search.toString()
  return request<Client[]>(`/api/v1/clients${query ? `?${query}` : ""}`)
}

export function createClient(body: {
  name: string
  description: string | null
}): Promise<Client> {
  return request<Client>("/api/v1/clients", {
    method: "POST",
    body: JSON.stringify(body),
  })
}

export function updateClient(
  clientId: number,
  body: { name?: string; description?: string | null },
): Promise<Client> {
  return request<Client>(`/api/v1/clients/${clientId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })
}

export function archiveClient(clientId: number): Promise<Client> {
  return request<Client>(`/api/v1/clients/${clientId}/archive`, { method: "POST" })
}

export function restoreClient(clientId: number): Promise<Client> {
  return request<Client>(`/api/v1/clients/${clientId}/restore`, { method: "POST" })
}

export function deleteClient(clientId: number): Promise<void> {
  return request<void>(`/api/v1/clients/${clientId}`, { method: "DELETE" })
}
