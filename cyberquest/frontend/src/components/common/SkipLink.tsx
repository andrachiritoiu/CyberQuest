import { useTranslation } from "../../hooks/useTranslation";

export function SkipLink() {
  const { t } = useTranslation();

  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-aqua-400 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-night-950 focus:outline-none focus:ring-2 focus:ring-aqua-300 focus:ring-offset-2 focus:ring-offset-night-950"
    >
      {t("common.skipToContent")}
    </a>
  );
}
