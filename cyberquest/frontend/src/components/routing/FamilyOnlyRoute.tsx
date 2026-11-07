import { Navigate, Outlet } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";

export function FamilyOnlyRoute() {
  const { mode } = usePreferences();

  if (mode !== "family") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
