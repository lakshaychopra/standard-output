// The wire: the links engineers discussed most in the last day and a half, ranked by discussion.
import { hostOf, plural } from "./format.js";
import { externalUrl, html } from "./html.js";
import { runningHead } from "./section.js";

function talk(label, signal) {
  if (!signal) return "";
  return html`<a href="${externalUrl(signal.discussionUrl)}" rel="noopener">${plural(signal.points, "point")}, ${plural(signal.comments, "comment")} on ${label}</a>`;
}

// The rank is printed in the markup: a CSS list counter does not count the grid items.
function row(item, rank) {
  return html`<li>
  <span class="wire-rank" aria-hidden="true">${rank}</span>
  <a class="wire-title" href="${externalUrl(item.url)}">${item.title}</a>
  <p class="wire-meta"><span class="wire-host">${hostOf(item.url)}</span>${talk("Hacker News", item.hn)}${talk("Lobsters", item.lobsters)}</p>
</li>`;
}

// The first wire page carries the title. The list numbers continue across pages, because the rank does.
export function wirePage({ items, start, opensSection }) {
  const head = opensSection
    ? html`<header class="wire-head">
  <h2 class="wire-name">The wire</h2>
  <p class="department-note">What engineers argued about on Hacker News and Lobsters, ranked by discussion. None of it appears in the pages before.</p>
</header>`
    : runningHead(null, "The wire, continued");
  return html`${head}
<ol class="wire-list" start="${start}">${items.map((item, i) => row(item, start + i))}</ol>`;
}
