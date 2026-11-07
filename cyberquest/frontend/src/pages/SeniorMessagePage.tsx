import { MessageCircleWarning } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Card } from "../components/ui/card";
import { SeniorShell } from "../components/senior/SeniorShell";
import { useTranslation } from "../hooks/useTranslation";

export function SeniorMessagePage() {
  const { t } = useTranslation();

  return (
    <SeniorShell
      title={t("senior.message.title")}
      subtitle={t("senior.message.pageSubtitle")}
    >
      <Card className="p-6 sm:p-7">
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-violette-400/10 text-violette-300 ring-1 ring-inset ring-violette-400/25">
            <MessageCircleWarning
              className="h-8 w-8"
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-semibold text-white">
                {t("senior.message.comingSoonTitle")}
              </h2>
              <Badge variant="outline">
                {t("senior.message.comingSoon")}
              </Badge>
            </div>
            <p className="mt-2 text-lg leading-relaxed text-ink-300">
              {t("senior.message.note")}
            </p>
          </div>
        </div>
      </Card>
    </SeniorShell>
  );
}
