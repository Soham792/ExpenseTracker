import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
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
const EMAIL = `vault-pwa-${RUN_ID}@example.com`;
const FULL_NAME = "PWA Vault User";
const PASSWORD = "VaultPwa-pass-123";
const RESULTS_DIR = path.resolve("test-results");
const PROFILE_DIR = mkdtempSync(path.join(os.tmpdir(), "vault-pwa-profile-"));
const SW_PATH = path.resolve("public/sw.js");
const networkSessions = new Map();

const SHELL_ROUTES = new Set([
  "/",
  "/dashboard",
  "/login",
  "/onboarding",
  "/savings",
  "/settings",
  "/signup",
  "/transactions",
]);

function logStep(message) {
  console.log(`\n▸ ${message}`);
}

async function waitForPath(page, pathname) {
  await page.waitForURL((url) => url.pathname === pathname, {
    timeout: 25_000,
  });
}

async function waitForText(page, text, timeout = 20_000) {
  const locator =
    typeof text === "string"
      ? page.getByText(text, { exact: false })
      : page.getByText(text);
  await locator.filter({ visible: true }).first().waitFor({
    state: "visible",
    timeout,
  });
}

async function expectBalance(page, text) {
  await page
    .getByText(text, { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor({ state: "visible", timeout: 20_000 });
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

async function login(page) {
  await page.locator("#login-email").fill(EMAIL);
  await page.locator("#login-password").fill(PASSWORD);
  await page.getByRole("button", { name: /Unlock & Sign In/i }).click();
}

async function unlock(
  page,
  expectedBalance = "₹1,250.00",
  expectedPath = "/"
) {
  await waitForText(page, "Unlock Your Vault");
  await page.locator("#unlock-password").fill(PASSWORD);
  await page.getByRole("button", { name: "Unlock Vault", exact: true }).click();
  await waitForPath(page, expectedPath);
  if (expectedBalance) await expectBalance(page, expectedBalance);
}

async function waitForServiceWorker(page) {
  await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) {
      throw new Error("Service workers are not supported");
    }
    await navigator.serviceWorker.ready;
  });
  const controlled = await page.evaluate(() =>
    Boolean(navigator.serviceWorker.controller)
  );
  if (!controlled) {
    await page.reload({ waitUntil: "networkidle" });
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
  }
  await page.waitForFunction(
    () => Boolean(navigator.serviceWorker.controller),
    null,
    { timeout: 15_000 }
  );
}

async function setOfflineAndWait(context, page) {
  await context.setOffline(true);
  // Persistent Chrome contexts can reset BrowserContext.setOffline's target
  // state when a service-worker-controlled page navigates. Pin offline mode to
  // the actual page target as well, then wait before and after navigation.
  let session = networkSessions.get(page);
  if (!session) {
    session = await context.newCDPSession(page);
    networkSessions.set(page, session);
    await session.send("Network.enable");
  }
  await session.send("Network.emulateNetworkConditions", {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
    connectionType: "none",
  });
  await page.waitForFunction(() => navigator.onLine === false, null, {
    timeout: 10_000,
  });
}

async function setOnlineAndWait(context, page) {
  const session = networkSessions.get(page);
  if (session) {
    await session.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
  }
  await context.setOffline(false);
  await page.waitForFunction(() => navigator.onLine === true, null, {
    timeout: 10_000,
  });
}

async function readEncryptedFinancialSnapshot(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("vault_personal_finance_db");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction(
            ["wallets", "transactions"],
            "readonly"
          );
          const walletsRequest = transaction.objectStore("wallets").getAll();
          const transactionsRequest = transaction
            .objectStore("transactions")
            .getAll();
          transaction.onerror = () => reject(transaction.error);
          transaction.oncomplete = () => {
            const project = (records) =>
              records
                .map(({ id, userId, encryptedData }) => ({
                  id,
                  userId,
                  encryptedData,
                }))
                .sort((a, b) => a.id.localeCompare(b.id));
            database.close();
            resolve({
              wallets: project(walletsRequest.result),
              transactions: project(transactionsRequest.result),
            });
          };
        };
      })
  );
}

async function expectOfflineIndicator(page) {
  await page.waitForFunction(() => navigator.onLine === false, null, {
    timeout: 10_000,
  });
  await page
    .getByRole("status")
    .filter({ hasText: /Offline/ })
    .first()
    .waitFor({ state: "visible" });
}

async function assertNoHorizontalOverflow(page, label) {
  const overflow = await page.evaluate(() => {
    const width = Math.max(
      document.documentElement.scrollWidth,
      document.body.scrollWidth
    );
    return width - window.innerWidth;
  });
  assert.ok(overflow <= 2, `${label} has ${overflow}px horizontal overflow`);
}

function pngDimensions(buffer) {
  assert.equal(buffer.readUInt32BE(0), 0x89504e47, "Invalid PNG signature");
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

async function main() {
  await mkdir(RESULTS_DIR, { recursive: true });

  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: true,
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
    ...(EXECUTABLE_PATH ? { executablePath: EXECUTABLE_PATH } : {}),
  });

  const page = context.pages()[0] ?? (await context.newPage());
  page.setDefaultTimeout(25_000);

  const pageErrors = [];
  const consoleErrors = [];

  function watch(pageInstance) {
    pageInstance.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });
    pageInstance.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
  }

  watch(page);

  let originalSw = null;
  let swModified = false;
  let activePage = page;

  try {
    logStep("Validating the Web App Manifest, icons, headers and metadata");
    const manifestResponse = await context.request.get(
      `${BASE_URL}/manifest.webmanifest`
    );
    assert.equal(manifestResponse.status(), 200);
    assert.match(
      manifestResponse.headers()["content-type"] ?? "",
      /application\/manifest\+json/
    );
    const manifest = await manifestResponse.json();
    assert.equal(manifest.id, "/");
    assert.equal(manifest.name, "VAULT");
    assert.equal(manifest.short_name, "VAULT");
    assert.equal(manifest.display, "standalone");
    assert.equal(manifest.orientation, "portrait");
    assert.equal(manifest.start_url, "/");
    assert.equal(manifest.scope, "/");
    assert.equal(manifest.theme_color, "#05070e");
    assert.equal(manifest.background_color, "#05070e");
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 4);
    assert.ok(
      manifest.icons.some(
        (icon) => icon.sizes === "192x192" && icon.type === "image/png"
      )
    );
    assert.ok(
      manifest.icons.some(
        (icon) => icon.sizes === "512x512" && icon.type === "image/png"
      )
    );
    assert.ok(
      manifest.icons.some(
        (icon) => icon.purpose === "maskable" && icon.sizes === "512x512"
      )
    );
    assert.ok(
      manifest.icons.some(
        (icon) => icon.purpose === "maskable" && icon.sizes === "192x192"
      )
    );

    for (const icon of manifest.icons) {
      const response = await context.request.get(
        new URL(icon.src, BASE_URL).toString()
      );
      assert.equal(response.status(), 200, `Icon ${icon.src} should load`);
      if (icon.type === "image/png") {
        const dimensions = pngDimensions(await response.body());
        const [width, height] = icon.sizes.split("x").map(Number);
        assert.equal(dimensions.width, width, `${icon.src} width`);
        assert.equal(dimensions.height, height, `${icon.src} height`);
      }
    }

    const appleIcon = await context.request.get(
      `${BASE_URL}/icons/apple-touch-icon.png`
    );
    assert.equal(appleIcon.status(), 200);
    const appleDimensions = pngDimensions(await appleIcon.body());
    assert.equal(appleDimensions.width, 180);
    assert.equal(appleDimensions.height, 180);

    const offlineResponse = await context.request.get(
      `${BASE_URL}/offline.html`
    );
    assert.equal(offlineResponse.status(), 200);
    assert.match(await offlineResponse.text(), /VAULT is offline/);

    const swResponse = await context.request.get(`${BASE_URL}/sw.js`);
    assert.equal(swResponse.status(), 200);
    assert.equal(
      swResponse.headers()["cache-control"],
      "no-cache, no-store, must-revalidate"
    );
    assert.equal(svAllowHeader(swResponse), "/");
    const swSource = await swResponse.text();
    assert.match(swSource, /vault-shell-/);
    assert.doesNotMatch(swSource, /indexedDB|localStorage|sessionStorage/);

    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await waitForText(page, "Sign in to VAULT");

    const manifestLink = await page
      .locator('link[rel="manifest"]')
      .getAttribute("href");
    assert.equal(manifestLink, "/manifest.webmanifest");
    const appleLink = await page
      .locator('link[rel="apple-touch-icon"]')
      .getAttribute("href");
    assert.equal(appleLink, "/icons/apple-touch-icon.png");
    const themeColor = await page
      .locator('meta[name="theme-color"]')
      .getAttribute("content");
    assert.equal(themeColor, "#05070e");
    const viewportMeta = await page
      .locator('meta[name="viewport"]')
      .getAttribute("content");
    assert.match(viewportMeta ?? "", /viewport-fit=cover/);
    assert.equal(
      await page.locator('meta[name="apple-mobile-web-app-capable"]').getAttribute("content"),
      "yes"
    );
    assert.equal(
      await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute("content"),
      "VAULT"
    );
    assert.equal(
      await page.locator('meta[name="apple-mobile-web-app-status-bar-style"]').getAttribute("content"),
      "black-translucent"
    );

    logStep("Checking the iPhone Safari install guide with iOS user-agent emulation");
    const iosContext = await context.browser().newContext({
      viewport: { width: 390, height: 844 },
    });
    const iosPage = await iosContext.newPage();
    iosPage.setDefaultTimeout(25_000);
    await iosPage.addInitScript(() => {
      Object.defineProperty(navigator, "userAgent", {
        configurable: true,
        get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      });
      Object.defineProperty(navigator, "platform", {
        configurable: true,
        get: () => "iPhone",
      });
      Object.defineProperty(navigator, "maxTouchPoints", {
        configurable: true,
        get: () => 5,
      });
    });
    await iosPage.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    // The Chromium harness may dispatch Android's install prompt even with an
    // iPhone Safari user-agent override. Real iOS Safari does not dispatch it.
    const chromiumInstallBanner = iosPage.getByRole("region", { name: "Install VAULT" });
    if (await chromiumInstallBanner.count()) {
      await chromiumInstallBanner.evaluate((element) => {
        element.style.display = "none";
      });
    }
    await iosPage.getByRole("button", { name: "Show installation steps" }).waitFor({ state: "visible" });
    await iosPage.getByRole("button", { name: "Show installation steps" }).click();
    const iosGuide = iosPage.getByRole("dialog");
    await iosGuide.getByText("Choose Add to Home Screen").waitFor({ state: "visible" });
    await iosGuide.getByText("Open VAULT from Home Screen").waitFor({ state: "visible" });
    await iosGuide.getByRole("button", { name: "Got it" }).click();
    await iosPage.getByRole("button", { name: "Dismiss install prompt" }).click();
    assert.equal(
      await iosPage.evaluate(() =>
        localStorage.getItem("vault_pwa_install_dismissed_v1")
      ),
      "1",
      "Dismissing the iOS install prompt should persist its preference"
    );
    await iosPage.reload({ waitUntil: "networkidle" });
    assert.equal(await iosPage.getByRole("button", { name: "Show installation steps" }).count(), 0);
    await iosContext.close();

    const cdp = await context.newCDPSession(page);
    const appManifest = await cdp.send("Page.getAppManifest");
    assert.deepEqual(appManifest.errors, []);
    assert.equal(appManifest.url, `${BASE_URL}/manifest.webmanifest`);
    const installability = await cdp.send("Page.getInstallabilityErrors");
    assert.deepEqual(installability.installabilityErrors, []);

    logStep("Verifying the service worker, versioned caches and offline shell");
    await waitForServiceWorker(page);
    const cacheSnapshot = await page.evaluate(async () => {
      const keys = await caches.keys();
      const entries = {};
      for (const key of keys) {
        const cache = await caches.open(key);
        entries[key] = (await cache.keys()).map((request) => request.url);
      }
      return entries;
    });
    const cacheKeys = Object.keys(cacheSnapshot);
    assert.equal(cacheKeys.length, 2, "Expected shell and asset caches only");
    assert.ok(cacheKeys.some((key) => key.startsWith("vault-shell-")));
    assert.ok(cacheKeys.some((key) => key.startsWith("vault-assets-")));

    const allCacheUrls = Object.values(cacheSnapshot).flat();
    for (const rawUrl of allCacheUrls) {
      const url = new URL(rawUrl);
      const allowed =
        url.pathname.startsWith("/_next/static/") ||
        url.pathname.startsWith("/icons/") ||
        SHELL_ROUTES.has(url.pathname) ||
        url.pathname === "/manifest.webmanifest" ||
        url.pathname === "/offline.html" ||
        url.pathname === "/favicon.ico";
      assert.ok(allowed, `Unexpected Cache Storage entry: ${url.pathname}`);
    }
    for (const route of SHELL_ROUTES) {
      assert.ok(
        allCacheUrls.some((url) => new URL(url).pathname === route),
        `Shell route ${route} should be precached`
      );
    }
    assert.ok(
      allCacheUrls.some((url) => url.includes("/icons/icon-192.png")),
      "App icon should be precached"
    );

    logStep("Opening the login screen while offline");
    await setOfflineAndWait(context, page);
    await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
    await waitForText(page, "Sign in to VAULT");
    await expectOfflineIndicator(page);
    await assertNoHorizontalOverflow(page, "Offline login screen");
    await setOnlineAndWait(context, page);

    // Chromium may deliver its native install event after connectivity returns.
    // Dismiss that optional prompt before interacting with the login form.
    const nativeInstallBanner = page.getByRole("region", {
      name: "Install VAULT",
    });
    await nativeInstallBanner
      .waitFor({ state: "visible", timeout: 3_000 })
      .catch(() => undefined);
    if (await nativeInstallBanner.isVisible().catch(() => false)) {
      await nativeInstallBanner
        .getByRole("button", { name: "Not now", exact: true })
        .click();
      await nativeInstallBanner.waitFor({ state: "detached" });
    }

    logStep("Creating a local vault and adding online transactions");
    await page.getByRole("link", { name: /Create account/i }).click();
    await waitForPath(page, "/signup");
    await page.locator("#signup-name").fill(FULL_NAME);
    await page.locator("#signup-email").fill(EMAIL);
    await page.locator("#signup-password").fill(PASSWORD);
    await page.locator("#signup-confirm").fill(PASSWORD);
    await page.getByRole("button", { name: /Create Account/i }).click();
    await waitForPath(page, "/onboarding");
    await page.getByLabel("Initial savings amount").fill("1000");
    await page
      .getByRole("button", { name: /Continue to Dashboard/i })
      .click();
    await waitForPath(page, "/");
    await expectBalance(page, "₹1,000.00");
    await addMoney(page, 500, "Salary Deposit");
    await expectBalance(page, "₹1,500.00");
    await addExpense(page, {
      title: "Team lunch",
      amount: 200,
      category: "Food",
    });
    await expectBalance(page, "₹1,300.00");

    logStep("Confirming no private data entered Cache Storage");
    const leakScan = await page.evaluate(
      async ({ email, password, titles }) => {
        const patterns = [email, password, ...titles];
        const leaks = [];
        for (const key of await caches.keys()) {
          const cache = await caches.open(key);
          for (const request of await cache.keys()) {
            const response = await cache.match(request);
            if (!response) continue;
            const text = await response.text();
            for (const pattern of patterns) {
              if (text.includes(pattern)) {
                leaks.push({ key, url: request.url });
              }
            }
          }
        }
        return leaks;
      },
      {
        email: EMAIL,
        password: PASSWORD,
        titles: ["Team lunch", "Salary Deposit"],
      }
    );
    assert.deepEqual(
      leakScan,
      [],
      "Cache Storage must not contain account or transaction data"
    );

    await expectBalance(page, "₹1,300.00");

    logStep("Reloading offline, unlocking and recording offline transactions");
    await setOfflineAndWait(context, page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await unlock(page, "₹1,300.00");
    await expectOfflineIndicator(page);
    await addExpense(page, {
      title: "PWA offline coffee",
      amount: 125,
      category: "Food",
    });
    await expectBalance(page, "₹1,175.00");
    await addMoney(page, 75, "Offline freelance");
    await expectBalance(page, "₹1,250.00");
    await page.screenshot({
      path: path.join(RESULTS_DIR, "pwa-offline-dashboard.png"),
    });

    await goToNav(page, "Transactions", "/transactions");
    await waitForText(page, "PWA offline coffee");
    await waitForText(page, "Offline freelance");
    await assertNoHorizontalOverflow(page, "Offline transactions screen");

    logStep("Reloading offline again and verifying encrypted persistence");
    const encryptedBeforeRefresh = await readEncryptedFinancialSnapshot(page);
    assert.equal(encryptedBeforeRefresh.wallets.length, 1);
    assert.equal(encryptedBeforeRefresh.transactions.length, 4);
    for (const record of [
      ...encryptedBeforeRefresh.wallets,
      ...encryptedBeforeRefresh.transactions,
    ]) {
      assert.ok(record.encryptedData.iv, "Financial records must retain an AES-GCM IV");
      assert.ok(record.encryptedData.ciphertext, "Financial records must retain ciphertext");
    }
    assert.doesNotMatch(
      JSON.stringify(encryptedBeforeRefresh),
      /PWA offline coffee|Offline freelance|Team lunch|Salary Deposit/
    );
    await page.reload({ waitUntil: "domcontentloaded" });
    await unlock(page, null, "/transactions");
    await goToNav(page, "Transactions", "/transactions");
    await waitForText(page, "PWA offline coffee");
    await waitForText(page, "Offline freelance");
    assert.deepEqual(
      await readEncryptedFinancialSnapshot(page),
      encryptedBeforeRefresh,
      "Offline refresh must preserve encrypted wallet and transaction records"
    );
    await goToNav(page, "Home", "/");
    await expectBalance(page, "₹1,250.00");

    logStep("Launching a fresh offline tab and signing in from the login screen");
    const offlineLaunch = await context.newPage();
    offlineLaunch.setDefaultTimeout(25_000);
    watch(offlineLaunch);
    activePage = offlineLaunch;
    await offlineLaunch.setViewportSize({ width: 390, height: 844 });
    await setOfflineAndWait(context, offlineLaunch);
    await offlineLaunch.goto(BASE_URL, { waitUntil: "domcontentloaded" });
    await waitForPath(offlineLaunch, "/login");
    await waitForText(offlineLaunch, "Sign in to VAULT");
    await expectOfflineIndicator(offlineLaunch);
    await assertNoHorizontalOverflow(offlineLaunch, "Offline installed login");
    await offlineLaunch.screenshot({
      path: path.join(RESULTS_DIR, "pwa-offline-login.png"),
    });
    await login(offlineLaunch);
    await waitForPath(offlineLaunch, "/");
    await expectBalance(offlineLaunch, "₹1,250.00");
    await offlineLaunch.close();
    activePage = page;

    logStep("Checking the branded offline fallback for uncached routes");
    await page.goto(`${BASE_URL}/uncached-${RUN_ID}`, {
      waitUntil: "domcontentloaded",
    });
    await waitForText(page, "VAULT is offline");
    const fallbackIconLoaded = await page
      .locator('img[alt="VAULT app icon"]')
      .evaluate((image) => image.complete && image.naturalWidth > 0);
    assert.ok(fallbackIconLoaded, "Offline page icon should come from cache");
    await assertNoHorizontalOverflow(page, "Offline fallback page");
    await page.screenshot({
      path: path.join(RESULTS_DIR, "pwa-offline-fallback.png"),
    });

    logStep("Returning online and checking IndexedDB-backed balance");
    await setOnlineAndWait(context, page);
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await unlock(page);
    const databasesBefore = await page.evaluate(async () => {
      const databases = await indexedDB.databases();
      return databases.map((database) => database.name).filter(Boolean);
    });
    assert.ok(
      databasesBefore.some((name) => name && name.includes("vault")),
      "VAULT IndexedDB database should exist"
    );
    const financialRecordsBeforeUpdate = await readEncryptedFinancialSnapshot(page);

    logStep("Simulating a deployed update and applying it with user consent");
    originalSw = await readFile(SW_PATH, "utf8");
    const marker = `pwa-update-${RUN_ID}`;
    await page.evaluate(async () => {
      const stale = await caches.open("vault-shell-stale-e2e");
      await stale.put("/stale-e2e-entry", new Response("stale"));
      const unrelated = await caches.open("unrelated-e2e-cache");
      await unrelated.put("/unrelated-e2e-entry", new Response("keep"));
    });
    await writeFile(
      SW_PATH,
      `${originalSw}\nself.addEventListener("message", (event) => {\n  if (event.data && event.data.type === "GET_E2E_MARKER" && event.ports && event.ports[0]) {\n    event.ports[0].postMessage(${JSON.stringify(marker)});\n  }\n});\n`,
      "utf8"
    );
    swModified = true;

    await goToNav(page, "Settings", "/settings");
    await waitForText(page, "Offline ready");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    const updateBanner = page
      .getByRole("status")
      .filter({ hasText: "New VAULT version ready" })
      .first();
    await updateBanner.waitFor({ state: "visible", timeout: 30_000 });
    await page.screenshot({
      path: path.join(RESULTS_DIR, "pwa-update-notification.png"),
    });
    await page
      .getByRole("button", { name: "Refresh & update", exact: true })
      .click()
      .catch(() => undefined);
    await unlock(page, null, "/settings");

    await page.waitForFunction(
      async () => !(await caches.keys()).includes("vault-shell-stale-e2e"),
      null,
      { timeout: 20_000 }
    );
    const cacheKeysAfterUpdate = await page.evaluate(() => caches.keys());
    assert.ok(
      cacheKeysAfterUpdate.includes("unrelated-e2e-cache"),
      "Activation must only clean VAULT-owned caches"
    );
    assert.ok(
      !cacheKeysAfterUpdate.some((key) => key.startsWith("vault-shell-stale")),
      "Old versioned caches must be deleted"
    );

    const updateMarker = await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const controller = navigator.serviceWorker.controller;
          if (!controller) {
            reject(new Error("Updated service worker is not controlling the page"));
            return;
          }
          const channel = new MessageChannel();
          const timeout = setTimeout(
            () => reject(new Error("Timed out waiting for update marker")),
            5000
          );
          channel.port1.onmessage = (event) => {
            clearTimeout(timeout);
            resolve(event.data);
          };
          controller.postMessage({ type: "GET_E2E_MARKER" }, [channel.port2]);
        })
    );
    assert.equal(updateMarker, marker, "The new service worker should control the page");

    await goToNav(page, "Transactions", "/transactions");
    await waitForText(page, "PWA offline coffee");
    await waitForText(page, "Offline freelance");
    await goToNav(page, "Home", "/");
    await expectBalance(page, "₹1,250.00");
    const databasesAfter = await page.evaluate(async () => {
      const databases = await indexedDB.databases();
      return databases.map((database) => database.name).filter(Boolean);
    });
    assert.deepEqual(
      databasesAfter,
      databasesBefore,
      "Service worker updates must not delete IndexedDB databases"
    );
    assert.deepEqual(
      await readEncryptedFinancialSnapshot(page),
      financialRecordsBeforeUpdate,
      "Service worker updates must preserve encrypted financial records"
    );
    await assertNoHorizontalOverflow(page, "Dashboard after update");

    logStep("Simulating standalone display mode and installed UI");
    const standalonePage = await context.newPage();
    standalonePage.setDefaultTimeout(25_000);
    watch(standalonePage);
    activePage = standalonePage;
    await standalonePage.addInitScript(() => {
      const originalMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        if (
          query.includes("display-mode: standalone") ||
          query.includes("display-mode: fullscreen")
        ) {
          return {
            matches: true,
            media: query,
            onchange: null,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => false,
          };
        }
        return originalMatchMedia(query);
      };
      Object.defineProperty(navigator, "standalone", {
        configurable: true,
        get: () => true,
      });
    });
    await standalonePage.goto(`${BASE_URL}/login`, {
      waitUntil: "networkidle",
    });
    await waitForPath(standalonePage, "/login");
    assert.equal(
      await standalonePage.evaluate(() =>
        matchMedia("(display-mode: standalone)").matches
      ),
      true
    );
    await login(standalonePage);
    await waitForPath(standalonePage, "/");
    await expectBalance(standalonePage, "₹1,250.00");
    await goToNav(standalonePage, "Settings", "/settings");
    await waitForText(
      standalonePage,
      "VAULT is installed and running in standalone mode."
    );
    await standalonePage.getByText("Installed", { exact: true }).first().waitFor({
      state: "visible",
    });
    assert.equal(
      await standalonePage
        .getByRole("region", { name: "Install VAULT" })
        .count(),
      0,
      "Install prompt must not appear in standalone mode"
    );
    await assertNoHorizontalOverflow(standalonePage, "Standalone settings");
    await standalonePage.screenshot({
      path: path.join(RESULTS_DIR, "pwa-standalone-settings.png"),
    });
    await standalonePage.close();
    activePage = page;

    logStep("Final mobile layout checks");
    await assertNoHorizontalOverflow(page, "Dashboard");
    await goToNav(page, "Transactions", "/transactions");
    await assertNoHorizontalOverflow(page, "Transactions");
    await goToNav(page, "Settings", "/settings");
    await assertNoHorizontalOverflow(page, "Settings");

    if (pageErrors.length > 0) {
      throw new Error(`Browser page errors:\n${pageErrors.join("\n")}`);
    }

    console.log("\n✓ PWA end-to-end flow passed");
    if (consoleErrors.length > 0) {
      console.log(`\nConsole errors observed (${consoleErrors.length}):`);
      for (const message of consoleErrors) console.log(`  - ${message}`);
    }
  } catch (error) {
    if (activePage && !activePage.isClosed()) {
      await activePage
        .screenshot({
          path: path.join(RESULTS_DIR, "pwa-e2e-failure.png"),
          fullPage: true,
        })
        .catch(() => undefined);
    }
    console.error("\n✗ PWA end-to-end flow failed");
    console.error(error);
    process.exitCode = 1;
  } finally {
    await context.close().catch(() => undefined);
    if (swModified && originalSw !== null) {
      await writeFile(SW_PATH, originalSw, "utf8");
    }
    await rm(PROFILE_DIR, { recursive: true, force: true }).catch(
      () => undefined
    );
  }
}

function svAllowHeader(response) {
  return response.headers()["service-worker-allowed"];
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
