import i18n from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"

import enAnalytics from "./locales/en/analytics.json"
import enAuth from "./locales/en/auth.json"
import enCommon from "./locales/en/common.json"
import enProjects from "./locales/en/projects.json"
import enTimer from "./locales/en/timer.json"
import esAnalytics from "./locales/es/analytics.json"
import esAuth from "./locales/es/auth.json"
import esCommon from "./locales/es/common.json"
import esProjects from "./locales/es/projects.json"
import esTimer from "./locales/es/timer.json"

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: "en",
    ns: ["common", "auth", "timer", "projects", "analytics"],
    defaultNS: "common",
    resources: {
      en: {
        common: enCommon,
        auth: enAuth,
        timer: enTimer,
        projects: enProjects,
        analytics: enAnalytics,
      },
      es: {
        common: esCommon,
        auth: esAuth,
        timer: esTimer,
        projects: esProjects,
        analytics: esAnalytics,
      },
    },
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "i18nextLng",
      caches: ["localStorage"],
    },
  })

export default i18n
