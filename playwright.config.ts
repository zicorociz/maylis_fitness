import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// .env.local → Supabase LOKAL; .env.e2e.local → SUPABASE_SERVICE_ROLE_KEY lokal (lihat README).
for (const file of [".env.local", ".env.e2e.local"])
  if (existsSync(file)) process.loadEnvFile(file);

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL: "http://localhost:5173", locale: "id-ID", timezoneId: "Asia/Jakarta" },
  projects: [{ name: "ponsel", use: { ...devices["Pixel 7"] } }],
  webServer: { command: "npm run dev", url: "http://localhost:5173", reuseExistingServer: true },
});
