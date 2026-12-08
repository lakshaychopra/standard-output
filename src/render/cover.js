// The front cover and the back cover. Both wear the issue colour.
import { SITE } from "../config.js";
import { SOURCES } from "../sources.js";
import { longDate, plural, sectionById, storyAnchor, titleSize } from "./format.js";
import { html, sitePath } from "./html.js";
import { editionNav } from "./section.js";

function coverLine(story, book) {
  return html`<li><a href="#${storyAnchor(story.id)}">
  <span class="cover-line-section">${sectionById(story.section).name}<span class="cover-line-page">${book.story.get(story.id)}</span></span>
  <span class="cover-line-title">${story.title}</span>
</a></li>`;
}

function coverStoryLine(lead, book) {
  if (!lead) return html`<p class="cover-story">No cover story today.</p>`;
  return html`<a class="cover-story" href="#${storyAnchor(lead.id)}">
  <span class="cover-story-source">${lead.sourceName}</span>
  <span class="cover-story-title cover-story-${titleSize(lead.title)}">${lead.title}</span>
  ${lead.dek ? html`<span class="cover-story-dek">${lead.dek}</span>` : ""}
  <span class="cover-story-page">Page ${book.story.get(lead.id)}</span>
</a>`;
}

export function cover(edition, { lead, coverLines, storyCount }, book) {
  return html`<header class="cover">
  <div class="cover-top">
    <p>No. ${edition.issue}</p>
    <p><time datetime="${edition.date}">${longDate(edition.date)}</time></p>
  </div>
  <h1 class="wordmark">${SITE.name}</h1>
  <p class="cover-tagline">${SITE.tagline}</p>
  ${coverStoryLine(lead, book)}
  ${coverLines.length ? html`<nav class="cover-lines" aria-label="Also in this issue"><ul>${coverLines.map((story) => coverLine(story, book))}</ul></nav>` : ""}
  <p class="cover-foot">${plural(storyCount, "story", "stories")} from ${plural(edition.stats.sourcesOk, "source")}, ${plural(book.last, "page")}</p>
</header>`;
}

// The back cover: what the magazine is, when the next issue comes, and the way to other issues.
export function backCover(edition, neighbours) {
  return html`<footer class="back">
  <p class="back-name">${SITE.name}</p>
  <p class="back-next">The next issue goes to press at 05:00 UTC tomorrow.</p>
  <p class="back-note">Assembled every morning from ${SOURCES.length} feeds and the front pages of Hacker News and Lobsters. Each headline goes to the original publisher. The excerpts are short on purpose: read each piece where it was published.</p>
  ${editionNav(neighbours)}
  <p class="back-links"><a href="${sitePath("/archive/")}">Every issue</a> <a href="${sitePath("/sources/")}">How it is made</a> <a href="${sitePath("/feed.xml")}">Atom feed</a></p>
  <p class="back-issue">No. ${edition.issue}, ${longDate(edition.date)}</p>
</footer>`;
}
