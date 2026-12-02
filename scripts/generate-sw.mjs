import { createHash } from "node:crypto";
import { access, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildServiceWorker } from "./sw-template.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NEXT_DIR = path.join(ROOT, ".next");
const PUBLIC_DIR = path.join(ROOT, "public");
const OUTPUT_FILE = path.join(PUBLIC_DIR, "sw.js");

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(absolute)));
    } else if (entry.isFile()) {
      files.push(absolute);
    }
  }
  return files;
}

function toUrlPath(absolute, base) {
  return "/" + path.relative(base, absolute).split(path.sep).join("/");
}

async function discoverShellRoutes() {
  const appDir = path.join(NEXT_DIR, "server", "app");
  const entries = await readdir(appDir, { withFileTypes: true });
  const routes = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
    if (entry.name.startsWith("_")) continue;

    const route =
      entry.name === "index.html"
        ? "/"
        : "/" + entry.name.slice(0, -".html".length);
    const rscFile = path.join(appDir, entry.name.replace(/\.html$/, ".rsc"));

    try {
      await access(rscFile);
    } catch {
      throw new Error(
        `Missing RSC output for ${route}. Build the app with Next.js App Router before generating the service worker.`
      );
    }

    routes.push(route);
  }

  if (!routes.includes("/")) {
    throw new Error("Could not find the root app shell in .next/server/app.");
  }

  return routes.sort((a, b) => a.localeCompare(b));
}

async function discoverPrecacheAssets() {
  const staticDir = path.join(NEXT_DIR, "static");
  const staticFiles = (await listFiles(staticDir)).filter(
    (file) => !file.endsWith(".map")
  );
  const staticAssets = staticFiles.map((file) => toUrlPath(file, staticDir));

  const iconDir = path.join(PUBLIC_DIR, "icons");
  let iconAssets = [];
  try {
    iconAssets = (await listFiles(iconDir)).map((file) =>
      toUrlPath(file, PUBLIC_DIR)
    );
  } catch {
    // The build still works without optional icon sources.
  }

  return [
    ...new Set([
      ...staticAssets.map((asset) => "/_next/static" + asset),
      ...iconAssets,
      "/manifest.webmanifest",
      "/offline.html",
      "/favicon.ico",
    ]),
  ].sort((a, b) => a.localeCompare(b));
}

async function main() {
  const buildId = (await readFile(path.join(NEXT_DIR, "BUILD_ID"), "utf8")).trim();
  const routes = await discoverShellRoutes();
  const assets = await discoverPrecacheAssets();

  const digest = createHash("sha256")
    .update(JSON.stringify({ buildId, routes, assets }))
    .digest("hex")
    .slice(0, 10);
  const version = `${buildId.replace(/[^a-zA-Z0-9._-]/g, "-")}-${digest}`;

  const source = buildServiceWorker({
    version,
    routes,
    assets,
    offlineUrl: "/offline.html",
  });

  await writeFile(OUTPUT_FILE, source, "utf8");

  console.log(
    `Generated public/sw.js (${version}) with ${routes.length} shell routes and ${assets.length} precache assets.`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
