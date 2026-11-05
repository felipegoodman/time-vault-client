import { useQueryClient } from "@tanstack/react-query"
import { NavLink, Outlet, useNavigate } from "react-router"
import { useTranslation } from "react-i18next"

import { clearToken } from "@/api/http"
import { closeRealtime, useRealtime } from "@/hooks/use-realtime"
import { useSession } from "@/hooks/use-session"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

function initials(firstName: string, lastName: string, email: string): string {
  const mark = `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase()
  if (mark.length === 2) return mark
  return email.slice(0, 2).toUpperCase()
}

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

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn("rounded-md px-2.5 py-1.5 text-sm", isActive && "bg-muted text-foreground")

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-3 py-3 md:px-6">
          <NavLink to="/" className="text-lg font-medium">
            {t("appName")}
          </NavLink>
          <nav className="ml-auto flex flex-wrap items-center justify-end gap-1">
            <NavLink to="/" className={linkClass} end>
              {t("navTime")}
            </NavLink>
            {user.is_admin ? (
              <>
                <NavLink to="/admin/projects" className={linkClass}>
                  {t("navProjects")}
                </NavLink>
                <NavLink to="/admin/clients" className={linkClass}>
                  {t("navClients")}
                </NavLink>
                <NavLink to="/admin/reports" className={linkClass}>
                  {t("navReports")}
                </NavLink>
                <NavLink to="/admin/analytics" className={linkClass}>
                  {t("navAnalytics")}
                </NavLink>
              </>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="ml-1 flex size-9 items-center justify-center rounded-full bg-muted text-sm font-medium"
                aria-label={displayName}
              >
                {initials(user.first_name, user.last_name, user.email)}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="text-sm font-normal break-all text-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void navigate("/settings")}>
                  {t("settings")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={logout}>{t("logout")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 md:px-6">
        <Outlet />
      </main>
    </div>
  )
}
