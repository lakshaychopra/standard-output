// The contents page: the issue in numbers, then every department with its page numbers.
import { longDate, plural, sectionById, storyAnchor } from "./format.js";
import { folio } from "./folio.js";
import { html, sitePath } from "./html.js";

const CONTENTS_PAGES = Object.freeze({ first: 2, last: 3 });

function entry(story, pages) {
  return html`<li><a href="#${storyAnchor(story.id)}">
  <span class="contents-page">${pages.story.get(story.id)}</span>
  <span class="contents-title">${story.title}</span>
  <span class="contents-source">${story.sourceName}</span>
</a></li>`;
}

function department({ id, stories }, pages) {
  const [feature, second, ...briefs] = stories;
  return html`<li class="contents-department">
  <h3><a href="#${id}">${sectionById(id).name}</a></h3>
  <ul>
    ${entry(feature, pages)}
    ${second ? entry(second, pages) : ""}
    ${briefs.length ? html`<li class="contents-briefs"><a href="#${id}-briefs"><span class="contents-page">${pages.story.get(briefs[0].id)}</span><span class="contents-title">In brief: ${plural(briefs.length, "more story", "more stories")}</span></a></li>` : ""}
  </ul>
</li>`;
}

function coverStoryEntry(lead, pages) {
  if (!lead) return "";
  return html`<li class="contents-department contents-cover">
  <h3><a href="#${storyAnchor(lead.id)}">Cover story</a></h3>
  <ul>${entry(lead, pages)}</ul>
</li>`;
}

function wireEntry(wireCount, pages) {
  if (!wireCount) return "";
  return html`<li class="contents-department">
  <h3><a href="#wire">The wire</a></h3>
  <ul><li><a href="#wire"><span class="contents-page">${pages.wire}</span><span class="contents-title">${plural(wireCount, "link")} engineers argued about</span></a></li></ul>
</li>`;
}

function editorsNote(edition, storyCount) {
  const { sourcesOk, candidates } = edition.stats;
  return html`<p class="contents-note">This issue read ${plural(sourcesOk, "feed")} and weighed ${plural(candidates ?? storyCount, "story", "stories")}. It kept ${storyCount}. A script makes the choice by source, freshness and discussion, every morning at 05:00 UTC. <a href="${sitePath("/sources/")}">How an issue is made</a>.</p>`;
}

export function contents(edition, parts, pages) {
  return html`<section class="sheet contents" aria-labelledby="contents-title">
  <div class="contents-grid">
    <header class="contents-head">
      <h2 id="contents-title">Contents</h2>
      <p class="contents-issue">No. ${edition.issue}, ${longDate(edition.date)}</p>
      ${editorsNote(edition, parts.storyCount)}
    </header>
    <ol class="contents-list">
      ${coverStoryEntry(parts.lead, pages)}
      ${parts.sections.map((s) => department(s, pages))}
      ${wireEntry(edition.wire.length, pages)}
    </ol>
  </div>
  ${folio(CONTENTS_PAGES, edition)}
</section>`;
}
