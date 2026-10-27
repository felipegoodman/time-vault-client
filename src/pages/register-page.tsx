import { zodResolver } from "@hookform/resolvers/zod"
import { useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { z } from "zod"

import { login, register } from "@/api/auth"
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

const schema = z
  .object({
    email: z.email(),
    first_name: z.string().min(1).max(100),
    last_name: z.string().min(1).max(100),
    password: z.string().min(8).max(72),
    confirm_password: z.string().min(8).max(72),
  })
  .refine((values) => values.password === values.confirm_password, {
    path: ["confirm_password"],
    message: "mismatch",
  })

type RegisterValues = z.infer<typeof schema>

export function RegisterPage() {
  const { t } = useTranslation("auth")
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const form = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      first_name: "",
      last_name: "",
      password: "",
      confirm_password: "",
    },
  })

  async function onSubmit(values: RegisterValues) {
    try {
      await register({
        email: values.email,
        first_name: values.first_name,
        last_name: values.last_name,
        password: values.password,
      })
      const token = await login({
        email: values.email,
        password: values.password,
      })
      setToken(token.access_token)
      const user = await queryClient.fetchQuery({ queryKey: ["me"], queryFn: me })
      queryClient.setQueryData(["me"], user)
      void navigate("/")
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        form.setError("email", { message: error.message })
        return
      }
      toast.error(error instanceof ApiError ? error.message : t("unexpectedError"))
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-3 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t("registerTitle")}</CardTitle>
          <CardDescription>{t("registerDescription")}</CardDescription>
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
              <Label htmlFor="first_name">{t("firstName")}</Label>
              <Input id="first_name" autoComplete="given-name" {...form.register("first_name")} />
              {form.formState.errors.first_name ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.first_name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">{t("lastName")}</Label>
              <Input id="last_name" autoComplete="family-name" {...form.register("last_name")} />
              {form.formState.errors.last_name ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.last_name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t("password")}</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...form.register("password")}
              />
              {form.formState.errors.password ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm_password">{t("confirmPassword")}</Label>
              <Input
                id="confirm_password"
                type="password"
                autoComplete="new-password"
                {...form.register("confirm_password")}
              />
              {form.formState.errors.confirm_password ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.confirm_password.message === "mismatch"
                    ? t("passwordMismatch")
                    : form.formState.errors.confirm_password.message}
                </p>
              ) : null}
            </div>
            <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>
              {t("registerSubmit")}
            </Button>
          </form>
          <p className="mt-4 text-sm text-muted-foreground">
            {t("hasAccount")}{" "}
            <Link className="underline" to="/login">
              {t("loginLink")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
