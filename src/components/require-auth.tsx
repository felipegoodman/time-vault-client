import { Navigate, Outlet } from "react-router"

import { LoadingScreen } from "@/components/loading-screen"
import { useSession } from "@/hooks/use-session"

export function RequireAuth() {
  const session = useSession()

  if (session.status === "loading") {
    return <LoadingScreen />
  }
  if (session.status === "anonymous") {
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}

export function RequireAdmin() {
  const session = useSession()

  if (session.status === "loading") {
    return <LoadingScreen />
  }
  if (session.status === "anonymous") {
    return <Navigate to="/login" replace />
  }
  if (!session.user.is_admin) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}

export function RequireAnonymous() {
  const session = useSession()

  if (session.status === "loading") {
    return <LoadingScreen />
  }
  if (session.status === "authenticated") {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
