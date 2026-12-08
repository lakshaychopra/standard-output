// A section: a sticky title on the left, two featured stories and a list on the right.
import { plural, sectionById } from "./format.js";
import { html, sitePath } from "./html.js";
import { featuredStory, listStory } from "./story.js";

export function sectionIndex(sections, wireCount) {
  return html`<nav class="index" aria-label="Sections">
  <div class="index-inner">
    <ul>
      ${sections.map((s) => html`<li><a href="#${s.id}">${sectionById(s.id).name}<span class="count">${s.stories.length}</span></a></li>`)}
      ${wireCount ? html`<li><a href="#wire">The wire<span class="count">${wireCount}</span></a></li>` : ""}
    </ul>
  </div>
</nav>`;
}

export function section({ id, stories }, date) {
  const info = sectionById(id);
  const [first, second, ...rest] = stories;
  return html`<section class="section" id="${id}" aria-labelledby="${id}-title">
  <header class="section-head">
    <h2 id="${id}-title">${info.name}</h2>
    <p class="section-note">${info.note}</p>
    <p class="section-count">${plural(stories.length, "story", "stories")}</p>
  </header>
  <div class="section-body">
    ${featuredStory(first, date, { withPicture: true })}
    ${second ? featuredStory(second, date) : ""}
    ${rest.length ? html`<ol class="briefs">${rest.map((story) => listStory(story, date))}</ol>` : ""}
  </div>
</section>`;
}

export function editionNav({ previous, next }) {
  if (!previous && !next) return "";
  const link = (edition, rel, label) =>
    edition ? html`<a rel="${rel}" href="${sitePath(edition.path)}"><span>${label}</span>No. ${edition.issue}</a>` : html`<span></span>`;
  return html`<nav class="issues" aria-label="Other issues">
  ${link(previous, "prev", "Previous issue")}
  ${link(next, "next", "Next issue")}
</nav>`;
}
