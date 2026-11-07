import { useCallback, useEffect, useState } from "react";
import { fetchScanHistory } from "../services/scanService";
import type { ScanHistoryEntry } from "../types";

interface ScanHistoryState {
  entries: ScanHistoryEntry[];
  isLoading: boolean;
  error: Error | null;
}

const INITIAL_STATE: ScanHistoryState = {
  entries: [],
  isLoading: true,
  error: null,
};

export function useScanHistory() {
  const [state, setState] = useState<ScanHistoryState>(INITIAL_STATE);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((current) => ({
      ...current,
      isLoading: true,
      error: null,
    }));

    fetchScanHistory(requestId > 0)
      .then((entries) => {
        if (!cancelled) {
          setState({ entries, isLoading: false, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            entries: [],
            isLoading: false,
            error: error instanceof Error ? error : new Error(String(error)),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const retry = useCallback(() => {
    setRequestId((current) => current + 1);
  }, []);

  return { ...state, retry };
}
