import { Moon, Sun } from "lucide-react";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import { Button } from "../ui/button";

export function ThemeSwitcher() {
  const { theme, setTheme } = usePreferences();
  const { t } = useTranslation();
  const nextTheme = theme === "light" ? "dark" : "light";
  const Icon = theme === "light" ? Moon : Sun;
  const label = t(
    nextTheme === "dark" ? "theme.switchToDark" : "theme.switchToLight",
  );

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => setTheme(nextTheme)}
      aria-label={label}
      title={label}
    >
      <Icon className="size-4" aria-hidden="true" />
    </Button>
  );
}
