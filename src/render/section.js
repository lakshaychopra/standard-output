// The pages of a department after its feature spread, the opener that keeps a feature on a left-hand page,
// and the way to the other issues.
import { plural, sectionById, storyAnchor } from "./format.js";
import { html, sitePath } from "./html.js";
import { pageStory } from "./story.js";

// The running head names the department at the top of each of its pages, as a printed magazine does.
export function runningHead(sectionId, label = sectionById(sectionId).name) {
  return html`<p class="running-head">${label}</p>`;
}

// A right-hand page that opens a department: its name, its note and the stories that follow.
export function opener({ section: id, stories }, book) {
  const info = sectionById(id);
  return html`<div class="opener" id="${id}">
  <h2 class="opener-name">${info.name}</h2>
  <p class="department-note">${info.note}</p>
  <ol class="opener-list">${stories.map(
    (story) => html`<li><a href="#${storyAnchor(story.id)}"><span class="opener-title">${story.title}</span><span class="opener-page">${book.story.get(story.id)}</span></a></li>`,
  )}</ol>
  <p class="opener-count">${plural(stories.length, "story", "stories")}</p>
</div>`;
}

// One to three stories. The first page of a department's stories may print its first story with a picture.
export function storiesPage({ section, stories, opensSection }, date) {
  const withPicture = stories.length === 1 || (opensSection && stories.length === 2);
  return html`${runningHead(section)}
<div class="stories" data-count="${stories.length}">
  ${stories.map((story, i) => pageStory(story, date, { withPicture: withPicture && i === 0 }))}
</div>`;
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
