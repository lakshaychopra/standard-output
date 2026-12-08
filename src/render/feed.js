// An Atom feed with one entry per issue. Each entry lists the issue's stories.
import { SITE } from "../config.js";
import { editionPath, longDate, sectionById } from "./format.js";
import { absoluteUrl, escapeHtml, externalUrl, html } from "./html.js";
import { editionParts } from "./pages.js";

const FEED_ISSUES = 30;

function entryContent(edition) {
  const { lead, sections } = editionParts(edition);
  return html`${lead ? html`<p><a href="${externalUrl(lead.url)}">${lead.title}</a> (${lead.sourceName})</p>` : ""}
${sections.map(
  (s) => html`<h3>${sectionById(s.id).name}</h3><ul>${s.stories.map(
    (story) => html`<li><a href="${externalUrl(story.url)}">${story.title}</a> (${story.sourceName})</li>`,
  )}</ul>`,
)}`;
}

function entry(edition) {
  const url = absoluteUrl(editionPath(edition.date));
  // The HTML content is escaped a second time because it sits inside XML as type="html".
  return `  <entry>
    <title>${escapeHtml(`No. ${edition.issue}: ${longDate(edition.date)}`)}</title>
    <id>${escapeHtml(url)}</id>
    <link href="${escapeHtml(url)}"/>
    <updated>${edition.generatedAt}</updated>
    <content type="html">${escapeHtml(entryContent(edition).toString())}</content>
  </entry>`;
}

export function atomFeed(editions) {
  const recent = [...editions].reverse().slice(0, FEED_ISSUES);
  const updated = recent[0]?.generatedAt ?? new Date(0).toISOString();
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeHtml(SITE.name)}</title>
  <subtitle>${escapeHtml(SITE.tagline)}</subtitle>
  <id>${escapeHtml(absoluteUrl("/"))}</id>
  <link href="${escapeHtml(absoluteUrl("/"))}"/>
  <link rel="self" href="${escapeHtml(absoluteUrl("/feed.xml"))}"/>
  <updated>${updated}</updated>
${recent.map(entry).join("\n")}
</feed>
`;
}
