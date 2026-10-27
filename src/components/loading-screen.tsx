import { Loader2 } from "lucide-react"
import { useTranslation } from "react-i18next"

export function LoadingScreen() {
  const { t } = useTranslation("common")

  return (
    <div className="flex min-h-svh items-center justify-center bg-background text-foreground">
      <Loader2 className="size-6 animate-spin" aria-label={t("loading")} />
    </div>
  )
}
