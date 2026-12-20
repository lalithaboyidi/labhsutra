import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import te from "./locales/te.json";
import hi from "./locales/hi.json";

const supportedLanguages = ["en", "te", "hi"] as const;
const savedLanguage = (() => {
  try {
    const stored = localStorage.getItem("labhsutra-language");
    return supportedLanguages.find((language) => language === stored) ?? "en";
  } catch {
    return "en";
  }
})();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    te: { translation: te },
    hi: { translation: hi },
  },
  lng: savedLanguage,
  fallbackLng: "en",
  supportedLngs: ["en", "te", "hi"],
  interpolation: { escapeValue: false },
});

i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
  try {
    localStorage.setItem("labhsutra-language", language);
  } catch {
    // Keep the current session usable when browser storage is unavailable.
  }
});

document.documentElement.lang = savedLanguage;

export default i18n;
