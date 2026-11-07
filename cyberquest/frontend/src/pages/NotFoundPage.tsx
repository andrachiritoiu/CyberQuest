import { ArrowLeft, ShieldQuestion } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { useTranslation } from "../hooks/useTranslation";

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-xl py-14 text-center sm:py-20">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/80">
        <ShieldQuestion className="h-6 w-6" aria-hidden="true" />
      </span>
      <p
        aria-hidden="true"
        className="mt-6 text-5xl font-bold tracking-tight text-ink-500/30"
      >
        404
      </p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
        {t("notFound.title")}
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-400">
        {t("notFound.body")}
      </p>
      <Button asChild size="lg" className="mt-7">
        <Link to="/dashboard">
          <ArrowLeft aria-hidden="true" />
          {t("common.backToDashboard")}
        </Link>
      </Button>
    </div>
  );
}
