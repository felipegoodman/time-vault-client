import i18n from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"

import enAnalytics from "./locales/en/analytics.json"
import enAuth from "./locales/en/auth.json"
import enClients from "./locales/en/clients.json"
import enCommon from "./locales/en/common.json"
import enProjects from "./locales/en/projects.json"
import enReports from "./locales/en/reports.json"
import enSettings from "./locales/en/settings.json"
import enTimer from "./locales/en/timer.json"
import esAnalytics from "./locales/es/analytics.json"
import esAuth from "./locales/es/auth.json"
import esClients from "./locales/es/clients.json"
import esCommon from "./locales/es/common.json"
import esProjects from "./locales/es/projects.json"
import esReports from "./locales/es/reports.json"
import esSettings from "./locales/es/settings.json"
import esTimer from "./locales/es/timer.json"

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: "en",
    ns: ["common", "auth", "timer", "projects", "clients", "analytics", "reports", "settings"],
    defaultNS: "common",
    resources: {
      en: {
        common: enCommon,
        auth: enAuth,
        timer: enTimer,
        projects: enProjects,
        clients: enClients,
        analytics: enAnalytics,
        reports: enReports,
        settings: enSettings,
      },
      es: {
        common: esCommon,
        auth: esAuth,
        timer: esTimer,
        projects: esProjects,
        clients: esClients,
        analytics: esAnalytics,
        reports: esReports,
        settings: esSettings,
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
