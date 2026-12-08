// Composes one day's edition: fetch every feed, score the candidates, select, and shape for storage.
import { EDITION, SITE } from "./config.js";
import { classify, isPromotional } from "./classify.js";
import { mapLimit, fetchText } from "./net.js";
import { parseFeed } from "./parse-feed.js";
import { selectEdition } from "./rank.js";
import { fetchSignals, signalFor } from "./signals.js";
import { SOURCES } from "./sources.js";
import { excerpt, isHttpUrl } from "./text.js";

const DAY = 86_400_000;

// One colour per weekday. The cover wears it; the archive shows it as a swatch.
export const ISSUE_COLORS = Object.freeze([
  { day: "Sunday", name: "Rose", bg: "#F4A6C0", ink: "#17181A" },
  { day: "Monday", name: "Cobalt", bg: "#2340D9", ink: "#FFFFFF" },
  { day: "Tuesday", name: "Yellow", bg: "#F2C230", ink: "#17181A" },
  { day: "Wednesday", name: "Viridian", bg: "#0B7A5C", ink: "#FFFFFF" },
  { day: "Thursday", name: "Magenta", bg: "#D21F75", ink: "#FFFFFF" },
  { day: "Friday", name: "Ultraviolet", bg: "#5B2BD9", ink: "#FFFFFF" },
  { day: "Saturday", name: "Sky", bg: "#6EC6F0", ink: "#17181A" },
]);

export function editionDate(now) {
  return new Date(now).toISOString().slice(0, 10);
}

export function issueNumber(date) {
  return Math.floor((Date.parse(date) - Date.parse(SITE.firstIssue)) / DAY) + 1;
}

export function issueColor(date) {
  return ISSUE_COLORS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

async function fetchSource(source) {
  const started = Date.now();
  try {
    const items = parseFeed(await fetchText(source.feed), source);
    const newest = items.map((i) => i.published).filter(Boolean).sort().at(-1) ?? null;
    return { source, items, health: { id: source.id, ok: true, items: items.length, newest, ms: Date.now() - started } };
  } catch (error) {
    return { source, items: [], health: { id: source.id, ok: false, items: 0, newest: null, error: String(error.message ?? error).slice(0, 160) } };
  }
}

function toCandidate(item, source, signals) {
  return {
    id: `${source.id}:${item.url}`,
    url: item.url,
    title: item.title,
    summary: item.summary ?? "",
    author: item.author ?? null,
    published: item.published ?? null,
    image: item.image ?? null,
    sourceId: source.id,
    sourceName: source.name,
    kind: source.kind,
    weight: source.weight,
    section: classify(item, source),
    signal: signalFor(signals, item.url),
  };
}

function usable(item) {
  return isHttpUrl(item.url) && item.title && !isPromotional(item);
}

// Only what the page needs is stored. Feed bodies stay out of the repo.
function slimSignal(signal) {
  if (!signal) return null;
  const pick = (s) => (s ? { points: s.points, comments: s.comments, discussionUrl: s.discussionUrl } : null);
  return { hn: pick(signal.hn), lobsters: pick(signal.lobsters) };
}

export function slimStory(story) {
  return {
    id: story.id,
    url: story.url,
    title: story.title,
    dek: story.dek ?? null,
    excerpt: excerpt(story.summary, EDITION.excerptWords),
    author: story.author,
    published: story.published,
    image: story.image,
    sourceId: story.sourceId,
    sourceName: story.sourceName,
    kind: story.kind,
    section: story.section,
    signal: slimSignal(story.signal),
    score: Math.round(story.score * 100) / 100,
  };
}

function slimWire(row) {
  const pick = (s) => (s ? { points: s.points, comments: s.comments, discussionUrl: s.discussionUrl } : null);
  return { title: row.title, url: row.url, hn: pick(row.hn), lobsters: pick(row.lobsters) };
}

export async function gatherCandidates(now) {
  const [results, signals] = await Promise.all([mapLimit(SOURCES, 10, fetchSource), fetchSignals(now)]);
  const candidates = results.flatMap(({ source, items }) =>
    items.filter(usable).map((item) => toCandidate(item, source, signals)),
  );
  return { candidates, signals, health: results.map((r) => r.health) };
}

// Turns a selection into the stored edition shape.
export function composeEdition({ selection, now, health, signalErrors, candidateCount }) {
  const date = editionDate(now);
  const sections = selection.sections.map((s) => ({ id: s.id, stories: s.stories.map(slimStory) }));
  const storyCount = sections.reduce((n, s) => n + s.stories.length, 0);
  return {
    date,
    issue: issueNumber(date),
    color: issueColor(date),
    generatedAt: new Date(now).toISOString(),
    leadId: selection.lead?.id ?? null,
    coverIds: selection.coverLines.map((s) => s.id),
    sections,
    wire: selection.wire.map(slimWire),
    stats: {
      sources: health.length,
      sourcesOk: health.filter((h) => h.ok).length,
      candidates: candidateCount,
      stories: storyCount,
    },
    sourceHealth: health,
    signalErrors,
  };
}

export async function buildEdition({ now = Date.now(), seenUrls = new Set(), enrich = async (s) => s } = {}) {
  const { candidates, signals, health } = await gatherCandidates(now);
  const selection = selectEdition(candidates, signals, { now, seenUrls });
  const enriched = await enrich(selection);
  return composeEdition({ selection: enriched, now, health, signalErrors: signals.errors, candidateCount: candidates.length });
}
