import { useQueryClient } from "@tanstack/react-query"
import { NavLink, Outlet, useNavigate } from "react-router"
import { useTranslation } from "react-i18next"

import { clearToken } from "@/api/http"
import { LanguageToggle } from "@/components/language-toggle"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { closeRealtime, useRealtime } from "@/hooks/use-realtime"
import { useSession } from "@/hooks/use-session"
import { cn } from "@/lib/utils"

export function AppLayout() {
  const { t } = useTranslation("common")
  const session = useSession()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  useRealtime()

  if (session.status !== "authenticated") {
    return null
  }

  const { user } = session
  const displayName = `${user.first_name} ${user.last_name}`

  function logout() {
    closeRealtime()
    clearToken()
    queryClient.clear()
    void navigate("/login")
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-3 py-3 md:px-6">
          <NavLink to="/" className="text-lg font-medium">
            {t("appName")}
          </NavLink>
          {user.is_admin ? (
            <nav className="flex items-center gap-2 text-sm">
              <NavLink
                to="/admin/projects"
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-2 py-1",
                    isActive && "bg-muted text-foreground",
                  )
                }
              >
                {t("navProjects")}
              </NavLink>
              <NavLink
                to="/admin/analytics"
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-2 py-1",
                    isActive && "bg-muted text-foreground",
                  )
                }
              >
                {t("navAnalytics")}
              </NavLink>
            </nav>
          ) : null}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <div className="text-right text-sm">
              <div>{displayName}</div>
              <div className="text-muted-foreground">{user.email}</div>
            </div>
            <Button variant="outline" onClick={logout}>
              {t("logout")}
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 md:px-6">
        <Outlet />
      </main>
    </div>
  )
}
