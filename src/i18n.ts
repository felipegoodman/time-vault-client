import i18n from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"

import enAuth from "./locales/en/auth.json"
import enCommon from "./locales/en/common.json"
import enTimer from "./locales/en/timer.json"
import esAuth from "./locales/es/auth.json"
import esCommon from "./locales/es/common.json"
import esTimer from "./locales/es/timer.json"

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: "en",
    ns: ["common", "auth", "timer"],
    defaultNS: "common",
    resources: {
      en: { common: enCommon, auth: enAuth, timer: enTimer },
      es: { common: esCommon, auth: esAuth, timer: esTimer },
    },
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "i18nextLng",
      caches: ["localStorage"],
    },
  })

export default i18n
