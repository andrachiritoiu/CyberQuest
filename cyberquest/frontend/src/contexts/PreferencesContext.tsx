import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AppMode, Language, Theme } from "../types";

const MODE_STORAGE_KEY = "cyberquest.mode";
const LANGUAGE_STORAGE_KEY = "cyberquest.language";
const THEME_STORAGE_KEY = "cyberquest.theme";

interface PreferencesValue {
  mode: AppMode;
  language: Language;
  theme: Theme;
  setMode: (mode: AppMode) => void;
  setLanguage: (language: Language) => void;
  setTheme: (theme: Theme) => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

function readStoredMode(): AppMode {
  try {
    return window.localStorage.getItem(MODE_STORAGE_KEY) === "enterprise"
      ? "enterprise"
      : "family";
  } catch {
    return "family";
  }
}

function readStoredLanguage(): Language {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === "en"
      ? "en"
      : "ro";
  } catch {
    return "ro";
  }
}

function readStoredTheme(defaultMode: AppMode): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch {
    // Fall through to the mode-based default.
  }
  return defaultMode === "family" ? "light" : "dark";
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<AppMode>(readStoredMode);
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);
  const [theme, setThemeState] = useState<Theme>(() =>
    readStoredTheme(readStoredMode()),
  );

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.mode = mode;
    document.documentElement.dataset.theme = theme;
  }, [language, mode, theme]);

  const setMode = useCallback((next: AppMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable in private mode; the session still works.
    }
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable in private mode; the session still works.
    }
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable in private mode; the session still works.
    }
  }, []);

  const value = useMemo(
    () => ({ mode, language, theme, setMode, setLanguage, setTheme }),
    [mode, language, theme, setMode, setLanguage, setTheme],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used inside PreferencesProvider.");
  }
  return context;
}
