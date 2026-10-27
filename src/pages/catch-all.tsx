import { Navigate } from "react-router"

import { LoadingScreen } from "@/components/loading-screen"
import { useSession } from "@/hooks/use-session"

export function CatchAll() {
  const session = useSession()

  if (session.status === "loading") {
    return <LoadingScreen />
  }
  if (session.status === "authenticated") {
    return <Navigate to="/" replace />
  }
  return <Navigate to="/login" replace />
}
