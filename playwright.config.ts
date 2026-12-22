import "dotenv/config";
import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3056";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: [
    {
      command: "node mock/api.mjs",
      env: { GB_TEST: "1" },
      url: "http://127.0.0.1:4057/api/products",
    },
    {
      command: "npm run start -- -p 3056",
      env: { API_BASE_URL: "http://127.0.0.1:4057", AUTH_URL: baseURL },
      url: baseURL + "/connexion",
    },
  ],
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      testMatch: /.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { storageState: "playwright/.auth/user.json" },
    },
  ],
});
