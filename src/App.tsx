import { Route, Routes } from "react-router"

import { AppLayout } from "@/components/app-layout"
import {
  RequireAdmin,
  RequireAnonymous,
  RequireAuth,
} from "@/components/require-auth"
import { AdminAnalyticsPage } from "@/pages/admin-analytics-page"
import { AdminClientsPage } from "@/pages/admin-clients-page"
import { AdminProjectsPage } from "@/pages/admin-projects-page"
import { AdminReportsPage } from "@/pages/admin-reports-page"
import { CatchAll } from "@/pages/catch-all"
import { LoginPage } from "@/pages/login-page"
import { RegisterPage } from "@/pages/register-page"
import { SettingsPage } from "@/pages/settings-page"
import { TimeEntryPage } from "@/pages/time-entry-page"

export default function App() {
  return (
    <Routes>
      <Route element={<RequireAnonymous />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<TimeEntryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route element={<RequireAdmin />}>
            <Route
              path="/admin/projects"
              element={<AdminProjectsPage />}
            />
            <Route path="/admin/clients" element={<AdminClientsPage />} />
            <Route path="/admin/reports" element={<AdminReportsPage />} />
            <Route
              path="/admin/analytics"
              element={<AdminAnalyticsPage />}
            />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<CatchAll />} />
    </Routes>
  )
}
