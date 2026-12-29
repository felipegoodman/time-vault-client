import { zodResolver } from "@hookform/resolvers/zod"
import { useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod"

import { login } from "@/api/auth"
import { ApiError, setToken } from "@/api/http"
import { me } from "@/api/users"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const schema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

type LoginValues = z.infer<typeof schema>

export function LoginPage() {
  const { t } = useTranslation("auth")
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  })

  async function onSubmit(values: LoginValues) {
    try {
      const token = await login(values)
      setToken(token.access_token)
      const user = await queryClient.fetchQuery({ queryKey: ["me"], queryFn: me })
      queryClient.setQueryData(["me"], user)
      void navigate("/")
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        form.setError("password", { message: error.message })
        return
      }
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-3 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t("loginTitle")}</CardTitle>
          <CardDescription>{t("loginDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="email">{t("email")}</Label>
              <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
              {form.formState.errors.email ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.email.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t("password")}</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...form.register("password")}
              />
              {form.formState.errors.password ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>
              {t("loginSubmit")}
            </Button>
          </form>
          <p className="mt-4 text-sm text-muted-foreground">
            {t("noAccount")}{" "}
            <Link className="underline" to="/register">
              {t("registerLink")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
