import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import {
  analyzeEml,
  EML_ANALYZE_ENDPOINT,
  normalizeEmlAnalysis,
} from "./emlService";

afterEach(() => {
  vi.unstubAllGlobals();
});

const FULL_RESPONSE = {
  clues: [
    {
      code: "LINK_DISPLAY_MISMATCH",
      strength: "high",
      evidence: "example-bank[.]test → login[.]example[.]invalid",
      explanation_ro: "Explicație",
      explanation_en: "Explanation",
    },
    {
      code: "SPF_FAIL",
      strength: "medium",
      evidence: "spf=fail",
      explanation_ro: "SPF",
      explanation_en: "SPF failed",
    },
  ],
  headers: {
    from: "s***@example-bank.test",
    reply_to: "r***@example.invalid",
    return_path: "b***@bulk.example.net",
    subject: "Urgent",
    date: "Mon, 2 Nov 2026 10:00:00 +0000",
    received_hops: 1,
  },
  links: [
    {
      display_domain: "example-bank[.]test",
      target_domain_defanged: "login[.]example[.]invalid",
      mismatch: true,
    },
  ],
  attachments: [
    {
      filename_sanitized: "factura.pdf.exe",
      declared_type: "application/octet-stream",
      size: 17,
    },
  ],
  authentication: { spf: "fail", dkim: "none", dmarc: "fail" },
  limitations: [
    { ro: "Limitare unu", en: "Limitation one" },
    { ro: "Limitare doi", en: "Limitation two" },
  ],
};

describe("normalizeEmlAnalysis", () => {
  it("maps every documented snake_case field", () => {
    const analysis = normalizeEmlAnalysis(FULL_RESPONSE);
    expect(analysis.partial).toBe(false);
    expect(analysis.clues).toEqual([
      {
        code: "LINK_DISPLAY_MISMATCH",
        strength: "high",
        evidence: "example-bank[.]test → login[.]example[.]invalid",
        explanation: { ro: "Explicație", en: "Explanation" },
      },
      {
        code: "SPF_FAIL",
        strength: "medium",
        evidence: "spf=fail",
        explanation: { ro: "SPF", en: "SPF failed" },
      },
    ]);
    expect(analysis.headers).toEqual({
      from: "s***@example-bank.test",
      replyTo: "r***@example.invalid",
      returnPath: "b***@bulk.example.net",
      subject: "Urgent",
      date: "Mon, 2 Nov 2026 10:00:00 +0000",
      receivedHops: 1,
    });
    expect(analysis.links[0]).toEqual({
      displayDomain: "example-bank[.]test",
      targetDomainDefanged: "login[.]example[.]invalid",
      mismatch: true,
    });
    expect(analysis.attachments[0]).toEqual({
      filenameSanitized: "factura.pdf.exe",
      declaredType: "application/octet-stream",
      size: 17,
    });
    expect(analysis.authentication).toEqual({
      spf: "fail",
      dkim: "none",
      dmarc: "fail",
    });
    expect(analysis.limitations).toHaveLength(2);
  });

  it("handles missing sections without inventing values", () => {
    const analysis = normalizeEmlAnalysis({ clues: [] });
    expect(analysis.partial).toBe(true);
    expect(analysis.clues).toEqual([]);
    expect(analysis.headers.from).toBeNull();
    expect(analysis.links).toEqual([]);
    expect(analysis.attachments).toEqual([]);
    expect(analysis.authentication).toEqual({
      spf: null,
      dkim: null,
      dmarc: null,
    });
    expect(analysis.limitations).toEqual([]);
  });

  it("handles a completely invalid response safely", () => {
    expect(normalizeEmlAnalysis("not-json")).toMatchObject({
      partial: true,
      clues: [],
      links: [],
      limitations: [],
    });
  });
});

describe("analyzeEml", () => {
  it("posts the documented multipart field with the confirm header", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        expect(init?.method).toBe("POST");
        expect(headers.get("X-CyberQuest-Confirm")).toBe("1");
        expect(headers.get("Content-Type")).toBeNull();
        const body = init?.body;
        expect(body).toBeInstanceOf(FormData);
        const file = (body as FormData).get("file");
        expect(file).toBeInstanceOf(File);
        expect((file as File).name).toBe("message.eml");
        return new Response(JSON.stringify(FULL_RESPONSE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    const file = new File(["From: example@example.test"], "message.eml", {
      type: "message/rfc822",
    });
    const analysis = await analyzeEml(file);

    expect(analysis.clues).toHaveLength(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      EML_ANALYZE_ENDPOINT,
    );
  });

  it("surfaces backend validation errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error_code: "EML_INVALID",
            message_ro: "Fișier invalid.",
            message_en: "Invalid email file.",
          }),
          { status: 422, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    const file = new File(["not an email"], "message.eml");
    await expect(analyzeEml(file)).rejects.toMatchObject({
      status: 422,
      errorCode: "EML_INVALID",
      messageEn: "Invalid email file.",
    });
    await expect(analyzeEml(file)).rejects.toBeInstanceOf(ApiError);
  });
});
