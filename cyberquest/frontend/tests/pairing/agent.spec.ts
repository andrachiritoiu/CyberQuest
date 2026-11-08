import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("cyberquest.language", "en"); });
});
test.afterEach(async ({ request }) => {
  await request.post("http://127.0.0.1:18080/api/local-agent/disconnect", { headers: { "X-CyberQuest-Confirm": "1" } });
});

test("real download, generation, CLI claim, browser confirmation and disconnected heartbeat", async ({ page }, info) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Management", exact: true }).click();
  await page.getByRole("link", { name: "Connect Agent", exact: true }).click();
  await expect(page).toHaveURL(/management\/agent$/);
  await expect(page.getByText("Not connected", { exact: true })).toBeVisible();

  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Agent", exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("cyberquest-agent.zip");
  const downloaded = info.outputPath("agent.zip");
  await download.saveAs(downloaded);
  expect((await readFile(downloaded)).subarray(0, 2).toString()).toBe("PK");

  await page.getByRole("button", { name: "Generate Code", exact: true }).click();
  const shown = page.locator('[aria-label="Pairing code"]');
  await expect(shown).toBeVisible();
  const code = (await shown.textContent())!.trim();
  expect(/^[0-9]{3}-[0-9]{3}$/.test(code)).toBe(true);
  await expect(page.getByText(/Code expires in/)).toBeVisible();
  const java = process.env.JAVA_HOME ? resolve(process.env.JAVA_HOME, "bin", process.platform === "win32" ? "java.exe" : "java") : "java";
  const cli = spawn(java, ["-jar", resolve("../agent/target/cyberquest-agent.jar"), "pair", "--backend=http://127.0.0.1:18080", "--name=Browser-Test"], {
    env: { ...process.env, CYBERQUEST_AGENT_CREDENTIAL_FILE: info.outputPath("paired-agent.json") },
    stdio: ["pipe", "ignore", "ignore"], windowsHide: true,
  });
  try {
    cli.stdin.write(code + "\n");
    await expect(page.getByRole("button", { name: "Confirm this agent", exact: true })).toBeVisible();
    await expect(page.getByText(/Browser-Test/)).toBeVisible();
    await expect(shown).toHaveCount(0);
    await page.getByRole("button", { name: "Confirm this agent", exact: true }).click();
    await expect(page.getByText("Agent connected successfully", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText("Agent connected successfully", { exact: true })).toBeVisible();
    cli.kill();
    await expect(page.getByText("Agent disconnected", { exact: true })).toBeVisible({ timeout: 22000 });
    await page.getByRole("button", { name: "Disconnect Agent", exact: true }).click();
    await expect(page.getByText("Not connected", { exact: true })).toBeVisible();
  } finally { if (cli.exitCode === null) cli.kill(); }
});

test("expired and artifact-error states are visible without fake product success", async ({ page }) => {
  // Explicit UI-only error fixtures; the first test uses real backend/CLI pairing.
  await page.route("**/api/local-agent/status", route => route.fulfill({
    json: { status: "EXPIRED", agent_id: null, agent_name: null, claim_id: null, expires_at: null },
  }));
  await page.route("**/api/local-agent/download", route => route.fulfill({
    status: 503, json: { error_code: "AGENT_DOWNLOAD_UNAVAILABLE", message_en: "Build the agent distribution first.", message_ro: "Construiește distribuția." },
  }));
  await page.goto("/management/agent");
  await expect(page.getByText("This code has expired. Generate a new code.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Download Agent", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Build the agent distribution first.");
});
