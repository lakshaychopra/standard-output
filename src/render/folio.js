// The running folio at the foot of each sheet: the page numbers on the outer edge, then the magazine and the date.
// A sheet that covers several pages prints its range, so every page number in the contents appears on a folio.
// The side follows the last page: even pages are left-hand pages, so their number sits on the left.
import { SITE } from "../config.js";
import { longDate } from "./format.js";
import { html } from "./html.js";

// range: { first, last }, or nothing for a sheet with no page.
export function folio(range, edition) {
  if (!range) return "";
  const { first, last } = range;
  const side = last % 2 === 0 ? "verso" : "recto";
  const label = last > first ? `${first}–${last}` : `${first}`;
  return html`<footer class="folio folio-${side}">
  <span class="folio-page">${label}</span>
  <span class="folio-name">${SITE.name}</span>
  <span class="folio-date">No. ${edition.issue}, ${longDate(edition.date)}</span>
</footer>`;
}
