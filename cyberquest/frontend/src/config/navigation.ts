import {
  Accessibility,
  Bell,
  FileSearch,
  Gamepad2,
  History,
  LayoutDashboard,
  MailWarning,
  MonitorSmartphone,
  Network,
  Radar,
  Settings,
  Plug,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import type { TranslationKey } from "../i18n";
import type { AppMode } from "../types";

export interface NavItem {
  group?: "management";
  path: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
  comingSoon: boolean;
}

const DASHBOARD: NavItem = {
  path: "/dashboard",
  labelKey: "nav.dashboard",
  icon: LayoutDashboard,
  comingSoon: false,
};

const SCAN: NavItem = {
  path: "/scan",
  labelKey: "nav.scan",
  icon: Radar,
  comingSoon: false,
};

const DEVICES: NavItem = {
  path: "/devices",
  labelKey: "nav.devices",
  icon: MonitorSmartphone,
  comingSoon: false,
};

const NETWORK_MAP: NavItem = {
  path: "/network-map",
  labelKey: "nav.networkMap",
  icon: Network,
  comingSoon: false,
};

const FINDINGS: NavItem = {
  path: "/findings",
  labelKey: "nav.findings",
  icon: ShieldAlert,
  comingSoon: false,
};

const TOPOLOGY: NavItem = {
  path: "/topology",
  labelKey: "nav.topology",
  icon: Network,
  comingSoon: false,
};

const PHISHING_AWARENESS: NavItem = {
  path: "/phishing-awareness",
  labelKey: "nav.phishingAwareness",
  icon: MailWarning,
  comingSoon: false,
};

const LOGS_EMAIL: NavItem = {
  path: "/logs-email",
  labelKey: "nav.logsEmail",
  icon: FileSearch,
  comingSoon: false,
};

const HISTORY: NavItem = {
  path: "/history",
  labelKey: "nav.history",
  icon: History,
  comingSoon: false,
};

const NOTIFICATIONS: NavItem = {
  path: "/notifications",
  labelKey: "nav.notifications",
  icon: Bell,
  comingSoon: false,
};

const ACADEMY: NavItem = {
  path: "/academy",
  labelKey: "nav.academy",
  icon: Gamepad2,
  comingSoon: false,
};

const SENIOR: NavItem = {
  path: "/senior",
  labelKey: "nav.senior",
  icon: Accessibility,
  comingSoon: false,
};

const SETTINGS: NavItem = {
  path: "/settings",
  labelKey: "nav.settings",
  icon: Settings,
  comingSoon: true,
};

const CONNECT_AGENT: NavItem = {
  path: "/management/agent",
  labelKey: "nav.connectAgent",
  icon: Plug,
  comingSoon: false,
  group: "management",
};

const ENTERPRISE_NAV: NavItem[] = [
  DASHBOARD,
  SCAN,
  DEVICES,
  TOPOLOGY,
  NETWORK_MAP,
  FINDINGS,
  LOGS_EMAIL,
  PHISHING_AWARENESS,
  HISTORY,
  NOTIFICATIONS,
  SETTINGS,
  CONNECT_AGENT,
];

const FAMILY_NAV: NavItem[] = [
  DASHBOARD,
  SCAN,
  DEVICES,
  NETWORK_MAP,
  HISTORY,
  ACADEMY,
  SENIOR,
  PHISHING_AWARENESS,
  SETTINGS,
  CONNECT_AGENT,
];

/** Superset used for route generation and page-title lookup. */
export const NAV_ITEMS: NavItem[] = [
  DASHBOARD,
  SCAN,
  DEVICES,
  TOPOLOGY,
  NETWORK_MAP,
  FINDINGS,
  LOGS_EMAIL,
  PHISHING_AWARENESS,
  HISTORY,
  NOTIFICATIONS,
  ACADEMY,
  SENIOR,
  SETTINGS,
  CONNECT_AGENT,
];

export function getNavItems(mode: AppMode): NavItem[] {
  return mode === "family" ? FAMILY_NAV : ENTERPRISE_NAV;
}

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  );
}

export function getPageTitleKey(pathname: string): TranslationKey {
  const item = findNavItem(pathname);
  return item ? item.labelKey : "page.notFound";
}
