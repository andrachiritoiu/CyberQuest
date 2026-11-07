import type { Language } from "../types";
import { en } from "./en";
import { ro } from "./ro";

export type TranslationKey = keyof typeof en;
export type TranslationVars = Record<string, string | number>;

export const LOCALES: Record<Language, string> = {
  en: "en-GB",
  ro: "ro-RO",
};

const dictionaries: Record<Language, Record<TranslationKey, string>> = {
  en,
  ro,
};

export function translate(
  language: Language,
  key: TranslationKey,
  vars?: TranslationVars,
): string {
  const template = dictionaries[language][key];
  if (!vars) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}
