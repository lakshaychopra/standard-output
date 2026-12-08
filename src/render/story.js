// One story at three sizes: the lead, a featured story, and a line in a list.
import { discussionLinks, relativeDay, storyAnchor } from "./format.js";
import { externalUrl, html } from "./html.js";

// A Claude dek when there is one, else the publisher's own opening words.
export function standfirst(story) {
  return story.dek || story.excerpt || "";
}

export function meta(story, date) {
  const when = relativeDay(story.published, date);
  const talk = discussionLinks(story.signal);
  if (!when && !talk.length) return "";
  return html`<p class="meta">${when ? html`<time datetime="${story.published}">${when}</time>` : ""}${talk.map(
    (link) => html`<a href="${externalUrl(link.href)}" rel="noopener">${link.label}</a>`,
  )}</p>`;
}

function byline(story) {
  const author = story.author && story.author !== story.sourceName ? story.author : null;
  return html`<p class="source">${story.sourceName}${author ? html`<span class="author">${author}</span>` : ""}</p>`;
}

function headline(story, level) {
  const tag = `h${level}`;
  return html`<${tag} class="title"><a href="${externalUrl(story.url)}">${story.title}</a></${tag}>`;
}

// The photograph is optional. If it fails to load, the figure removes itself and the type carries the story.
function picture(story) {
  if (!story.image) return "";
  return html`<figure class="picture"><img src="${externalUrl(story.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></figure>`;
}

export function leadStory(story, date) {
  return html`<article class="lead" id="${storyAnchor(story.id)}">
  ${byline(story)}
  ${headline(story, 2)}
  <p class="standfirst">${standfirst(story)}</p>
  ${meta(story, date)}
</article>`;
}

export function featuredStory(story, date, { withPicture = false } = {}) {
  return html`<article class="feature${withPicture && story.image ? " has-picture" : ""}" id="${storyAnchor(story.id)}">
  ${withPicture ? picture(story) : ""}
  <div class="feature-text">
    ${byline(story)}
    ${headline(story, 3)}
    <p class="standfirst">${standfirst(story)}</p>
    ${meta(story, date)}
  </div>
</article>`;
}

export function listStory(story, date) {
  return html`<li class="brief" id="${storyAnchor(story.id)}">
  ${byline(story)}
  ${headline(story, 3)}
  ${meta(story, date)}
</li>`;
}
