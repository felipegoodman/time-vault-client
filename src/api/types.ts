export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  is_admin: boolean
}

export interface Client {
  id: number
  name: string
  description: string | null
  archived_at: string | null
  project_count: number
}

export interface Project {
  id: number
  name: string
  description: string | null
  client_id: number
  client_name: string
  archived_at: string | null
  has_time_entries: boolean
}

export interface TimeEntry {
  id: number
  start_time: string
  end_time: string | null
  user_id: number
  project_id: number
  duration_seconds: number | null
  description: string | null
}

export interface PendingTimeEntry extends TimeEntry {
  pending: true
}

export interface HistoryResponse {
  items: TimeEntry[]
  page: number
  page_size: number
}

export interface AnalyticsRow {
  day: string
  project_id: number
  user_id: number
  total_seconds: number
}

export interface ReportEntry {
  id: number
  description: string | null
  project_name: string
  client_name: string
  start_time: string
  end_time: string
  duration_seconds: number
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export interface StartResponse {
  id: number
  start_time: string
}
