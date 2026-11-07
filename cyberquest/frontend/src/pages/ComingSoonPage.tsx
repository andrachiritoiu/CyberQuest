import { ArrowLeft, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useTranslation } from "../hooks/useTranslation";
import type { TranslationKey } from "../i18n";

export function ComingSoonPage({ titleKey }: { titleKey: TranslationKey }) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-2xl py-10 sm:py-16">
      <Card className="relative overflow-hidden p-8 text-center sm:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(30rem_18rem_at_50%_-20%,rgba(34,211,238,0.12),transparent_70%)]"
        />
        <div className="relative">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400/20 to-violette-500/20 text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-aqua-300">
            {t("comingSoon.badge")}
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {t("comingSoon.title")}
          </h2>
          <p className="mt-1 text-sm font-medium text-ink-200">
            {t(titleKey)}
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-300">
            {t("comingSoon.body")}
          </p>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink-500">
            {t("comingSoon.hint")}
          </p>
          <Button asChild size="lg" className="mt-7">
            <Link to="/dashboard">
              <ArrowLeft aria-hidden="true" />
              {t("common.backToDashboard")}
            </Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
