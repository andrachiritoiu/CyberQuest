import { ShieldCheck } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import type { TranslationKey } from "../../i18n";
import {
  recommendationsFor,
} from "../../lib/phishing/analyzeMessage";
import type {
  PhishingAnalysis,
  RecommendationId,
} from "../../lib/phishing/types";

const RECOMMENDATION_KEYS: Record<RecommendationId, TranslationKey> = {
  doNotClick: "phishingCheck.rec.doNotClick",
  doNotShare: "phishingCheck.rec.doNotShare",
  doNotSendMoney: "phishingCheck.rec.doNotSendMoney",
  slowDown: "phishingCheck.rec.slowDown",
  verifyOfficial: "phishingCheck.rec.verifyOfficial",
  askTrusted: "phishingCheck.rec.askTrusted",
  noGuarantee: "phishingCheck.rec.noGuarantee",
};

export function SafetyRecommendations({
  analysis,
}: {
  analysis: PhishingAnalysis;
}) {
  const { t } = useTranslation();
  const recommendations = recommendationsFor(analysis);

  return (
    <div>
      <h3 className="text-xl font-semibold text-white">
        {t("phishingCheck.recommendationsTitle")}
      </h3>
      <ol className="mt-3 space-y-3">
        {recommendations.map((recommendation, index) => (
          <li
            key={recommendation}
            className="flex items-start gap-3 text-lg leading-relaxed text-ink-200"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-mint-400/10 text-mint-400 ring-1 ring-inset ring-mint-400/25">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="mr-1 font-semibold text-white">
                {index + 1}.
              </span>
              {t(RECOMMENDATION_KEYS[recommendation])}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
