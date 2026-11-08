import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "../contexts/PreferencesContext";
import { INDICATOR_THRESHOLD_STORAGE_KEY } from "../lib/indicatorThreshold";
import { MAX_EML_BYTES } from "../services/emlService";
import { LogsEmailAnalysisPage } from "./LogsEmailAnalysisPage";

const RESPONSE = {
  clues: [
    {
      code: "LINK_DISPLAY_MISMATCH",
      strength: "high",
      evidence: "example-bank[.]test → login[.]example[.]invalid",
      explanation_ro: "Textul linkului nu corespunde destinației.",
      explanation_en: "The link text does not match its destination.",
    },
    {
      code: "SPF_FAIL",
      strength: "medium",
      evidence: "spf=fail",
      explanation_ro: "Antetul SPF indică fail.",
      explanation_en: "The SPF header says fail.",
    },
  ],
  headers: {
    from: "s***@example-bank.test",
    reply_to: "r***@example.invalid",
    return_path: "b***@bulk.example.net",
    subject: "<b>evil</b> Urgent account notice",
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
    {
      ro: "Rezultatul este un set de indicii, nu un verdict.",
      en: "The result is a set of clues, not a verdict.",
    },
    {
      ro: "Lipsa unui indiciu nu înseamnă că mesajul este sigur.",
      en: "The absence of a clue does not mean the message is safe.",
    },
  ],
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/logs-email"]}>
      <PreferencesProvider>
        <LogsEmailAnalysisPage />
      </PreferencesProvider>
    </MemoryRouter>,
  );
}

async function openEmailTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    screen.getByRole("tab", { name: "Email Analysis" }),
  );
}

async function uploadAndAnalyze(
  user: ReturnType<typeof userEvent.setup>,
  file: File,
) {
  await user.upload(screen.getByLabelText("Choose .eml file"), file);
  await user.click(
    screen.getByRole("button", { name: "Analyze email" }),
  );
}

function emlFile(content = "From: a@example.test\nSubject: test\n\nBody") {
  return new File([content], "message.eml", {
    type: "message/rfc822",
  });
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("cyberquest.language", "en");
  localStorage.setItem("cyberquest.mode", "enterprise");
  localStorage.setItem("cyberquest.theme", "dark");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LogsEmailAnalysisPage", () => {
  it("shows an honest unavailable state for system logs", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      screen.getByRole("tab", { name: "Email Analysis" }),
    ).toHaveAttribute("aria-selected", "true");

    await user.click(screen.getByRole("tab", { name: "System Logs" }));
    expect(
      screen.getByRole("heading", {
        name: "System log analysis is not available",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No log file is read, uploaded, or interpreted/),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Choose .eml file"),
    ).not.toBeVisible();

    await user.click(
      screen.getByRole("button", { name: "Open email analysis" }),
    );
    expect(
      screen.getByRole("tab", { name: "Email Analysis" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  it("validates unsupported and oversized files before upload", async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderPage();
    await openEmailTab(user);

    await user.upload(
      screen.getByLabelText("Choose .eml file"),
      new File(["hello"], "notes.txt", { type: "text/plain" }),
    );
    expect(
      screen.getByText("Choose a file saved with the .eml extension."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Analyze email" }),
    ).toBeDisabled();

    await user.upload(
      screen.getByLabelText("Choose .eml file"),
      new File([new Uint8Array(MAX_EML_BYTES + 1)], "large.eml"),
    );
    expect(
      screen.getByText(
        "The file is larger than the 1 MB limit for email analysis.",
      ),
    ).toBeInTheDocument();
  });

  it("renders backend clues as inert text and never creates links", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify(RESPONSE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const user = userEvent.setup();
    const { container } = renderPage();
    await openEmailTab(user);
    await uploadAndAnalyze(user, emlFile());

    expect(
      await screen.findByRole("heading", {
        name: "Email analysis results",
      }),
    ).toHaveFocus();
    expect(
      screen.getByText(
        "Detected indicators are not proof of compromise. Results should be reviewed in context.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("LINK_DISPLAY_MISMATCH")).toBeInTheDocument();
    expect(
      screen.getByText("The link text does not match its destination."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("<b>evil</b> Urgent account notice"),
    ).toBeInTheDocument();
    expect(container.querySelector("b")).toBeNull();
    expect(
      screen.getByText("login[.]example[.]invalid"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", {
        name: /login\[\.\]example\[\.\]invalid/i,
      }),
    ).toBeNull();
    expect(screen.getByText("factura.pdf.exe")).toBeInTheDocument();
    expect(
      screen.getByText(
        "The absence of a clue does not mean the message is safe.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not create server-side alerts/),
    ).toBeInTheDocument();
  });

  it("persists the local indicator threshold separately", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify(RESPONSE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await openEmailTab(user);
    await uploadAndAnalyze(user, emlFile());
    await screen.findByRole("heading", {
      name: "Email analysis results",
    });

    await user.selectOptions(
      screen.getByLabelText("Highlight indicators at or above"),
      "low",
    );
    expect(
      localStorage.getItem(INDICATOR_THRESHOLD_STORAGE_KEY),
    ).toBe("low");
    expect(
      screen.getByText(
        "2 indicators are at or above your local Low threshold.",
      ),
    ).toBeInTheDocument();
    expect(localStorage.getItem("cyberquest.missions.v1")).toBeNull();
  });

  it("shows backend validation errors without inventing results", async () => {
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
    const user = userEvent.setup();
    renderPage();
    await openEmailTab(user);
    await uploadAndAnalyze(user, emlFile("not an email"));

    expect(
      await screen.findByText("The email could not be analyzed"),
    ).toBeInTheDocument();
    expect(screen.getByText("Invalid email file.")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: "Email analysis results",
      }),
    ).not.toBeInTheDocument();
  });
});
