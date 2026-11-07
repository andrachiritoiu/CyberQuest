import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";

const ENTERPRISE_STROKES: Record<string, string> = {
  secure: "#34d399",
  attention: "#fcd34d",
  critical: "#fb7185",
};

const FAMILY_STROKES: Record<string, string> = {
  secure: "#059669",
  attention: "#d97706",
  critical: "#e11d48",
};

interface ScoreRingProps {
  /** Null renders an explicit unavailable state; never treated as zero. */
  score: number | null;
  status: string | null;
  size?: "sm" | "lg";
}

export function ScoreRing({ score, status, size = "lg" }: ScoreRingProps) {
  const { t } = useTranslation();
  const { mode } = usePreferences();
  const hasScore = typeof score === "number" && Number.isFinite(score);
  const normalized = hasScore ? Math.min(100, Math.max(0, score)) : null;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    normalized === null
      ? circumference
      : circumference * (1 - normalized / 100);
  const dimension = size === "lg" ? "h-44 w-44" : "h-28 w-28";
  const strokePalette =
    mode === "family" ? FAMILY_STROKES : ENTERPRISE_STROKES;
  const strokeColor =
    (status ? strokePalette[status.toLowerCase()] : undefined) ??
    "var(--color-ink-500)";

  const ariaLabel =
    normalized === null
      ? `${t("score.kicker")}: ${t("score.notAvailable")}`
      : `${t("score.kicker")}: ${normalized} ${t("dashboard.scoreOutOf")}`;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={`score-ring relative ${dimension} shrink-0`}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r="58"
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="1 7"
          className="stroke-line/70"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="9"
          className="stroke-night-700"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ color: strokeColor }}
          className="score-arc transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`${
            size === "lg" ? "text-5xl" : "text-2xl"
          } font-semibold tracking-tight text-white`}
        >
          {normalized === null ? "—" : normalized}
        </span>
        <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-ink-500">
          {normalized === null
            ? t("score.notAvailableShort")
            : t("dashboard.scoreOutOf")}
        </span>
      </div>
    </div>
  );
}
