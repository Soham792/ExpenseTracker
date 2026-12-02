import { chromium } from "playwright";
import { existsSync, mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const profile = mkdtempSync(path.join(os.tmpdir(), "vault-pwa-probe-"));
const context = await chromium.launchPersistentContext(profile, {
  headless: true,
  viewport: { width: 390, height: 844 },
  ...(existsSync(chrome) ? { executablePath: chrome } : {}),
});
const page = context.pages()[0] ?? (await context.newPage());
await page.goto("http://127.0.0.1:3000/login", { waitUntil: "networkidle" });
await page.evaluate(() => navigator.serviceWorker.ready);
await context.setOffline(true);
await page.goto("http://127.0.0.1:3000/login", { waitUntil: "domcontentloaded" });
await page.getByText("Sign in to VAULT").waitFor();
await page.waitForTimeout(1000);
console.log("online", await page.evaluate(() => navigator.onLine));
const status = page.getByRole("status");
console.log("status count", await status.count());
console.log("status text", await status.allTextContents());
const filtered = status.filter({ hasText: "Offline" });
console.log("filtered count", await filtered.count());
console.log("filtered first visible", await filtered.first().isVisible().catch((e) => e.message));
console.log("aria snapshot", await page.locator("body").ariaSnapshot());
await context.close();
await rm(profile, { recursive: true, force: true });
