// Words and numbers as the page prints them: dates, counts, discussion lines, anchors.
import { createHash } from "node:crypto";
import { SECTIONS } from "../config.js";

const DAY = 86_400_000;

const LONG_DATE = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const SHORT_DATE = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const DAY_MONTH = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const atMidnight = (date) => new Date(`${date}T00:00:00Z`);

// "Tuesday 8 December 2026"
export function longDate(date) {
  return LONG_DATE.format(atMidnight(date)).replace(",", "");
}

// "December 2026"
export function monthOf(date) {
  return MONTH.format(atMidnight(date));
}

// "8 Dec 2026"
export function dayMonth(iso) {
  return DAY_MONTH.format(new Date(iso));
}

// Relative to the edition, not to the reader's clock, so archived pages stay true.
export function relativeDay(published, editionDate) {
  if (!published) return null;
  const days = Math.round((atMidnight(editionDate) - atMidnight(published.slice(0, 10))) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return SHORT_DATE.format(new Date(published));
}

export function plural(count, one, many = `${one}s`) {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

export function sectionById(id) {
  return SECTIONS.find((section) => section.id === id) ?? { id, name: id, short: id, note: "" };
}

// Discussion worth mentioning. Small numbers are noise, so they stay off the page.
const SITES = Object.freeze([
  { key: "hn", name: "Hacker News", min: 20 },
  { key: "lobsters", name: "Lobsters", min: 6 },
]);

export function discussionLinks(signal) {
  if (!signal) return [];
  return SITES.filter(({ key, min }) => (signal[key]?.points ?? 0) >= min).map(({ key, name }) => ({
    label: `${plural(signal[key].points, "point")} on ${name}`,
    href: signal[key].discussionUrl,
  }));
}

export function storyAnchor(id) {
  return `s-${createHash("sha1").update(id).digest("hex").slice(0, 8)}`;
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// A display headline has to fit its page, so a longer title gets a smaller size class.
export function titleSize(title) {
  if (title.length > 90) return "long";
  if (title.length > 55) return "medium";
  return "short";
}

export function editionPath(date) {
  return `/${date.replaceAll("-", "/")}/`;
}
