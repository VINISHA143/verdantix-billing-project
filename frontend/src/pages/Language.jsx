import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import i18n from "../i18n";
import "./Language.css";

const LANGUAGE_KEY = "verdantix-selected-language";

const languages = [
  { code: "en-IN", name: "English", nativeName: "English", region: "India" },
  { code: "hi-IN", name: "Hindi", nativeName: "हिन्दी", region: "India" },
  { code: "te-IN", name: "Telugu", nativeName: "తెలుగు", region: "India" },
];

function getSavedLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);

    return languages.some((language) => language.code === saved)
      ? saved
      : "en-IN";
  } catch {
    return "en-IN";
  }
}

function Language() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [selectedLanguage, setSelectedLanguage] = useState(getSavedLanguage);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleContinue(event) {
    event.preventDefault();
    setError("");
    setIsSaving(true);

    try {
      localStorage.setItem(LANGUAGE_KEY, selectedLanguage);
      await i18n.changeLanguage(selectedLanguage);
      navigate("/dashboard", { replace: true });
    } catch {
      setError(t("nav.languageError"));
      setIsSaving(false);
    }
  }

  return (
    <main className="language-page">
      <section className="language-card">
        <div className="language-brand">
          <span className="language-brand-mark">V</span>
          <span>{t("nav.languageBrand")}</span>
        </div>

        <p className="language-eyebrow">{t("nav.languageSetup")}</p>
        <h1>{t("nav.languageTitle")}</h1>
        <p className="language-intro">
          {t("nav.languageIntro")}
        </p>

        <form onSubmit={handleContinue}>
          <div className="language-options">
            {languages.map((language) => (
              <label
                className={`language-option ${
                  selectedLanguage === language.code ? "selected" : ""
                }`}
                key={language.code}
              >
                <input
                  type="radio"
                  name="language"
                  value={language.code}
                  checked={selectedLanguage === language.code}
                  onChange={() => {
                    setSelectedLanguage(language.code);
                    setError("");
                  }}
                />

                <span className="language-option-copy">
                  <strong>{language.name}</strong>
                  <span lang={language.code}>{language.nativeName}</span>
                  <small>{t("nav.languageRegion")}</small>
                </span>

                <span className="language-check" aria-hidden="true">
                  ✓
                </span>
              </label>
            ))}
          </div>

          {error && (
            <p className="language-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="language-continue-button"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? t("nav.languageApplying") : t("nav.languageContinue")}
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p className="language-footnote">
          {t("nav.languageSavedNote")}
        </p>
      </section>
    </main>
  );
}

export default Language;
