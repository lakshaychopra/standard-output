// Editions live as one JSON file per day in data/editions. The repo is the archive.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { canonicalUrl } from "./text.js";

export const DATA_DIR = path.resolve(import.meta.dirname, "..", "data", "editions");

const DATE_FILE = /^\d{4}-\d{2}-\d{2}\.json$/;

export async function readEditions() {
  await mkdir(DATA_DIR, { recursive: true });
  const files = (await readdir(DATA_DIR)).filter((f) => DATE_FILE.test(f)).sort();
  const editions = await Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(DATA_DIR, f), "utf8"))));
  return editions;
}

export async function writeEdition(edition) {
  await mkdir(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, `${edition.date}.json`);
  await writeFile(file, `${JSON.stringify(edition, null, 2)}\n`);
  return file;
}

export function storiesOf(edition) {
  return edition.sections.flatMap((section) => section.stories);
}

// URLs printed in recent editions, in a section or on the wire, so a link never runs twice.
export function seenUrls(editions, beforeDate, count) {
  const recent = editions.filter((e) => e.date < beforeDate).slice(-count);
  const printed = recent.flatMap((edition) => [...storiesOf(edition), ...(edition.wire ?? [])]);
  return new Set(printed.map((entry) => canonicalUrl(entry.url)));
}
