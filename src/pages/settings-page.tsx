import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { z } from "zod"

import { changePassword } from "@/api/auth"
import { ApiError } from "@/api/http"
import { LanguageToggle } from "@/components/language-toggle"
import { ThemeToggle } from "@/components/theme-toggle"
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
    current_password: z.string().min(1),
    new_password: z.string().min(8).max(72),
    confirm_password: z.string().min(8).max(72),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ["confirm_password"],
    message: "mismatch",
  })

type PasswordValues = z.infer<typeof schema>

export function SettingsPage() {
  const { t } = useTranslation("settings")
  const form = useForm<PasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  })

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-medium">{t("title")}</h1>
      <Card>
        <CardHeader>
          <CardTitle>{t("appearance")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <ThemeToggle />
          <LanguageToggle />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("passwordTitle")}</CardTitle>
          <CardDescription>{t("passwordDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="max-w-sm space-y-3"
            onSubmit={form.handleSubmit(async (values) => {
              try {
                await changePassword({
                  current_password: values.current_password,
                  new_password: values.new_password,
                })
                form.reset()
                toast.success(t("passwordChanged"))
              } catch (error) {
                toast.error(
                  error instanceof ApiError ? error.message : t("unexpectedError"),
                )
              }
            })}
          >
            <div className="space-y-2">
              <Label htmlFor="current-password">{t("currentPassword")}</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                {...form.register("current_password")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">{t("newPassword")}</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                {...form.register("new_password")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">{t("confirmPassword")}</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                {...form.register("confirm_password")}
              />
              {form.formState.errors.confirm_password ? (
                <p className="text-sm text-destructive">{t("passwordMismatch")}</p>
              ) : null}
            </div>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {t("savePassword")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
