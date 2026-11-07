import { useCallback } from "react";
import { usePreferences } from "../contexts/PreferencesContext";
import {
  translate,
  type TranslationKey,
  type TranslationVars,
} from "../i18n";

export function useTranslation() {
  const { language } = usePreferences();

  const t = useCallback(
    (key: TranslationKey, vars?: TranslationVars) =>
      translate(language, key, vars),
    [language],
  );

  return { t, language };
}
