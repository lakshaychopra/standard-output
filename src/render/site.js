// Writes every page of the site into dist/ from the stored editions.
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { editionPath } from "./format.js";
import { atomFeed } from "./feed.js";
import { SCRIPTS, STYLESHEETS } from "./layout.js";
import { archivePage, editionPage, notFoundPage, sourcesPage } from "./pages.js";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
export const DIST_DIR = path.join(ROOT, "dist");
const STATIC_DIR = path.join(ROOT, "site");

async function writePage(relativePath, content) {
  const file = path.join(DIST_DIR, relativePath);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

// The stylesheet URLs carry a hash of every sheet, so a changed design is never served stale.
async function assetVersion() {
  const sheets = await Promise.all([...STYLESHEETS, ...SCRIPTS].map((file) => readFile(path.join(STATIC_DIR, file))));
  const hash = sheets.reduce((acc, css) => acc.update(css), createHash("sha1"));
  return hash.digest("hex").slice(0, 10);
}

function neighbours(editions, index) {
  const ref = (edition) => (edition ? { issue: edition.issue, path: editionPath(edition.date) } : null);
  return { previous: ref(editions[index - 1]), next: ref(editions[index + 1]) };
}

function editionPages(editions, version) {
  return editions.map((edition, index) => {
    const pagePath = editionPath(edition.date);
    const content = editionPage(edition, { path: pagePath, current: null, assetVersion: version, ...neighbours(editions, index) });
    return [path.join(pagePath, "index.html"), content];
  });
}

function homePage(editions, version) {
  const index = editions.length - 1;
  const latest = editions[index];
  return editionPage(latest, { path: "/", current: "today", assetVersion: version, ...neighbours(editions, index) });
}

// editions: oldest first.
export async function renderSite(editions) {
  if (!editions.length) throw new Error("There are no editions to render. Run the build without --offline first.");
  const version = await assetVersion();
  const latest = editions.at(-1);
  const pages = [
    ...editionPages(editions, version),
    ["index.html", homePage(editions, version)],
    ["archive/index.html", archivePage(editions, { assetVersion: version })],
    ["sources/index.html", sourcesPage(latest, { assetVersion: version })],
    ["404.html", notFoundPage({ assetVersion: version, color: latest.color })],
    ["feed.xml", atomFeed(editions)],
  ];
  await rm(DIST_DIR, { recursive: true, force: true });
  await cp(STATIC_DIR, DIST_DIR, { recursive: true });
  await Promise.all(pages.map(([file, content]) => writePage(file, content)));
  return { dir: DIST_DIR, pages: pages.length };
}
