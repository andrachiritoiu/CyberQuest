import { ShieldCheck } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { Card } from "../ui/card";

export function EmptyState() {
  const { t } = useTranslation();

  return (
    <Card className="mx-auto max-w-xl p-8 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-white">
        {t("common.emptyTitle")}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-300">
        {t("common.emptyBody")}
      </p>
    </Card>
  );
}
