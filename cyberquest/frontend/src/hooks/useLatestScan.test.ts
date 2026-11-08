import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ScanResult } from "../types";

const fetchLatestScan = vi.fn();

vi.mock("../services/scanService", () => ({
  fetchLatestScan: () => fetchLatestScan(),
}));

import { useLatestScan } from "./useLatestScan";
import { POLL_INTERVAL_MS } from "./useSelectedScan";

function scan(status: ScanResult["status"]): ScanResult {
  return { scan_id: "1", status } as unknown as ScanResult;
}

beforeEach(() => {
  vi.useFakeTimers();
  fetchLatestScan.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useLatestScan polling", () => {
  it("keeps polling a running scan until it reaches a terminal status", async () => {
    let calls = 0;
    fetchLatestScan.mockImplementation(async () =>
      scan(++calls <= 3 ? "running" : "completed"),
    );

    const { result } = renderHook(() => useLatestScan());
    for (let i = 0; i <= 3 && result.current.data?.status !== "completed"; i += 1) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      });
    }

    expect(result.current.data?.status).toBe("completed");
    expect(calls).toBe(4);
  });

  it("stops polling once the latest scan is terminal", async () => {
    fetchLatestScan.mockResolvedValue(scan("completed"));

    renderHook(() => useLatestScan());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 5);
    });

    expect(fetchLatestScan).toHaveBeenCalledTimes(1);
  });

  it("stops polling after unmount", async () => {
    fetchLatestScan.mockResolvedValue(scan("running"));

    const { unmount } = renderHook(() => useLatestScan());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
    });
    const callsBeforeUnmount = fetchLatestScan.mock.calls.length;

    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 5);
    });

    expect(fetchLatestScan).toHaveBeenCalledTimes(callsBeforeUnmount);
  });
});
