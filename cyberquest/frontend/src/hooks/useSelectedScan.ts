import { useCallback, useEffect, useState } from "react";
import {
  fetchScanById,
  fetchScanSummaries,
  pickLatestScan,
} from "../services/scanService";
import type { ScanResult } from "../types";

interface SelectedScanState {
  scan: ScanResult | null;
  resolvedScanId: string | null;
  isLoading: boolean;
  error: Error | null;
  noScans: boolean;
}

const INITIAL_STATE: SelectedScanState = {
  scan: null,
  resolvedScanId: null,
  isLoading: true,
  error: null,
  noScans: false,
};

export const POLL_INTERVAL_MS = 4000;
/**
 * Must outlast the backend's worst case for a live scan: Nmap TCP timeout
 * (360 s) + UDP timeout (180 s), see ProcessNmapRunner, plus a margin for
 * parsing and saving. With the former 75 attempts (~5 min), a slow scan
 * stayed "running" in the UI after the backend had finished.
 */
export const MAX_POLL_ATTEMPTS = Math.ceil((360 + 180 + 60) / (POLL_INTERVAL_MS / 1000));

/**
 * Loads a specific scan by scan_id, or resolves the latest scan through the
 * list endpoint when no scan is selected. While a scan is running, it polls
 * with a bounded, non-overlapping timer and stops on terminal/unmount.
 */
export function useSelectedScan(requestedScanId: string | null) {
  const [state, setState] = useState<SelectedScanState>(INITIAL_STATE);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pollAttempts = 0;

    const load = async (initial: boolean) => {
      if (initial) {
        setState((current) => ({
          ...current,
          isLoading: true,
          error: null,
          noScans: false,
        }));
      }

      try {
        let scanId = requestedScanId;
        if (!scanId) {
          const summaries = await fetchScanSummaries();
          scanId = pickLatestScan(summaries)?.scan_id ?? null;
        }

        if (!scanId) {
          if (!cancelled) {
            setState({
              scan: null,
              resolvedScanId: null,
              isLoading: false,
              error: null,
              noScans: true,
            });
          }
          return;
        }

        const scan = await fetchScanById(scanId);
        if (cancelled) {
          return;
        }

        setState({
          scan,
          resolvedScanId: scan.scan_id,
          isLoading: false,
          error: null,
          noScans: false,
        });

        if (scan.status === "running") {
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
            scan: null,
            resolvedScanId: null,
            isLoading: false,
            error: error instanceof Error ? error : new Error(String(error)),
            noScans: false,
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
  }, [requestedScanId, requestId]);

  const retry = useCallback(() => {
    setRequestId((current) => current + 1);
  }, []);

  return { ...state, retry };
}
