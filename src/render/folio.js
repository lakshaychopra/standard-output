// The running folio at the foot of a page: the page number on the outer edge, then the magazine and the date.
// Even pages are left-hand pages, so their number sits on the left. Odd pages put it on the right.
import { SITE } from "../config.js";
import { longDate } from "./format.js";
import { html } from "./html.js";

export function folio(page, edition) {
  if (!page) return "";
  const side = page % 2 === 0 ? "verso" : "recto";
  return html`<footer class="folio folio-${side}">
  <span class="folio-page">${page}</span>
  <span class="folio-name">${SITE.name}</span>
  <span class="folio-date">No. ${edition.issue}, ${longDate(edition.date)}</span>
</footer>`;
}
