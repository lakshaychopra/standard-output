// The contents spread. The left page holds the title and the editor's note. The right page lists
// each department as one link: its page, its name, its feature, and how many stories follow.
import { longDate, plural, sectionById, storyAnchor } from "./format.js";
import { html, sitePath } from "./html.js";

function entry({ href, page, label, title, more = "" }) {
  return html`<li><a href="${href}">
  <span class="contents-page">${page}</span>
  <span class="contents-label">${label}</span>
  <span class="contents-title">${title}</span>
  ${more ? html`<span class="contents-more">${more}</span>` : ""}
</a></li>`;
}

function storyEntry(story, label, book, more) {
  return entry({ href: `#${storyAnchor(story.id)}`, page: book.story.get(story.id), label, title: story.title, more });
}

function department({ id, stories }, book) {
  const [feature, ...rest] = stories;
  const more = rest.length ? `and ${plural(rest.length, "more story", "more stories")}` : "";
  return storyEntry(feature, sectionById(id).name, book, more);
}

function wireEntry(wireCount, book) {
  if (!wireCount) return "";
  return entry({ href: `#page-${book.wire}`, page: book.wire, label: "The wire", title: `${plural(wireCount, "link")} engineers argued about` });
}

function editorsNote(edition, storyCount) {
  const { sourcesOk, candidates } = edition.stats;
  return html`<p class="contents-note">This issue read ${plural(sourcesOk, "feed")} and weighed ${plural(candidates ?? storyCount, "story", "stories")}. It kept ${storyCount}. A script makes the choice by source, freshness and discussion, every morning at 05:00 UTC. <a href="${sitePath("/sources/")}">How an issue is made</a>.</p>`;
}

export function contentsVerso(edition, parts) {
  return html`<header class="contents-head">
  <h2 class="contents-name">Contents</h2>
  <p class="contents-issue">No. ${edition.issue}, ${longDate(edition.date)}</p>
  ${editorsNote(edition, parts.storyCount)}
</header>`;
}

export function contentsRecto(edition, parts, book) {
  return html`<ol class="contents-list" aria-label="Contents">
  ${parts.lead ? storyEntry(parts.lead, "Cover story", book) : ""}
  ${parts.sections.map((s) => department(s, book))}
  ${wireEntry(edition.wire.length, book)}
</ol>`;
}
