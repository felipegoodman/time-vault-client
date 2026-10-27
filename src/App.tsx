import { Route, Routes } from "react-router"

import { AppLayout } from "@/components/app-layout"
import {
  RequireAdmin,
  RequireAnonymous,
  RequireAuth,
} from "@/components/require-auth"
import { AdminPlaceholder } from "@/pages/admin-placeholder"
import { CatchAll } from "@/pages/catch-all"
import { HomePlaceholder } from "@/pages/home-placeholder"
import { LoginPage } from "@/pages/login-page"
import { RegisterPage } from "@/pages/register-page"

export default function App() {
  return (
    <Routes>
      <Route element={<RequireAnonymous />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePlaceholder />} />
          <Route element={<RequireAdmin />}>
            <Route
              path="/admin/projects"
              element={<AdminPlaceholder phase="04" />}
            />
            <Route
              path="/admin/analytics"
              element={<AdminPlaceholder phase="05" />}
            />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<CatchAll />} />
    </Routes>
  )
}
