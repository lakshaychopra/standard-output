// Whole pages: an edition, the archive, the source list and the 404.
import { EDITION, SECTIONS, SITE } from "../config.js";
import { SOURCES } from "../sources.js";
import { storiesOf } from "../store.js";
import { contents } from "./contents.js";
import { cover } from "./cover.js";
import { folio } from "./folio.js";
import { dayMonth, editionPath, longDate, monthOf, plural, relativeDay, sectionById } from "./format.js";
import { externalUrl, html, sitePath } from "./html.js";
import { page } from "./layout.js";
import { paginate } from "./pagination.js";
import { department, editionNav } from "./section.js";
import { coverStory } from "./story.js";
import { wire } from "./wire.js";

const INK = Object.freeze({ bg: "#17181A", ink: "#FFFFFF" });

// The lead runs on the cover, so its section skips it.
export function editionParts(edition) {
  const stories = storiesOf(edition);
  const byId = new Map(stories.map((story) => [story.id, story]));
  const sections = edition.sections
    .map((s) => ({ id: s.id, stories: s.stories.filter((story) => story.id !== edition.leadId) }))
    .filter((s) => s.stories.length);
  return {
    lead: byId.get(edition.leadId) ?? null,
    coverLines: edition.coverIds.map((id) => byId.get(id)).filter(Boolean),
    sections,
    storyCount: stories.length,
  };
}

function coverStorySheet(edition, lead, pages) {
  if (!lead) return "";
  return html`<section class="sheet cover-story-sheet" aria-label="Cover story">
  ${coverStory(lead, edition.date)}
  ${folio(pages.sheet.get("lead"), edition)}
</section>`;
}

export function editionPage(edition, { path, current, assetVersion, previous, next }) {
  const parts = editionParts(edition);
  const pages = paginate(parts, edition.wire.length);
  const body = html`${cover(edition, parts, pages)}
${contents(edition, parts, pages)}
${coverStorySheet(edition, parts.lead, pages)}
${parts.sections.map((s) => department(s, edition, pages))}
${wire(edition.wire, edition, pages)}
${editionNav({ previous, next })}`;
  return page({
    title: `${SITE.name}, No. ${edition.issue}: ${longDate(edition.date)}`,
    description: parts.lead ? `${parts.lead.title}, and ${parts.storyCount - 1} more stories from the technology press.` : SITE.tagline,
    path,
    current,
    color: edition.color,
    assetVersion,
    body,
  });
}

function archiveRow(edition) {
  const { lead, storyCount } = editionParts(edition);
  return html`<li>
  <a href="${sitePath(editionPath(edition.date))}">
    <span class="swatch" style="--swatch-bg:${edition.color.bg};--swatch-ink:${edition.color.ink}">${edition.issue}</span>
    <span class="archive-date">${longDate(edition.date)}</span>
    <span class="archive-lead">${lead?.title ?? ""}</span>
    <span class="archive-count">${plural(storyCount, "story", "stories")}</span>
  </a>
</li>`;
}

function groupByMonth(editions) {
  const months = [...new Set(editions.map((e) => monthOf(e.date)))];
  return months.map((month) => ({ month, editions: editions.filter((e) => monthOf(e.date) === month) }));
}

export function archivePage(editions, { assetVersion }) {
  const newestFirst = [...editions].reverse();
  const body = html`<div class="page">
  <header class="page-head">
    <h1>Every issue</h1>
    <p>${plural(editions.length, "issue")} so far. Each day wears its own colour, from Sunday's rose to Saturday's sky.</p>
  </header>
  ${groupByMonth(newestFirst).map(
    (group) => html`<section class="archive-month"><h2>${group.month}</h2><ol class="archive-list">${group.editions.map(archiveRow)}</ol></section>`,
  )}
</div>`;
  return page({ title: `Archive, ${SITE.name}`, path: "/archive/", current: "archive", color: newestFirst[0]?.color ?? INK, assetVersion, body });
}

function sourceStatus(health, date) {
  if (!health) return html`<span class="status">Not checked yet</span>`;
  if (!health.ok) return html`<span class="status status-failed">Feed failed: ${health.error}</span>`;
  const newest = health.newest ? `, newest ${relativeDay(health.newest, date).toLowerCase()}` : "";
  return html`<span class="status">${plural(health.items, "item")}${newest}</span>`;
}

function sourceRow(source, health, date) {
  return html`<li>
  <a href="${externalUrl(source.site)}">${source.name}</a>
  <span class="source-kind">${source.kind}${source.topical ? ", sorted by topic" : ""}</span>
  ${sourceStatus(health, date)}
</li>`;
}

function method(latest) {
  return html`<section class="split method">
  <h2>How an issue is made</h2>
  <div class="prose">
  <p>Every morning at 05:00 UTC a script reads each feed below and the front pages of Hacker News and Lobsters. Nobody picks the stories by hand.</p>
  <p>Each story gets a score from three things: the weight we give its source, how recent it is, and how much engineers are discussing it. Stories lose half their freshness in about a day.</p>
  <p>A section holds up to ${EDITION.perSection} stories, and no source gets more than ${EDITION.perSourcePerSection} of them, so a busy publisher cannot take over a page. A story that ran in the last ${EDITION.dedupeEditions} issues does not run again.</p>
  <p>The text under a headline is the publisher's own opening, cut to ${EDITION.excerptWords} words, or a one-sentence summary written by Claude from that opening when the build has an API key.</p>
  ${latest ? html`<p>Issue No. ${latest.issue} read ${plural(latest.stats.sourcesOk, "feed")} of ${latest.stats.sources} and weighed ${plural(latest.stats.candidates, "story", "stories")}. It was built ${dayMonth(latest.generatedAt)}.</p>` : ""}
  </div>
</section>`;
}

export function sourcesPage(latest, { assetVersion }) {
  const health = new Map((latest?.sourceHealth ?? []).map((h) => [h.id, h]));
  const body = html`<div class="page">
  <header class="page-head">
    <h1>Sources</h1>
    <p>${plural(SOURCES.length, "feed")} from newsletters, engineering blogs, research labs and the trade press. Suggestions are welcome.</p>
  </header>
  ${method(latest)}
  ${SECTIONS.map(
    (s) => html`<section class="split"><h2>${sectionById(s.id).name}</h2><ul class="source-list">${SOURCES.filter((src) => src.section === s.id).map((src) =>
      sourceRow(src, health.get(src.id), latest?.date),
    )}</ul></section>`,
  )}
</div>`;
  return page({ title: `Sources, ${SITE.name}`, path: "/sources/", current: "sources", color: latest?.color ?? INK, assetVersion, body });
}

export function notFoundPage({ assetVersion, color }) {
  const body = html`<div class="page">
  <header class="page-head">
    <h1>Nothing at this address</h1>
    <p>The page moved or never existed. <a href="${sitePath("/")}">Read today's issue</a> or <a href="${sitePath("/archive/")}">find an earlier one</a>.</p>
  </header>
</div>`;
  return page({ title: `Not found, ${SITE.name}`, path: "/404.html", color: color ?? INK, assetVersion, body });
}
