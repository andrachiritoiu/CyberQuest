import { lazy, Suspense } from "react";
import { LoadingState } from "../../components/common/LoadingState";
const NetworkMapPage = lazy(() => import("./NetworkMapPage"));
/** Feature CSS and visualizations load only on this new route. */
export function NetworkMapRoute() {
  return <Suspense fallback={<LoadingState />}><NetworkMapPage /></Suspense>;
}
