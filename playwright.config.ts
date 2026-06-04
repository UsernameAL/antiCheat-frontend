import { defineConfig, devices } from "@playwright/test";

const nodeBinary = JSON.stringify(process.execPath);

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:5174",
    trace: "on-first-retry"
  },
  webServer: {
    command: `${nodeBinary} node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort --mode test`,
    url: "http://127.0.0.1:5174",
    env: {
      VITE_USE_MOCK_API: "true"
    },
    reuseExistingServer: false,
    timeout: 120_000
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } }
  ]
});
