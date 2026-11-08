import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ScanResult } from "../types";

const fetchScanById = vi.fn();

vi.mock("../services/scanService", () => ({
  fetchScanById: (id: string) => fetchScanById(id),
  fetchScanSummaries: vi.fn(async () => []),
  pickLatestScan: vi.fn(() => null),
}));

import {
  MAX_POLL_ATTEMPTS,
  POLL_INTERVAL_MS,
  useSelectedScan,
} from "./useSelectedScan";

function scan(status: ScanResult["status"]): ScanResult {
  return { scan_id: "1", status } as unknown as ScanResult;
}

beforeEach(() => {
  vi.useFakeTimers();
  fetchScanById.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSelectedScan polling", () => {
  it("outlasts the backend worst case for a live scan (360 s TCP + 180 s UDP)", () => {
    expect(MAX_POLL_ATTEMPTS * POLL_INTERVAL_MS).toBeGreaterThanOrEqual(540_000);
  });

  it("reaches the terminal status of a scan that runs longer than five minutes", async () => {
    const runningPolls = 100; // ~400 s: over the former 75-attempt (~5 min) limit
    let calls = 0;
    fetchScanById.mockImplementation(async () =>
      scan(++calls <= runningPolls ? "running" : "completed"),
    );

    const { result } = renderHook(() => useSelectedScan("1"));
    for (let i = 0; i <= runningPolls && result.current.scan?.status !== "completed"; i += 1) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      });
    }

    expect(result.current.scan?.status).toBe("completed");
    expect(calls).toBe(runningPolls + 1);
  });

  it("stops polling once the scan is terminal", async () => {
    fetchScanById.mockResolvedValue(scan("failed"));

    renderHook(() => useSelectedScan("1"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 5);
    });

    expect(fetchScanById).toHaveBeenCalledTimes(1);
  });
});
