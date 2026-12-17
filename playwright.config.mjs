import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.mjs",
  timeout: 55000,
  retries: 0,
  workers: 2,
  use: {
    baseURL: process.env.BASE || "http://127.0.0.1:4173",
    viewport: { width: 852, height: 393 },
    isMobile: true,
    hasTouch: true,
    actionTimeout: 5000,
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: process.env.CHROME_PATH
          ? { executablePath: process.env.CHROME_PATH }
          : {},
      },
    },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: process.env.BASE
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: false,
      },
});
