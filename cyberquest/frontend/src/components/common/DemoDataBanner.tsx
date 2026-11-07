import { Sparkles } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";

export function DemoDataBanner() {
  const { t } = useTranslation();

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-aqua-400/25 bg-aqua-400/[0.06] px-4 py-3.5">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-aqua-400/15 text-aqua-300">
        <Sparkles className="h-4 w-4" aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm font-medium text-aqua-200">
          {t("common.demoBannerTitle")}
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-300">
          {t("common.demoBannerBody")}
        </p>
      </div>
    </div>
  );
}
