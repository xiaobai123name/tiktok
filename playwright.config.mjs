import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:5173",
    headless: true,
    viewport: { width: 430, height: 900 }
  },
  reporter: [["list"]]
});

