import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../services/api";
import { fetchScanTrace } from "../services/scanService";
import type { ScanTrace } from "../types";

interface ScanTraceState {
  trace: ScanTrace | null;
  isLoading: boolean;
  error: Error | null;
  /** True when the backend did not record a trace or returned no stages. */
  unavailable: boolean;
}

const INITIAL_STATE: ScanTraceState = {
  trace: null,
  isLoading: true,
  error: null,
  unavailable: false,
};

/**
 * Loads the recorded backend trace. Demo scans and scans without a trace are
 * reported as unavailable instead of being reconstructed in the UI.
 */
export function useScanTrace(scanId: string | null) {
  const [state, setState] = useState<ScanTraceState>(INITIAL_STATE);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;

    if (!scanId) {
      setState({
        trace: null,
        isLoading: false,
        error: null,
        unavailable: true,
      });
      return;
    }

    setState((current) => ({
      ...current,
      isLoading: true,
      error: null,
      unavailable: false,
    }));

    fetchScanTrace(scanId)
      .then((trace) => {
        if (cancelled) {
          return;
        }
        const hasStages = trace.steps.length > 0;
        setState({
          trace: hasStages ? trace : null,
          isLoading: false,
          error: null,
          unavailable: !hasStages,
        });
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        const unavailable =
          error instanceof ApiError &&
          (error.status === 404 || error.status === 501);
        setState({
          trace: null,
          isLoading: false,
          error: unavailable
            ? null
            : error instanceof Error
              ? error
              : new Error(String(error)),
          unavailable,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [scanId, requestId]);

  const retry = useCallback(() => {
    setRequestId((current) => current + 1);
  }, []);

  return { ...state, retry };
}
