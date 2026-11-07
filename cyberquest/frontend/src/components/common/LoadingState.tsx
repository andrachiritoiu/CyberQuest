import { useTranslation } from "../../hooks/useTranslation";
import { Card } from "../ui/card";

export function LoadingState() {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-6"
    >
      <div className="flex items-center gap-3 text-sm text-ink-300">
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-aqua-400/30 border-t-aqua-400"
        />
        {t("common.loading")}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <Card className="cq-skeleton h-56" />
        <Card className="cq-skeleton h-56" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="cq-skeleton h-44" />
        <Card className="cq-skeleton h-44" />
      </div>
      <Card className="cq-skeleton h-64" />
    </div>
  );
}
