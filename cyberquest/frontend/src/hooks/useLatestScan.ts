import { useCallback, useEffect, useState } from "react";
import { fetchLatestScan } from "../services/scanService";
import type { ScanResult } from "../types";

interface ScanState {
  data: ScanResult | null;
  isLoading: boolean;
  error: Error | null;
}

export function useLatestScan() {
  const [state, setState] = useState<ScanState>({
    data: null,
    isLoading: true,
    error: null,
  });
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((current) => ({ ...current, isLoading: true, error: null }));

    fetchLatestScan()
      .then((data) => {
        if (!cancelled) {
          setState({ data, isLoading: false, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            data: null,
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
