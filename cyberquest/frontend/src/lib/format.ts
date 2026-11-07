import { LOCALES } from "../i18n";
import type { Language, LocalizedText } from "../types";

export function formatDateTime(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(LOCALES[language], {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatFileSize(bytes: number, language: Language): string {
  const formatter = new Intl.NumberFormat(LOCALES[language], {
    maximumFractionDigits: 1,
  });
  if (bytes < 1024) {
    return `${formatter.format(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${formatter.format(bytes / 1024)} KB`;
  }
  return `${formatter.format(bytes / (1024 * 1024))} MB`;
}

/**
 * Resolves a backend-localized string. A missing translation falls back to the
 * other language rather than pretending a translation exists.
 */
export function localizeText(
  value: LocalizedText | null | undefined,
  language: Language,
): string {
  if (!value) {
    return "";
  }
  return (
    value[language]?.trim() ||
    value.en?.trim() ||
    value.ro?.trim() ||
    ""
  );
}
