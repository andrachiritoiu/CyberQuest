import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
const run = randomUUID();
export default defineConfig({
  testDir: "./tests/ai", outputDir: "./target/ai-browser-results", workers: 1,
  timeout: 45000, expect: { timeout: 10000 },
  use: {
    baseURL: "http://127.0.0.1:15174", headless: true,
    channel: process.env.CYBERQUEST_TEST_BROWSER ?? (process.platform === "win32" ? "msedge" : "chromium"),
    trace: "off", screenshot: "off", video: "off",
  },
  webServer: [
    {
      command: "java -jar ../app/target/cyberquest.jar --server.port=18081 --GROQ_API_KEY= --spring.datasource.url=jdbc:sqlite:target/ai-browser-" + run + ".db --cyberquest.pairing.key-file=target/ai-browser-" + run + ".key --cyberquest.security.extra-origins=http://127.0.0.1:15174",
      url: "http://127.0.0.1:18081/api/local-agent/status", reuseExistingServer: false,
      timeout: 30000, stdout: "ignore", stderr: "ignore",
    },
    {
      command: "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 15174 --strictPort",
      url: "http://127.0.0.1:15174", env: { CYBERQUEST_BACKEND_URL: "http://127.0.0.1:18081", VITE_USE_MOCKS: "false" },
      reuseExistingServer: false, timeout: 30000, stdout: "ignore", stderr: "ignore",
    },
  ],
});
