// A department: an opener with the department name, the feature, the second story, then the briefs in columns.
import { sectionById } from "./format.js";
import { folio } from "./folio.js";
import { html, sitePath } from "./html.js";
import { briefStory, featureStory, secondStory } from "./story.js";

function briefs(id, stories, date) {
  if (!stories.length) return "";
  return html`<section class="briefs" id="${id}-briefs" aria-labelledby="${id}-briefs-title">
  <h3 class="briefs-title" id="${id}-briefs-title">In brief</h3>
  <ol class="briefs-list">${stories.map((story) => briefStory(story, date))}</ol>
</section>`;
}

export function department({ id, stories }, edition, pages) {
  const info = sectionById(id);
  const [first, second, ...rest] = stories;
  return html`<section class="sheet department" id="${id}" aria-labelledby="${id}-title">
  <header class="department-head">
    <h2 id="${id}-title">${info.name}</h2>
    <p class="department-note">${info.note}</p>
  </header>
  <div class="department-body${second ? "" : " is-single"}">
    ${featureStory(first, edition.date)}
    ${second ? secondStory(second, edition.date) : ""}
  </div>
  ${briefs(id, rest, edition.date)}
  ${folio(pages.sheet.get(id), edition)}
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
