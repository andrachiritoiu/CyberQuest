import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "../../hooks/useTranslation";

export type NotificationTone = "success" | "error" | "info";

const TONE_STYLES: Record<
  NotificationTone,
  { surface: string; accent: string; tile: string; icon: LucideIcon; title: string }
> = {
  success: {
    surface: "border-mint-400/25 bg-mint-400/[0.06]",
    accent: "bg-mint-400",
    tile: "bg-mint-400/10 text-mint-400 ring-mint-400/25",
    icon: CheckCircle2,
    title: "text-mint-400",
  },
  error: {
    surface: "border-berry-400/30 bg-berry-400/[0.06]",
    accent: "bg-berry-400",
    tile: "bg-berry-400/10 text-berry-400 ring-berry-400/25",
    icon: AlertTriangle,
    title: "text-berry-400",
  },
  info: {
    surface: "border-aqua-400/25 bg-aqua-400/[0.06]",
    accent: "bg-aqua-400",
    tile: "bg-aqua-400/10 text-aqua-300 ring-aqua-400/25",
    icon: Info,
    title: "text-aqua-200",
  },
};

interface NotificationProps {
  tone: NotificationTone;
  title: string;
  body?: string;
  detail?: string;
  onDismiss?: () => void;
  children?: ReactNode;
}

export function Notification({
  tone,
  title,
  body,
  detail,
  onDismiss,
  children,
}: NotificationProps) {
  const { t } = useTranslation();
  const style = TONE_STYLES[tone];
  const Icon = style.icon;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`relative flex items-start gap-3 overflow-hidden rounded-2xl border px-4 py-3.5 backdrop-blur-sm ${style.surface}`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-2.5 left-0 w-1 rounded-r-full ${style.accent}`}
      />
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${style.tile}`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${style.title}`}>{title}</p>
        {body ? (
          <p className="mt-0.5 text-xs leading-relaxed text-ink-300">{body}</p>
        ) : null}
        {detail ? (
          <p className="mt-2 break-words rounded-lg border border-line/60 bg-night-900/60 p-2.5 font-mono text-[11px] leading-relaxed text-ink-400">
            {detail}
          </p>
        ) : null}
        {children ? <div className="mt-3">{children}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t("common.close")}
          className="focus-ring rounded-lg p-1 text-ink-500 transition-colors hover:bg-white/5 hover:text-ink-200"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
