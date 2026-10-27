import { request } from "./http"
import type { Project, User } from "./types"

export function listProjects(): Promise<Project[]> {
  return request<Project[]>("/api/v1/projects")
}

export function createProject(body: {
  name: string
  description: string | null
}): Promise<Project> {
  return request<Project>("/api/v1/projects", {
    method: "POST",
    body: JSON.stringify(body),
  })
}

export function updateProject(
  projectId: number,
  body: { name?: string; description?: string | null },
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
