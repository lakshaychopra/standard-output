// Scores candidate stories and selects the edition: a lead, cover lines, sections and the wire.
import { EDITION, SECTIONS } from "./config.js";
import { heat } from "./signals.js";
import { canonicalUrl, titleKey } from "./text.js";

const HOUR = 3_600_000;

// A date more than a day ahead is a feed error, not a scoop: it never counts as fresh.
const MAX_CLOCK_SKEW_HOURS = 24;

export function ageHours(story, now) {
  if (!story.published) return 36;
  const hours = (now - Date.parse(story.published)) / HOUR;
  if (hours < -MAX_CLOCK_SKEW_HOURS) return Infinity;
  return Math.max(0, hours);
}

// A story's score: editorial weight, decayed by age, lifted by discussion.
export function score(story, now) {
  const freshness = Math.exp(-ageHours(story, now) / 36);
  const discussion = Math.log10(1 + heat(story.signal));
  const substance = story.summary.length > 120 ? 0.15 : 0;
  return story.weight * (0.5 + freshness) + 1.1 * discussion + substance;
}

export function dedupe(stories, seenUrls = new Set()) {
  const byUrl = new Set(seenUrls);
  const byTitle = new Set();
  return stories.filter((story) => {
    const urlKey = canonicalUrl(story.url);
    const tKey = titleKey(story.title);
    if (byUrl.has(urlKey) || (tKey && byTitle.has(tKey))) return false;
    byUrl.add(urlKey);
    byTitle.add(tKey);
    return true;
  });
}

function capPerSource(stories, cap) {
  const counts = new Map();
  return stories.filter((story) => {
    const count = counts.get(story.sourceId) ?? 0;
    counts.set(story.sourceId, count + 1);
    return count < cap;
  });
}

// Fresh stories first. A thin section is topped up with older ones, up to EDITION.minPerSection.
function pickSection(sectionId, stories, now) {
  const inSection = stories.filter((s) => s.section === sectionId).sort((a, b) => b.score - a.score);
  const fresh = capPerSource(inSection.filter((s) => ageHours(s, now) <= EDITION.freshHours), EDITION.perSourcePerSection);
  const older = inSection.filter((s) => ageHours(s, now) > EDITION.freshHours && ageHours(s, now) <= EDITION.fallbackHours);
  const topUp = capPerSource([...fresh, ...older], EDITION.perSourcePerSection).slice(fresh.length);
  const wanted = Math.max(0, EDITION.minPerSection - fresh.length);
  return [...fresh, ...topUp.slice(0, wanted)].slice(0, EDITION.perSection);
}

// The lead must be fresh and must have something to say under its headline.
function pickLead(sections, now) {
  const tops = sections.flatMap((section) => section.stories.slice(0, 2));
  const fresh = tops.filter((s) => ageHours(s, now) <= EDITION.freshHours);
  const pool = fresh.length ? fresh : tops;
  const withText = pool.filter((s) => s.summary.length > 60);
  return [...(withText.length ? withText : pool)].sort((a, b) => b.score - a.score)[0] ?? null;
}

// Cover lines: the strongest remaining story from as many different sections as possible.
function pickCoverLines(sections, lead) {
  const tops = sections
    .map((section) => section.stories.find((s) => s.id !== lead?.id))
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
  return tops.slice(0, EDITION.coverLines);
}

export function buildWire(signals, excludeUrls) {
  const rows = [...signals.byUrl.entries()]
    .filter(([key]) => !excludeUrls.has(key))
    .map(([, entry]) => {
      const primary = entry.hn ?? entry.lobsters;
      return { title: primary.title, url: primary.url, hn: entry.hn ?? null, lobsters: entry.lobsters ?? null, heat: heat(entry) };
    })
    .sort((a, b) => b.heat - a.heat);
  return reserveLobsters(dedupe(rows));
}

// Hacker News scores dwarf Lobsters scores, so the wire keeps a few places for Lobsters.
function reserveLobsters(ranked) {
  const lobsters = ranked.filter((row) => row.lobsters).slice(0, EDITION.wireLobsters);
  const rest = ranked.filter((row) => !lobsters.includes(row)).slice(0, EDITION.wireSize - lobsters.length);
  return [...lobsters, ...rest].sort((a, b) => b.heat - a.heat);
}

export function selectEdition(candidates, signals, { now, seenUrls }) {
  const scored = candidates.map((story) => ({ ...story, score: score(story, now) }));
  const unique = dedupe(scored.sort((a, b) => b.score - a.score), seenUrls);
  const sections = SECTIONS.map((section) => ({ id: section.id, stories: pickSection(section.id, unique, now) }));
  const lead = pickLead(sections, now);
  const coverLines = pickCoverLines(sections, lead);
  const used = new Set([...seenUrls, ...sections.flatMap((s) => s.stories.map((story) => canonicalUrl(story.url)))]);
  return { lead, coverLines, sections, wire: buildWire(signals, used) };
}
