import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";

const run = randomUUID();
export default defineConfig({
  testDir: "./tests/pairing",
  outputDir: "./target/playwright-results",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  use: {
    baseURL: "http://127.0.0.1:15173",
    channel: process.env.CYBERQUEST_TEST_BROWSER ?? (process.platform === "win32" ? "msedge" : "chromium"),
    headless: true, trace: "off", screenshot: "off", video: "off",
  },
  webServer: [
    {
      command: "java -jar ../app/target/cyberquest.jar --server.port=18080 --spring.datasource.url=jdbc:sqlite:target/pairing-browser-" + run + ".db --cyberquest.pairing.key-file=target/pairing-browser-" + run + ".key --cyberquest.security.extra-origins=http://127.0.0.1:15173",
      url: "http://127.0.0.1:18080/api/local-agent/status",
      reuseExistingServer: false, timeout: 30000, stdout: "ignore", stderr: "ignore",
    },
    {
      command: "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 15173 --strictPort",
      url: "http://127.0.0.1:15173",
      env: { CYBERQUEST_BACKEND_URL: "http://127.0.0.1:18080", VITE_USE_MOCKS: "false" },
      reuseExistingServer: false, timeout: 30000, stdout: "ignore", stderr: "ignore",
    },
  ],
});
