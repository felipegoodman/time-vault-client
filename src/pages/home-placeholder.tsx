import { useTranslation } from "react-i18next"

import { useSession } from "@/hooks/use-session"

export function HomePlaceholder() {
  const { t } = useTranslation("common")
  const session = useSession()

  if (session.status !== "authenticated") {
    return null
  }

  return (
    <p>
      {t("homePlaceholder", {
        name: `${session.user.first_name} ${session.user.last_name}`,
      })}
    </p>
  )
}
