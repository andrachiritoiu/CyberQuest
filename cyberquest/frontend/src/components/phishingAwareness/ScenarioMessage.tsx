import {
  Mail,
  MessageSquare,
  MessagesSquare,
  type LucideIcon,
} from "lucide-react";
import type { TranslationKey } from "../../i18n";
import { useTranslation } from "../../hooks/useTranslation";
import type {
  AwarenessChannel,
  AwarenessScenario,
} from "../../lib/phishingAwareness/scenarios";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

const CHANNEL_ICONS: Record<AwarenessChannel, LucideIcon> = {
  sms: MessageSquare,
  chat: MessagesSquare,
  email: Mail,
};

const CHANNEL_KEYS: Record<AwarenessChannel, TranslationKey> = {
  sms: "phishingAwareness.channel.sms",
  chat: "phishingAwareness.channel.chat",
  email: "phishingAwareness.channel.email",
};

const CATEGORY_KEYS: Record<AwarenessScenario["category"], TranslationKey> = {
  banking: "phishingAwareness.category.banking",
  delivery: "phishingAwareness.category.delivery",
  prize: "phishingAwareness.category.prize",
  impersonation: "phishingAwareness.category.impersonation",
};

export function ScenarioMessage({
  scenario,
}: {
  scenario: AwarenessScenario;
}) {
  const { t, language } = useTranslation();
  const Icon = CHANNEL_ICONS[scenario.channel];

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center gap-3 border-b border-line/60 bg-night-800/50 p-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/70">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-ink-100">
              {scenario.sender}
            </p>
            <Badge variant="outline" className="text-[10px]">
              {t(CHANNEL_KEYS[scenario.channel])}
            </Badge>
            <Badge variant="outline" className="text-[10px]">
              {t(CATEGORY_KEYS[scenario.category])}
            </Badge>
          </div>
          <p className="mt-0.5 truncate font-mono text-[10px] text-ink-500">
            {t("phishingAwareness.senderLabel")}: {scenario.senderDetail}
          </p>
        </div>
      </div>

      {scenario.subject ? (
        <div className="border-b border-line/60 bg-night-800/30 px-4 py-2.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-500">
            {t("phishingAwareness.subjectLabel")}
          </p>
          <p className="mt-0.5 text-sm font-medium text-ink-100">
            {scenario.subject[language]}
          </p>
        </div>
      ) : null}

      <div className="p-4 sm:p-5">
        <div className="rounded-2xl border border-line/70 bg-night-850/70 px-4 py-3.5">
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-100">
            {scenario.message[language]}
          </p>
        </div>
        <p className="mt-2 text-[10px] text-ink-500">
          {t("phishingAwareness.fictionNote")}
        </p>
      </div>
    </Card>
  );
}
