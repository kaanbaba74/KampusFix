import { defineConfig } from "@playwright/test";

// Kendi derlemesini, sahte Supabase'i ve sunucuyu kendisi açar; gerçek projeye bağlanmaz (e2e/global-setup.ts, e2e/app.ts).
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  // Sahte Supabase'in adresi derlemeye yazılır; bu yüzden tek sunucu, tek işçi vardır.
  workers: 1,
  // Tekrar denenince geçen test sorunu gizler.
  retries: 0,
  forbidOnly: true,
  timeout: 30_000,
  reporter: [["list"], ["html", { open: "never" }], ["junit", { outputFile: "test-results/junit.xml" }]],
  use: {
    // Sistemde kurulu Edge kullanılır, tarayıcı indirilmez.
    channel: "msedge",
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
