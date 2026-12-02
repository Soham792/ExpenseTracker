import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const SYSTEM_CHROME =
  process.platform === "win32"
    ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    : undefined;
const EXECUTABLE_PATH =
  process.env.CHROMIUM_EXECUTABLE_PATH ??
  (SYSTEM_CHROME && existsSync(SYSTEM_CHROME) ? SYSTEM_CHROME : undefined);

const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const RUN_ID = Date.now().toString(36);
const PRIMARY_EMAIL = `vault-e2e-${RUN_ID}@example.com`;
const SECOND_EMAIL = `vault-e2e-bob-${RUN_ID}@example.com`;
const PASSWORD = "VaultE2E-pass-123";
const BACKUP_PASSWORD = "BackupE2E-pass-123";
const RESULTS_DIR = path.resolve("test-results");
const BACKUP_PATH = path.join(RESULTS_DIR, "e2e-backup.json");

function logStep(message) {
  console.log(`\n▸ ${message}`);
}

async function waitForPath(page, pathname) {
  await page.waitForURL((url) => url.pathname === pathname, {
    timeout: 20_000,
  });
}

async function waitForText(page, text, timeout = 15_000) {
  const locator =
    typeof text === "string"
      ? page.getByText(text, { exact: false })
      : page.getByText(text);
  await locator.filter({ visible: true }).first().waitFor({
    state: "visible",
    timeout,
  });
}

async function fillSignup(page, { name, email }) {
  await page.getByRole("link", { name: /Create account/i }).click();
  await waitForPath(page, "/signup");
  await page.locator("#signup-name").fill(name);
  await page.locator("#signup-email").fill(email);
  await page.locator("#signup-password").fill(PASSWORD);
  await page.locator("#signup-confirm").fill(PASSWORD);
  await page.getByRole("button", { name: /Create Account/i }).click();
  await waitForPath(page, "/onboarding");
}

async function completeOnboarding(page, amount) {
  await page.getByLabel("Initial savings amount").fill(String(amount));
  await page.getByRole("button", { name: /Continue to Dashboard/i }).click();
  await waitForPath(page, "/");
}

async function login(page, email, password) {
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: /Unlock & Sign In/i }).click();
}

async function addMoney(page, amount, source) {
  await page
    .getByRole("button", { name: /^Add Money/ })
    .filter({ visible: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible" });
  await dialog.getByLabel("Amount (INR)", { exact: true }).fill(String(amount));
  await dialog.getByLabel(/^Source/).fill(source);
  await dialog.getByRole("button", { name: "Add Money", exact: true }).click();
  await dialog.waitFor({ state: "detached" });
}

async function addExpense(page, { title, amount, category }) {
  await page
    .getByRole("button", { name: /^Add Expense/ })
    .filter({ visible: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible" });
  await dialog.getByLabel("Expense title").fill(title);
  await dialog.getByLabel("Amount (INR)", { exact: true }).fill(String(amount));
  await dialog.getByRole("button", { name: category, exact: true }).click();
  await dialog.getByRole("button", { name: "Add Expense", exact: true }).click();
  await dialog.waitFor({ state: "detached" });
}

async function goToNav(page, name, pathname) {
  await page
    .getByRole("link", { name, exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await waitForPath(page, pathname);
}

async function openSettings(page) {
  await goToNav(page, "Settings", "/settings");
}

async function signOut(page) {
  await openSettings(page);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible" });
  await dialog.getByRole("button", { name: "Sign Out", exact: true }).click();
  await waitForPath(page, "/login");
}

async function expectBalance(page, text) {
  await page.getByText(text, { exact: true }).first().waitFor({
    state: "visible",
    timeout: 15_000,
  });
}

const browser = await chromium.launch({
  headless: true,
  ...(EXECUTABLE_PATH ? { executablePath: EXECUTABLE_PATH } : {}),
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
});
const page = await context.newPage();
page.setDefaultTimeout(20_000);

const pageErrors = [];
const consoleErrors = [];

function watch(pageInstance) {
  pageInstance.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });
  pageInstance.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });
}

watch(page);
await mkdir(RESULTS_DIR, { recursive: true });

try {
  logStep("Loading the protected app while signed out");
  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await waitForPath(page, "/login");
  await waitForText(page, "Sign in to VAULT");

  logStep("Creating a local account and completing one-time onboarding");
  await fillSignup(page, { name: "E2E Vault User", email: PRIMARY_EMAIL });
  await completeOnboarding(page, 1000);
  await expectBalance(page, "₹1,000.00");

  logStep("Adding income and an expense");
  await addMoney(page, 500, "Salary");
  await expectBalance(page, "₹1,500.00");
  await addExpense(page, {
    title: "Team lunch",
    amount: 200,
    category: "Food",
  });
  await expectBalance(page, "₹1,300.00");

  logStep("Deleting an expense and verifying recalculation");
  await goToNav(page, "Transactions", "/transactions");
  await waitForText(page, "Team lunch");
  await page
    .getByRole("button", { name: "Delete Team lunch", exact: true })
    .click();
  let deleteDialog = page.getByRole("dialog");
  await deleteDialog.waitFor({ state: "visible" });
  await deleteDialog
    .getByRole("button", { name: "Delete Transaction", exact: true })
    .click();
  await deleteDialog.waitFor({ state: "detached" });
  await page
    .getByText("Team lunch", { exact: true })
    .filter({ visible: true })
    .waitFor({ state: "detached" });
  await goToNav(page, "Home", "/");
  await expectBalance(page, "₹1,500.00");

  logStep("Exporting an encrypted backup");
  await openSettings(page);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  let dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible" });
  await dialog
    .getByLabel("Backup password", { exact: true })
    .fill(BACKUP_PASSWORD);
  await dialog
    .getByLabel("Confirm password", { exact: true })
    .fill(BACKUP_PASSWORD);
  const downloadPromise = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Download Backup", exact: true })
    .click();
  const download = await downloadPromise;
  await download.saveAs(BACKUP_PATH);
  await dialog.waitFor({ state: "detached" });

  const backupJson = JSON.parse(await readFile(BACKUP_PATH, "utf8"));
  assert.equal(backupJson.app, "VAULT");
  assert.equal(backupJson.version, 1);
  assert.equal(backupJson.userEmail, PRIMARY_EMAIL);
  assert.ok(
    !JSON.stringify(backupJson.payload).includes("Salary"),
    "Backup payload must not expose plaintext transaction data"
  );

  logStep("Resetting local data and rejecting a wrong backup password");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible" });
  await dialog.getByRole("button", { name: "Reset Vault", exact: true }).click();
  await dialog.waitFor({ state: "detached" });
  await goToNav(page, "Home", "/");
  await expectBalance(page, "₹0.00");

  await openSettings(page);
  await page.getByRole("button", { name: "Import", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible" });
  await dialog.locator('input[type="file"]').setInputFiles(BACKUP_PATH);
  await dialog
    .getByLabel("Backup password", { exact: true })
    .fill("wrong-backup-password");
  await dialog.getByRole("checkbox").check();
  await dialog
    .getByRole("button", { name: "Restore Backup", exact: true })
    .click();
  await waitForText(page, /Unable to decrypt backup/i);

  logStep("Restoring the backup with the correct password");
  await dialog
    .getByLabel("Backup password", { exact: true })
    .fill(BACKUP_PASSWORD);
  await dialog
    .getByRole("button", { name: "Restore Backup", exact: true })
    .click();
  await dialog.waitFor({ state: "detached" });
  await goToNav(page, "Home", "/");
  await expectBalance(page, "₹1,500.00");

  logStep("Refreshing the tab, locking the vault, and rejecting a bad password");
  await page.reload({ waitUntil: "networkidle" });
  await waitForText(page, "Unlock Your Vault");
  await page.locator("#unlock-password").fill("wrong-password");
  await page.getByRole("button", { name: "Unlock Vault", exact: true }).click();
  await waitForText(page, /Invalid email or password/i);
  await page.locator("#unlock-password").fill(PASSWORD);
  await page.getByRole("button", { name: "Unlock Vault", exact: true }).click();
  await waitForPath(page, "/");
  await expectBalance(page, "₹1,500.00");

  logStep("Signing out, creating a second account, and verifying isolation");
  await signOut(page);
  await fillSignup(page, { name: "E2E Bob", email: SECOND_EMAIL });
  await completeOnboarding(page, 2000);
  await expectBalance(page, "₹2,000.00");
  await addExpense(page, {
    title: "Bob private purchase",
    amount: 50,
    category: "Transport",
  });
  await expectBalance(page, "₹1,950.00");

  await signOut(page);
  await login(page, PRIMARY_EMAIL, PASSWORD);
  await waitForPath(page, "/");
  await expectBalance(page, "₹1,500.00");
  await goToNav(page, "Transactions", "/transactions");
  await waitForText(page, "Salary Deposit");
  const visibleTextCount = (text) =>
    page.getByText(text, { exact: true }).filter({ visible: true }).count();
  assert.equal(
    await visibleTextCount("Bob private purchase"),
    0,
    "First account must not see the second account's transactions"
  );
  assert.equal(
    await visibleTextCount("Team lunch"),
    0,
    "Deleted transactions must stay deleted"
  );

  logStep("Checking the mobile layout and horizontal overflow");
  await page.setViewportSize({ width: 390, height: 844 });
  await goToNav(page, "Home", "/");
  await expectBalance(page, "₹1,500.00");
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .waitFor({ state: "visible" });
  const overflowPx = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  assert.ok(
    overflowPx <= 2,
    `Mobile layout has ${overflowPx}px of horizontal overflow`
  );
  await page.waitForTimeout(900);
  await page.screenshot({
    path: path.join(RESULTS_DIR, "mobile-dashboard.png"),
  });

  logStep("Closing the tab, reopening the app, and signing in again");
  await page.close();
  const reopened = await context.newPage();
  reopened.setDefaultTimeout(20_000);
  watch(reopened);
  await reopened.goto(BASE_URL, { waitUntil: "networkidle" });
  await waitForPath(reopened, "/login");
  await waitForText(reopened, "Sign in to VAULT");
  await login(reopened, PRIMARY_EMAIL, PASSWORD);
  await waitForPath(reopened, "/");
  await expectBalance(reopened, "₹1,500.00");
  await reopened.setViewportSize({ width: 1280, height: 900 });
  await reopened.waitForTimeout(900);
  await reopened.screenshot({
    path: path.join(RESULTS_DIR, "desktop-dashboard.png"),
    fullPage: true,
  });

  if (pageErrors.length > 0) {
    throw new Error(`Browser page errors:\n${pageErrors.join("\n")}`);
  }

  console.log("\n✓ E2E vault flow passed");
  if (consoleErrors.length > 0) {
    console.log(`\nConsole errors observed (${consoleErrors.length}):`);
    for (const message of consoleErrors) console.log(`  - ${message}`);
  }
} catch (error) {
  const activePage = page.isClosed() ? context.pages()[0] : page;
  if (activePage) {
    await activePage
      .screenshot({
        path: path.join(RESULTS_DIR, "e2e-failure.png"),
        fullPage: true,
      })
      .catch(() => undefined);
  }
  console.error("\n✗ E2E vault flow failed");
  console.error(error);
  process.exitCode = 1;
} finally {
  await context.close();
  await browser.close();
}
