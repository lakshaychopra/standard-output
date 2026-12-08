// One story at four sizes: the cover-story spread, a department feature, a second story, and a brief.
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

function author(story) {
  return story.author && story.author !== story.sourceName ? story.author : null;
}

export function byline(story) {
  const by = author(story);
  return html`<p class="byline">${by ? html`<span class="author">${by}</span>` : ""}<span class="source">${story.sourceName}</span></p>`;
}

function headline(story, level, className = "title") {
  const tag = `h${level}`;
  return html`<${tag} class="${className}"><a href="${externalUrl(story.url)}">${story.title}</a></${tag}>`;
}

// The photograph is optional. If it fails to load, the figure removes itself and the type carries the story.
function picture(story) {
  if (!story.image) return "";
  return html`<figure class="picture"><img src="${externalUrl(story.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></figure>`;
}

function readOn(story) {
  return html`<p class="read-on"><a href="${externalUrl(story.url)}">Read it at ${story.sourceName}</a></p>`;
}

// Two facing pages: the headline on the issue colour, the words on paper.
export function coverStory(story, date) {
  return html`<article class="spread" id="${storyAnchor(story.id)}" aria-labelledby="${storyAnchor(story.id)}-title">
  <div class="spread-verso">
    <p class="kicker">Cover story</p>
    <h2 class="spread-title" id="${storyAnchor(story.id)}-title"><a href="${externalUrl(story.url)}">${story.title}</a></h2>
  </div>
  <div class="spread-recto">
    ${picture(story)}
    ${byline(story)}
    <p class="standfirst drop">${standfirst(story)}</p>
    ${meta(story, date)}
    ${readOn(story)}
  </div>
</article>`;
}

export function featureStory(story, date) {
  return html`<article class="feature${story.image ? " has-picture" : ""}" id="${storyAnchor(story.id)}">
  ${picture(story)}
  <div class="feature-text">
    ${headline(story, 3)}
    ${byline(story)}
    <p class="standfirst drop">${standfirst(story)}</p>
    ${meta(story, date)}
  </div>
</article>`;
}

export function secondStory(story, date) {
  return html`<article class="second" id="${storyAnchor(story.id)}">
  ${headline(story, 3)}
  ${byline(story)}
  <p class="standfirst">${standfirst(story)}</p>
  ${meta(story, date)}
</article>`;
}

export function briefStory(story, date) {
  const text = standfirst(story);
  return html`<li class="brief" id="${storyAnchor(story.id)}">
  ${headline(story, 4)}
  ${text ? html`<p class="brief-text">${text}</p>` : ""}
  ${byline(story)}
  ${meta(story, date)}
</li>`;
}
