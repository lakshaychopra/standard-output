// The cover: the issue colour, the masthead, the cover story as the cover art, and the cover lines.
import { SITE } from "../config.js";
import { longDate, plural, sectionById, storyAnchor } from "./format.js";
import { html } from "./html.js";

// The cover line has to fit the cover, so a longer headline gets a smaller size.
function headlineSize(title) {
  if (title.length > 90) return "long";
  if (title.length > 55) return "medium";
  return "short";
}

function coverLine(story, pages) {
  return html`<li><a href="#${storyAnchor(story.id)}">
  <span class="cover-line-section">${sectionById(story.section).name}<span class="cover-line-page">${pages.story.get(story.id)}</span></span>
  <span class="cover-line-title">${story.title}</span>
</a></li>`;
}

function coverStoryLine(lead, pages) {
  if (!lead) return html`<p class="cover-story">No cover story today.</p>`;
  return html`<a class="cover-story" href="#${storyAnchor(lead.id)}">
  <span class="cover-story-source">${lead.sourceName}</span>
  <span class="cover-story-title cover-story-${headlineSize(lead.title)}">${lead.title}</span>
  ${lead.dek ? html`<span class="cover-story-dek">${lead.dek}</span>` : ""}
  <span class="cover-story-page">Page ${pages.story.get(lead.id)}</span>
</a>`;
}

export function cover(edition, { lead, coverLines, storyCount }, pages) {
  return html`<header class="cover">
  <div class="cover-inner">
    <div class="cover-top">
      <p>No. ${edition.issue}</p>
      <p>${SITE.tagline}</p>
      <p><time datetime="${edition.date}">${longDate(edition.date)}</time></p>
    </div>
    <h1 class="wordmark">${SITE.name}</h1>
    <div class="cover-body">
      ${coverStoryLine(lead, pages)}
      ${coverLines.length
        ? html`<nav class="cover-lines" aria-label="Also in this issue"><ul>${coverLines.map((story) => coverLine(story, pages))}</ul></nav>`
        : ""}
    </div>
    <p class="cover-foot">${plural(storyCount, "story", "stories")} from ${plural(edition.stats.sourcesOk, "source")}, ${plural(pages.last, "page")}</p>
  </div>
</header>`;
}
