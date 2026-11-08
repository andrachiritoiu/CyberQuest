import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { NetworkMapRoute } from "./features/network-map/NetworkMapRoute";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { AuthScreen, RequireAuth } from "./auth/AuthRouting";
import { AppLayout } from "./components/layout/AppLayout";
import { FamilyOnlyRoute } from "./components/routing/FamilyOnlyRoute";
import { NAV_ITEMS } from "./config/navigation";
import { MissionProgressProvider } from "./contexts/MissionProgressContext";
import { NotificationsProvider } from "./contexts/NotificationsContext";
import {
  PreferencesProvider,
  usePreferences,
} from "./contexts/PreferencesContext";
import { AccountSettingsPage } from "./pages/AccountSettingsPage";
import { AcademyGamePreviewPage } from "./pages/AcademyGamePreviewPage";
import { AcademyZonePage } from "./pages/AcademyZonePage";
import { ComingSoonPage } from "./pages/ComingSoonPage";
import { ConnectAgentPage } from "./pages/ConnectAgentPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DeviceDetailsPage } from "./pages/DeviceDetailsPage";
import { DevicesPage } from "./pages/DevicesPage";
import { FindingDetailPage } from "./pages/FindingDetailPage";
import { FindingsPage } from "./pages/FindingsPage";
import { KidsAcademyPage } from "./pages/KidsAcademyPage";
import { LogsEmailAnalysisPage } from "./pages/LogsEmailAnalysisPage";
import { MissionPage } from "./pages/MissionPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { PasswordHeroPage } from "./pages/PasswordHeroPage";
import { PhishingAwarenessPage } from "./pages/PhishingAwarenessPage";
import { PhishingDetectivePage } from "./pages/PhishingDetectivePage";
import { ScanDetailsPage } from "./pages/ScanDetailsPage";
import { ScanHistoryPage } from "./pages/ScanHistoryPage";
import { ScanPage } from "./pages/ScanPage";
import { SeniorGuidePage } from "./pages/SeniorGuidePage";
import { SeniorHomePage } from "./pages/SeniorHomePage";
import { SeniorLearnPage } from "./pages/SeniorLearnPage";
import { SeniorNetworkPage } from "./pages/SeniorNetworkPage";
import { SeniorPhishingCheckerPage } from "./pages/SeniorPhishingCheckerPage";
import { TopologyPage } from "./pages/TopologyPage";

const comingSoonRoutes = NAV_ITEMS.filter((item) => item.comingSoon);

function AccountModeSync() {
  const { user } = useAuth();
  const { setMode } = usePreferences();
  useEffect(() => {
    if (!user) {
      return;
    }
    setMode(user.account_type === "enterprise" ? "enterprise" : "family");
  }, [user, setMode]);
  return null;
}

function LegacyEducationRedirect() {
  const { mode } = usePreferences();
  return (
    <Navigate
      to={mode === "family" ? "/academy" : "/dashboard"}
      replace
    />
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <MissionProgressProvider>
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<AuthScreen />} />
              <Route path="/register" element={<AuthScreen register />} />
              <Route
                path="/*"
                element={
                  <RequireAuth>
                    <Workspace />
                  </RequireAuth>
                }
              />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </MissionProgressProvider>
    </PreferencesProvider>
  );
}

function Workspace() {
  return (
    <NotificationsProvider>
      <AccountModeSync />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/education" element={<LegacyEducationRedirect />} />

        <Route element={<AppLayout />}>
          <Route path="/management/agent" element={<ConnectAgentPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/scan/:scanId" element={<ScanDetailsPage />} />
          <Route path="/devices" element={<DevicesPage />} />
          <Route path="/network-map" element={<NetworkMapRoute />} />
          <Route path="/devices/:deviceId" element={<DeviceDetailsPage />} />
          <Route path="/topology" element={<TopologyPage />} />
          <Route path="/findings" element={<FindingsPage />} />
          <Route path="/findings/:findingId" element={<FindingDetailPage />} />
          <Route
            path="/phishing-awareness"
            element={<PhishingAwarenessPage />}
          />
          <Route path="/logs-email" element={<LogsEmailAnalysisPage />} />
          <Route path="/settings" element={<AccountSettingsPage />} />
          <Route path="/history" element={<ScanHistoryPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          <Route element={<FamilyOnlyRoute />}>
            <Route path="/academy" element={<KidsAcademyPage />} />
            <Route
              path="/academy/games/phishing-detective"
              element={<PhishingDetectivePage />}
            />
            <Route
              path="/academy/games/password-hero"
              element={<PasswordHeroPage />}
            />
            <Route
              path="/academy/games/:gameId"
              element={<AcademyGamePreviewPage />}
            />
            <Route
              path="/academy/zones/:zoneId"
              element={<AcademyZonePage />}
            />
            <Route path="/academy/mission" element={<MissionPage />} />
          </Route>

          {comingSoonRoutes.map((item) => (
            <Route
              key={item.path}
              path={item.path}
              element={<ComingSoonPage titleKey={item.labelKey} />}
            />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<FamilyOnlyRoute />}>
          <Route path="/senior" element={<SeniorHomePage />} />
          <Route path="/senior/network" element={<SeniorNetworkPage />} />
          <Route path="/senior/guide" element={<SeniorGuidePage />} />
          <Route
            path="/senior/message"
            element={<SeniorPhishingCheckerPage />}
          />
          <Route path="/senior/learn" element={<SeniorLearnPage />} />
        </Route>
      </Routes>
    </NotificationsProvider>
  );
}
