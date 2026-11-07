import { Building2, Users } from "lucide-react";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import { Switch } from "../ui/switch";

export function ModeSwitcher() {
  const { mode, setMode } = usePreferences();
  const { t } = useTranslation();
  const isEnterprise = mode === "enterprise";

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-line/70 bg-night-800/60 px-2.5 py-1.5 shadow-inner">
      <Users
        aria-hidden="true"
        className={`h-3.5 w-3.5 transition-colors ${
          isEnterprise ? "text-ink-500" : "text-aqua-300"
        }`}
      />
      <span
        className={`hidden text-xs font-medium sm:inline ${
          isEnterprise ? "text-ink-500" : "text-aqua-200"
        }`}
      >
        {t("mode.family")}
      </span>
      <Switch
        checked={isEnterprise}
        onCheckedChange={(checked) =>
          setMode(checked ? "enterprise" : "family")
        }
        aria-label={`${t("header.mode")}: ${
          isEnterprise ? t("mode.enterprise") : t("mode.family")
        }`}
      />
      <span
        className={`hidden text-xs font-medium sm:inline ${
          isEnterprise ? "text-aqua-200" : "text-ink-500"
        }`}
      >
        {t("mode.enterprise")}
      </span>
      <Building2
        aria-hidden="true"
        className={`h-3.5 w-3.5 transition-colors ${
          isEnterprise ? "text-aqua-300" : "text-ink-500"
        }`}
      />
    </div>
  );
}
