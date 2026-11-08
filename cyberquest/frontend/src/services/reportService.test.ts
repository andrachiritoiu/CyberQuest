import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import { downloadScanReport, reportFilename } from "./reportService";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("reportFilename", () => {
  it("follows the backend pattern and removes unsafe characters", () => {
    expect(reportFilename("12", "ro")).toBe(
      "cyberquest-scan-12-ro.pdf",
    );
    expect(reportFilename("../../etc/passwd", "en")).toBe(
      "cyberquest-scan-etcpasswd-en.pdf",
    );
    expect(reportFilename("", "en")).toBe("cyberquest-scan-scan-en.pdf");
  });
});

describe("downloadScanReport", () => {
  it("returns the PDF blob with the safe filename", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(new Blob(["%PDF-1.7"], { type: "application/pdf" }), {
          status: 200,
          headers: { "Content-Type": "application/pdf" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await downloadScanReport("7", "ro");
    expect(result.filename).toBe("cyberquest-scan-7-ro.pdf");
    expect(result.blob.size).toBeGreaterThan(0);
    expect(result.blob.type).toBe("application/pdf");
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      "/api/reports/7?lang=ro",
    );
  });

  it("rejects a successful response that is not a PDF", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response("<!DOCTYPE html>", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );

    await expect(downloadScanReport("7", "en")).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it("surfaces backend errors through the centralized client", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error_code: "NOT_FOUND",
            message_ro: "Negăsit",
            message_en: "Not found",
          }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    await expect(downloadScanReport("999", "en")).rejects.toMatchObject({
      status: 404,
      errorCode: "NOT_FOUND",
    });
  });

  it("rejects an empty report body", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response("", {
          status: 200,
          headers: { "Content-Type": "application/pdf" },
        }),
      ),
    );

    await expect(downloadScanReport("7", "en")).rejects.toBeInstanceOf(
      ApiError,
    );
  });
});
