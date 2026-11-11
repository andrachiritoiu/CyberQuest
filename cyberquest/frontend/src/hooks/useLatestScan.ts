import { useCallback, useEffect, useState } from "react";
import { fetchLatestScan } from "../services/scanService";
import { MAX_POLL_ATTEMPTS, POLL_INTERVAL_MS } from "./useSelectedScan";
import type { ScanResult } from "../types";

interface ScanState {
  data: ScanResult | null;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Loads the latest scan for the dashboard. While that scan is running, it
 * re-polls with the same bounded timer as the scan details page so the
 * dashboard does not stay on "running" after the backend has finished.
 */
export function useLatestScan() {
  const [state, setState] = useState<ScanState>({
    data: null,
    isLoading: true,
    error: null,
  });
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pollAttempts = 0;

    const load = async (initial: boolean) => {
      if (initial) {
        setState((current) => ({ ...current, isLoading: true, error: null }));
      }

      try {
        const data = await fetchLatestScan();
        if (cancelled) {
          return;
        }
        setState({ data, isLoading: false, error: null });

        if (data.status === "running") {
          pollAttempts += 1;
          if (pollAttempts < MAX_POLL_ATTEMPTS) {
            timer = setTimeout(() => {
              timer = null;
              void load(false);
            }, POLL_INTERVAL_MS);
          }
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            data: null,
            isLoading: false,
            error: error instanceof Error ? error : new Error(String(error)),
          });
        }
      }
    };

    void load(true);

    return () => {
      cancelled = true;
      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, [requestId]);

  const retry = useCallback(() => {
    setRequestId((current) => current + 1);
  }, []);

  return { ...state, retry };
}
