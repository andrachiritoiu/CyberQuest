import {
  BookOpen,
  ChevronRight,
  Home,
  MessageCircleWarning,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SeniorShell } from "../components/senior/SeniorShell";
import { Card } from "../components/ui/card";
import { useTranslation } from "../hooks/useTranslation";

const ACTIONS = [
  {
    to: "/senior/message",
    icon: MessageCircleWarning,
    titleKey: "senior.home.action.message.title",
    descriptionKey: "senior.home.action.message.description",
    iconClass:
      "bg-violette-400/10 text-violette-300 ring-violette-400/25",
  },
  {
    to: "/senior/network",
    icon: Home,
    titleKey: "senior.home.action.network.title",
    descriptionKey: "senior.home.action.network.description",
    iconClass: "bg-aqua-400/10 text-aqua-300 ring-aqua-400/25",
  },
  {
    to: "/senior/learn",
    icon: BookOpen,
    titleKey: "senior.home.action.learn.title",
    descriptionKey: "senior.home.action.learn.description",
    iconClass: "bg-mint-400/10 text-mint-400 ring-mint-400/25",
  },
] as const;

export function SeniorHomePage() {
  const { t } = useTranslation();

  return (
    <SeniorShell
      title={t("senior.brandEyebrow")}
      subtitle={t("senior.home.subtitle")}
    >
      <section>
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {t("senior.home.title")}
          </h2>
        </div>
      </section>

      <div className="grid gap-4">
        {ACTIONS.map(({ to, icon: Icon, titleKey, descriptionKey, iconClass }) => (
          <Card key={to} interactive className="overflow-hidden p-0">
            <Link
              to={to}
              className="focus-ring flex min-h-36 items-center gap-5 rounded-2xl p-6 sm:p-7"
            >
              <span
                className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${iconClass}`}
              >
                <Icon className="h-8 w-8" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-2xl font-semibold leading-snug text-white">
                  {t(titleKey)}
                </span>
                <span className="mt-1 block text-lg leading-relaxed text-ink-300">
                  {t(descriptionKey)}
                </span>
              </span>
              <ChevronRight
                className="h-7 w-7 shrink-0 text-ink-400"
                aria-hidden="true"
              />
            </Link>
          </Card>
        ))}
      </div>
    </SeniorShell>
  );
}
