// Builds today's edition and renders the whole site.
//   node src/build.js            fetch feeds, write data/editions/<date>.json, render dist/
//   node src/build.js --offline  render dist/ from the stored editions only
import { EDITION } from "./config.js";
import { buildEdition, editionDate } from "./edition.js";
import { renderSite } from "./render/site.js";
import { readEditions, seenUrls, writeEdition } from "./store.js";
import { dekWriter } from "./summarize.js";

// An edition below these floors means the pipeline broke. Fail the run instead of publishing it.
const FLOORS = Object.freeze({ stories: 15, sourceShare: 0.5, sections: 4 });

export function livenessProblems(edition) {
  const problems = [];
  const filled = edition.sections.filter((s) => s.stories.length > 0).length;
  if (edition.stats.stories < FLOORS.stories) problems.push(`only ${edition.stats.stories} stories (floor ${FLOORS.stories})`);
  if (edition.stats.sourcesOk < edition.stats.sources * FLOORS.sourceShare) {
    problems.push(`only ${edition.stats.sourcesOk} of ${edition.stats.sources} feeds answered`);
  }
  if (filled < FLOORS.sections) problems.push(`only ${filled} sections have stories (floor ${FLOORS.sections})`);
  if (!edition.leadId) problems.push("no lead story");
  return problems;
}

function report(edition) {
  const failed = edition.sourceHealth.filter((h) => !h.ok);
  console.info(`edition ${edition.date}, No. ${edition.issue}: ${edition.stats.stories} stories from ${edition.stats.sourcesOk}/${edition.stats.sources} feeds, ${edition.stats.candidates} candidates, ${edition.wire.length} on the wire`);
  failed.forEach((h) => console.warn(`  feed failed: ${h.id}: ${h.error}`));
  edition.signalErrors.forEach((message) => console.warn(`  signal failed: ${message}`));
}

async function buildToday(editions) {
  const now = Date.now();
  const seen = seenUrls(editions, editionDate(now), EDITION.dedupeEditions);
  const edition = await buildEdition({ now, seenUrls: seen, enrich: dekWriter() });
  report(edition);
  const problems = livenessProblems(edition);
  if (problems.length) throw new Error(`Edition rejected: ${problems.join("; ")}`);
  console.info(`wrote ${await writeEdition(edition)}`);
  return [...editions.filter((e) => e.date !== edition.date), edition];
}

async function main() {
  const offline = process.argv.includes("--offline");
  const stored = await readEditions();
  const editions = offline ? stored : await buildToday(stored);
  const site = await renderSite(editions);
  console.info(`rendered ${site.pages} pages for ${editions.length} editions into ${site.dir}`);
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
