import { EmptyState } from "../components/common/EmptyState";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingState } from "../components/common/LoadingState";
import { DashboardOverview } from "../components/dashboard/DashboardOverview";
import { usePreferences } from "../contexts/PreferencesContext";
import { useLatestScan } from "../hooks/useLatestScan";

export function DashboardPage() {
  const { mode } = usePreferences();
  const { data, isLoading, error, retry } = useLatestScan();

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={retry} />;
  }

  if (!data) {
    return <EmptyState />;
  }

  return <DashboardOverview scan={data} mode={mode} onRefresh={retry} />;
}
