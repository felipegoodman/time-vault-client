import { useTranslation } from "react-i18next"

export function AdminPlaceholder({ phase }: { phase: "04" | "05" }) {
  const { t } = useTranslation("common")
  return <p>{t("adminPlaceholder", { phase })}</p>
}
