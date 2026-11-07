import {
  LoaderCircle,
  ShieldAlert,
  ShieldQuestion,
} from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import type { AppMode, ScanResult } from "../../types";
import { Card } from "../ui/card";

interface ScanStatusViewProps {
  scan: ScanResult;
  mode: AppMode;
}

export function ScanStatusView({ scan, mode }: ScanStatusViewProps) {
  const { t } = useTranslation();

  if (scan.status === "running") {
    return (
      <Card
        role="status"
        aria-live="polite"
        className="flex items-start gap-4 p-6"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
          <LoaderCircle
            className="h-5 w-5 animate-spin"
            aria-hidden="true"
          />
        </span>
        <div>
          <h2 className="text-base font-semibold text-white">
            {t("scan.running.title")}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-300">
            {t("scan.running.body")}
          </p>
        </div>
      </Card>
    );
  }

  if (scan.status === "failed") {
    return (
      <Card role="alert" className="flex items-start gap-4 p-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-berry-400/10 text-berry-400 ring-1 ring-inset ring-berry-400/25">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-white">
            {t("scan.failed.title")}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-300">
            {t(
              mode === "family"
                ? "scan.failed.bodyFamily"
                : "scan.failed.bodyEnterprise",
            )}
          </p>
          {mode === "enterprise" && scan.error ? (
            <div className="mt-3 rounded-xl border border-line/60 bg-night-800/50 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
                {t("scan.failed.errorLabel")}
              </p>
              <p className="mt-1 break-words font-mono text-[11px] leading-relaxed text-ink-300">
                {scan.error}
              </p>
            </div>
          ) : null}
        </div>
      </Card>
    );
  }

  return (
    <Card role="status" className="flex items-start gap-4 p-6">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/80">
        <ShieldQuestion className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-base font-semibold text-white">
          {t("scan.unknown.title")}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-300">
          {t("scan.unknown.body")}
        </p>
      </div>
    </Card>
  );
}
