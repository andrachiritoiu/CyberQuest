import { BookOpen, ShieldCheck } from "lucide-react";
import { Card } from "../components/ui/card";
import { SeniorShell } from "../components/senior/SeniorShell";
import { useTranslation } from "../hooks/useTranslation";

export function SeniorLearnPage() {
  const { t } = useTranslation();
  const tips = [t("senior.tips.1"), t("senior.tips.2"), t("senior.tips.3")];

  return (
    <SeniorShell
      title={t("senior.learn.title")}
      subtitle={t("senior.learn.subtitle")}
    >
      <div className="grid gap-4">
        {tips.map((tip, index) => (
          <Card key={tip} className="p-6 sm:p-7">
            <div className="flex items-start gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mint-400/10 text-mint-400 ring-1 ring-inset ring-mint-400/25">
                <ShieldCheck className="h-7 w-7" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-500">
                  {t("senior.learn.tip", { number: index + 1 })}
                </p>
                <p className="mt-2 text-xl leading-relaxed text-ink-200">
                  {tip}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="flex items-start gap-4 p-6">
        <BookOpen
          className="mt-0.5 h-6 w-6 shrink-0 text-aqua-300"
          aria-hidden="true"
        />
        <p className="text-lg leading-relaxed text-ink-400">
          {t("senior.learn.moreComing")}
        </p>
      </Card>
    </SeniorShell>
  );
}
