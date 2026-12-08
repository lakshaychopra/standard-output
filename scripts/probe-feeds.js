// Fetches every feed in src/sources.js once and prints its health.
// Run it after you add or change a source: npm run probe
import { SOURCES } from "../src/sources.js";
import { fetchText } from "../src/net.js";
import { parseFeed } from "../src/parse-feed.js";

const DAY = 24 * 60 * 60 * 1000;

async function probe(source) {
  const started = Date.now();
  try {
    const xml = await fetchText(source.feed);
    const items = parseFeed(xml, source);
    const newest = items.map((i) => i.published).filter(Boolean).sort().at(-1);
    const ageDays = newest ? Math.round((Date.now() - Date.parse(newest)) / DAY) : null;
    const withImage = items.filter((i) => i.image).length;
    return { id: source.id, ok: true, items: items.length, ageDays, withImage, ms: Date.now() - started };
  } catch (error) {
    return { id: source.id, ok: false, error: error.message, ms: Date.now() - started };
  }
}

const results = await Promise.all(SOURCES.map(probe));
for (const r of results) {
  const line = r.ok
    ? `ok    ${r.id.padEnd(16)} items=${String(r.items).padStart(3)} newest=${r.ageDays ?? "?"}d images=${r.withImage}`
    : `FAIL  ${r.id.padEnd(16)} ${r.error}`;
  console.log(line);
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} feeds answered.`);
process.exitCode = failed > 0 ? 1 : 0;
