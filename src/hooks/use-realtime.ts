import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useSyncExternalStore } from "react"

import { apiGapsEnabled, getToken, subscribeToken } from "@/api/http"
import { useSession } from "@/hooks/use-session"
import { applyEntryEvent, realtimeUrl, reconnectDelay } from "@/lib/realtime"

let currentSocket: WebSocket | null = null

export function closeRealtime(): void {
  currentSocket?.close()
  currentSocket = null
}

export function useRealtime(): void {
  const token = useSyncExternalStore(subscribeToken, getToken, () => null)
  const queryClient = useQueryClient()
  const session = useSession()
  const userId =
    session.status === "authenticated" ? session.user.id : undefined

  useEffect(() => {
    if (!token || !apiGapsEnabled()) {
      return
    }

    let closed = false
    let attempt = 0
    let timer: number | undefined
    let socket: WebSocket | null = null

    function connect() {
      if (closed) {
        return
      }
      socket = new WebSocket(realtimeUrl(token!))
      currentSocket = socket
      socket.onopen = () => {
        attempt = 0
      }
      socket.onmessage = (event) => {
        applyEntryEvent(queryClient, String(event.data), userId)
      }
      socket.onerror = () => {
        socket?.close()
      }
      socket.onclose = () => {
        if (currentSocket === socket) {
          currentSocket = null
        }
        if (closed) {
          return
        }
        timer = window.setTimeout(() => {
          connect()
        }, reconnectDelay(attempt))
        attempt += 1
      }
    }

    connect()

    return () => {
      closed = true
      window.clearTimeout(timer)
      socket?.close()
      if (currentSocket === socket) {
        currentSocket = null
      }
    }
  }, [queryClient, token, userId])
}
