// The cover: the issue colour, the wordmark, the lead story and the cover lines.
import { SITE } from "../config.js";
import { longDate, plural, sectionById, storyAnchor } from "./format.js";
import { html } from "./html.js";
import { leadStory } from "./story.js";

function coverLine(story) {
  return html`<li><a href="#${storyAnchor(story.id)}"><span class="cover-section">${sectionById(story.section).name}</span><span class="cover-title">${story.title}</span></a></li>`;
}

function folio(edition, storyCount) {
  return html`<div class="folio">
    <p>No. ${edition.issue}</p>
    <p><time datetime="${edition.date}">${longDate(edition.date)}</time></p>
    <p>${plural(storyCount, "story", "stories")} from ${plural(edition.stats.sourcesOk, "source")}</p>
  </div>`;
}

export function cover(edition, { lead, coverLines, storyCount }) {
  return html`<header class="cover">
  <div class="cover-inner">
    ${folio(edition, storyCount)}
    <h1 class="wordmark">${SITE.name}</h1>
    <div class="cover-grid">
      ${lead ? leadStory(lead, edition.date) : html`<p class="lead">No lead story today.</p>`}
      ${coverLines.length
        ? html`<nav class="cover-lines" aria-label="In this issue">
        <h2>In this issue</h2>
        <ul>${coverLines.map(coverLine)}</ul>
      </nav>`
        : ""}
    </div>
  </div>
</header>`;
}
