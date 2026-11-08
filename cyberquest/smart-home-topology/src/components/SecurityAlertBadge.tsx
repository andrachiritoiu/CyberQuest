import type { Language, TopologyDevice } from '../types';
import { riskLevel } from '../graph/model';
import { t } from '../content/ui';
export function SecurityAlertBadge({device,language}:{device:TopologyDevice;language:Language}) {
 const level=riskLevel(device);
 return <span className={`sht-status sht-risk-${level}`}><i aria-hidden="true" />{t(level,language)}{device.findings.length>0 && <b>{device.findings.length}</b>}</span>;
}
