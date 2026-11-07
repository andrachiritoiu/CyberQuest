import { ChevronDown, Languages } from "lucide-react";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import type { TranslationKey } from "../../i18n";
import type { Language } from "../../types";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

const OPTIONS: { value: Language; labelKey: TranslationKey }[] = [
  { value: "ro", labelKey: "lang.ro" },
  { value: "en", labelKey: "lang.en" },
];

export function LanguageSwitcher() {
  const { language, setLanguage } = usePreferences();
  const { t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={`${t("header.language")} ${language.toUpperCase()}`}
          className="h-9 gap-2 rounded-full border-line/70 bg-night-800/60 px-3"
        >
          <Languages
            className="size-3.5 text-ink-400"
            aria-hidden="true"
          />
          <span className="text-xs font-semibold uppercase tracking-wide">
            {language}
          </span>
          <ChevronDown
            className="size-3.5 text-ink-500"
            aria-hidden="true"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>{t("header.language")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {OPTIONS.map(({ value, labelKey }) => (
          <DropdownMenuCheckboxItem
            key={value}
            checked={language === value}
            onCheckedChange={() => setLanguage(value)}
          >
            <span className="font-semibold uppercase">{value}</span>
            <span className="text-ink-500">{t(labelKey)}</span>
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
