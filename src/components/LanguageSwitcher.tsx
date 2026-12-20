
import { useTranslation } from "react-i18next";

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  const handleLanguageChange = (value: string) => {
    i18n.changeLanguage(value);
  };

  return (
    <div className="language-switcher">
      <label htmlFor="labhsutra-language">
        {t("common.language")}
      </label>

      <select
        id="labhsutra-language"
        value={i18n.resolvedLanguage || "en"}
        onChange={(event) => handleLanguageChange(event.target.value)}
        aria-label={t("common.selectLanguage")}
      >
        <option value="en">English</option>
        <option value="te">తెలుగు</option>
        <option value="hi">हिन्दी</option>
      </select>
    </div>
  );
}
