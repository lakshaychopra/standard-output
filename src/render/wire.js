// The wire: the links engineers discussed most in the last day and a half, ranked by discussion.
import { folio } from "./folio.js";
import { hostOf, plural } from "./format.js";
import { externalUrl, html } from "./html.js";

function talk(label, signal) {
  if (!signal) return "";
  return html`<a href="${externalUrl(signal.discussionUrl)}" rel="noopener">${plural(signal.points, "point")}, ${plural(signal.comments, "comment")} on ${label}</a>`;
}

function row(item) {
  return html`<li>
  <a class="wire-title" href="${externalUrl(item.url)}">${item.title}</a>
  <p class="wire-meta"><span class="wire-host">${hostOf(item.url)}</span>${talk("Hacker News", item.hn)}${talk("Lobsters", item.lobsters)}</p>
</li>`;
}

export function wire(items, edition, pages) {
  if (!items.length) return "";
  return html`<section class="sheet department wire" id="wire" aria-labelledby="wire-title">
  <header class="department-head">
    <h2 id="wire-title">The wire</h2>
    <p class="department-note">What engineers argued about on Hacker News and Lobsters, ranked by discussion. None of it appears in the pages before.</p>
  </header>
  <ol class="wire-list">${items.map(row)}</ol>
  ${folio(pages.sheet.get("wire"), edition)}
</section>`;
}
