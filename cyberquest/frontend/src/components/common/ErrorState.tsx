import { RefreshCw, ServerCrash } from "lucide-react";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

interface ErrorStateProps {
  error: Error;
  onRetry: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();
  const { mode } = usePreferences();

  return (
    <Card role="alert" className="mx-auto max-w-xl p-8 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-berry-400/10 text-berry-400 ring-1 ring-inset ring-berry-400/25">
        <ServerCrash className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-white">
        {t("common.errorTitle")}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-300">
        {t("common.errorBody")}
      </p>
      {mode === "enterprise" ? (
        <p className="mt-3 break-words rounded-lg border border-line/60 bg-night-800/60 px-3 py-2 font-mono text-[11px] leading-relaxed text-ink-500">
          {error.message}
        </p>
      ) : null}
      <Button onClick={onRetry} className="mt-5">
        <RefreshCw aria-hidden="true" />
        {t("common.retry")}
      </Button>
    </Card>
  );
}
