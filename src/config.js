// Site identity and editorial rules. Change the name here; nothing else hard-codes it.

export const SITE = Object.freeze({
  name: "Standard Output",
  tagline: "A daily reading of the technology press",
  url: process.env.SITE_URL ?? "https://example.github.io/standard-output",
  basePath: process.env.BASE_PATH ?? "",
  botName: "StandardOutputBot",
  // The first edition. Issue numbers count days from here.
  firstIssue: "2026-12-08",
  timeZone: "UTC",
});

// Order here is the order on the page.
export const SECTIONS = Object.freeze([
  { id: "ai", name: "Machine intelligence", short: "AI", note: "Models, research and the people who build them." },
  { id: "engineering", name: "Engineering", short: "Engineering", note: "How teams design, ship and run software." },
  { id: "systems", name: "Systems", short: "Systems", note: "Languages, databases, chips and infrastructure." },
  { id: "security", name: "Security", short: "Security", note: "Breaches, research and the economics of attack." },
  { id: "industry", name: "Industry", short: "Industry", note: "Business, policy and the culture of technology." },
  { id: "web", name: "The web", short: "Web", note: "Browsers, CSS, interfaces and design." },
]);

export const EDITION = Object.freeze({
  // Stories newer than this compete for the edition.
  freshHours: 48,
  // A thin section may reach back this far, until it holds minPerSection stories.
  fallbackHours: 24 * 10,
  minPerSection: 5,
  perSection: 7,
  perSourcePerSection: 2,
  coverLines: 4,
  wireSize: 12,
  wireLobsters: 4,
  // How many earlier editions to check so a story never runs twice.
  dedupeEditions: 14,
  // Excerpt length on the page, in words. Short on purpose: we link, we do not republish.
  excerptWords: 42,
});
