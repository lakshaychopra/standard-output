// The wire: the links engineers discussed most in the last day and a half, ranked by discussion.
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

export function wire(items) {
  if (!items.length) return "";
  return html`<section class="wire" id="wire" aria-labelledby="wire-title">
  <header class="section-head">
    <h2 id="wire-title">The wire</h2>
    <p class="section-note">What engineers argued about on Hacker News and Lobsters, ranked by discussion. Not in the sections above.</p>
  </header>
  <ol class="wire-list">${items.map(row)}</ol>
</section>`;
}
