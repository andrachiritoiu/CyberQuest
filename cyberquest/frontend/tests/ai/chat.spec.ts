import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
  test(`real backend without a key: global chat, challenge hint and grading at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      localStorage.setItem("cyberquest.language", "en");
      localStorage.setItem("cyberquest.mode", "family");
    });
    const session = await (await page.request.get("/api/auth/session")).json();
    const id = randomUUID().slice(0, 8);
    const registered = await page.request.post("/api/auth/register", {
      headers: { "X-CyberQuest-Confirm": "1", "X-CSRF-Token": session.csrf_token },
      data: { username: `ai_${id}`, email: `ai_${id}@test.example`, password: "BrowserTestOnly!123" },
    });
    expect(registered.status()).toBe(201);
    await page.goto("/academy/games/phishing-detective");
    await page.getByRole("button", { name: "Ask CyberQuest AI", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Explain this concept", exact: true }).click();
    await expect(page.getByRole("log").getByRole("alert")).toContainText("GROQ_API_KEY");
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page.getByRole("button", { name: "Start game", exact: true }).click();
    const pending = page.waitForResponse(response => response.url().endsWith("/api/ai/chat"));
    await page.getByRole("button", { name: "Ask AI for a Hint", exact: true }).click();
    const result = await pending;
    expect(result.status()).toBe(503);
    const sent = result.request().postDataJSON();
    expect(sent.challenge.kind).toBe("phishing");
    expect(Object.keys(sent.challenge).sort()).toEqual(["id", "kind"]);
    await expect(page.getByRole("log").getByRole("alert")).toContainText("GROQ_API_KEY");
    // On desktop, the learner can answer while the non-modal tutor stays open.
    if (viewport.width < 1000) await page.getByRole("button", { name: "Close", exact: true }).click();
    const checked = page.waitForResponse(response => response.url().includes("/api/practice/phishing/") && response.url().endsWith("/attempt"));
    await page.getByRole("button", { name: /^Safe/ }).click();
    expect((await checked).status()).toBe(200);
    await expect(page.getByRole("button", { name: /Next message/ })).toBeEnabled();
    if (viewport.width >= 1000) await expect(page.getByRole("dialog")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
