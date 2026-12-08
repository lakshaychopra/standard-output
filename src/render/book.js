// The issue as a book: one <section> per page of the plan in pagination.js.
// Without the page-turning script the pages stack. With it, they open two at a time.
import { contentsRecto, contentsVerso } from "./contents.js";
import { backCover, cover } from "./cover.js";
import { folio } from "./folio.js";
import { SITE } from "../config.js";
import { html, sitePath } from "./html.js";
import { opener, runningHead, storiesPage } from "./section.js";
import { featureRecto, featureVerso, leadRecto, leadVerso } from "./story.js";
import { wirePage } from "./wire.js";

// The covers carry no folio, as in print.
const NO_FOLIO = new Set(["cover", "back"]);

const RENDER = Object.freeze({
  cover: (page, { edition, parts, book }) => cover(edition, parts, book),
  "contents-verso": (page, { edition, parts }) => contentsVerso(edition, parts),
  "contents-recto": (page, { edition, parts, book }) => contentsRecto(edition, parts, book),
  "lead-verso": (page) => leadVerso(page.story),
  "lead-recto": (page, { edition }) => html`${runningHead(null, "Cover story")}${leadRecto(page.story, edition.date)}`,
  opener: (page, { book }) => opener(page, book),
  "feature-verso": (page) => featureVerso(page.story, page.section),
  "feature-recto": (page, { edition }) => html`${runningHead(page.section)}${featureRecto(page.story, edition.date)}`,
  stories: (page, { edition }) => storiesPage(page, edition.date),
  wire: (page) => wirePage(page),
  back: (page, { edition, neighbours }) => backCover(edition, neighbours),
});

function bookPage(page, context) {
  const n = page.number;
  return html`<section class="book-page book-page-${page.kind}" id="page-${n}" data-page="${n}" data-side="${n % 2 === 0 ? "verso" : "recto"}" aria-label="Page ${n}">
<div class="page-inner">
${RENDER[page.kind](page, context)}
${NO_FOLIO.has(page.kind) ? "" : folio(n, context.edition)}
</div>
</section>
`;
}

// The strip under the book: the name, the page controls and the way out. It stays hidden
// until the script opens the book, because the stacked pages need none of it.
function controls(book) {
  return html`<div class="book-strip" hidden>
  <a class="strip-name" href="${sitePath("/")}">${SITE.name}</a>
  <nav class="book-controls" aria-label="Pages">
    <button type="button" class="turn turn-back" data-turn="-1" aria-label="Previous pages"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <span class="book-where" aria-live="polite">Cover</span>
    <input class="book-scrub" type="range" min="0" max="${Math.floor(book.last / 2)}" value="0" aria-label="Go to pages">
    <button type="button" class="turn turn-next" data-turn="1" aria-label="Next pages"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
  </nav>
  <div class="strip-end">
    <button type="button" class="turn sound-toggle" aria-pressed="true" aria-label="Page sound"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="sound-on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="sound-off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>
    <nav class="strip-links" aria-label="Site"><a href="${sitePath("/archive/")}">Archive</a><a href="${sitePath("/sources/")}">Sources</a></nav>
  </div>
</div>`;
}

export function renderBook(context) {
  const { book } = context;
  return html`<div class="book" data-pages="${book.last}">
${book.pages.map((page) => bookPage(page, context))}</div><!-- book -->
${controls(book)}`;
}
