import { request } from "./http"
import type { Project, User } from "./types"

export function projectLabel(project: Pick<Project, "client_name" | "name">): string {
  return `${project.client_name} / ${project.name}`
}

export function listProjects(options?: { includeArchived?: boolean }): Promise<Project[]> {
  const search = new URLSearchParams()
  if (options?.includeArchived) {
    search.set("include_archived", "true")
  }
  const query = search.toString()
  return request<Project[]>(`/api/v1/projects${query ? `?${query}` : ""}`)
}

export function createProject(body: {
  name: string
  description: string | null
  client_id: number
}): Promise<Project> {
  return request<Project>("/api/v1/projects", {
    method: "POST",
    body: JSON.stringify(body),
  })
}

export function updateProject(
  projectId: number,
  body: { name?: string; description?: string | null; client_id?: number },
): Promise<Project> {
  return request<Project>(`/api/v1/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })
}

export function listMembers(projectId: number): Promise<User[]> {
  return request<User[]>(`/api/v1/projects/${projectId}/members`)
}

export function addMember(projectId: number, userId: number): Promise<User> {
  return request<User>(`/api/v1/projects/${projectId}/members`, {
    method: "POST",
    body: JSON.stringify({ user_id: userId }),
  })
}

export function removeMember(projectId: number, userId: number): Promise<void> {
  return request<void>(`/api/v1/projects/${projectId}/members/${userId}`, {
    method: "DELETE",
  })
}

export function archiveProject(projectId: number): Promise<Project> {
  return request<Project>(`/api/v1/projects/${projectId}/archive`, { method: "POST" })
}

export function restoreProject(projectId: number): Promise<Project> {
  return request<Project>(`/api/v1/projects/${projectId}/restore`, { method: "POST" })
}

export function deleteProject(projectId: number): Promise<void> {
  return request<void>(`/api/v1/projects/${projectId}`, { method: "DELETE" })
}
