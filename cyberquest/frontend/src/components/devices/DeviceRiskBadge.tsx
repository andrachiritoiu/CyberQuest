import { useTranslation } from "../../hooks/useTranslation";
import { RISK_LABEL_KEYS } from "../../lib/labels";
import type { DeviceRisk } from "../../types";
import { riskTone, StatusBadge } from "../common/StatusBadge";

export function DeviceRiskBadge({
  risk,
}: {
  risk: DeviceRisk | null | undefined;
}) {
  const { t } = useTranslation();

  if (!risk) {
    return <StatusBadge tone="neutral" label={t("devices.riskUnknown")} />;
  }

  return (
    <StatusBadge tone={riskTone(risk)} label={t(RISK_LABEL_KEYS[risk])} />
  );
}
