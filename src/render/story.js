// One story as the pages print it: the two halves of a spread, and a story on a page of stories.
import { discussionLinks, relativeDay, sectionById, storyAnchor, titleSize } from "./format.js";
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
  return html`<${tag} class="${className}" id="${storyAnchor(story.id)}-title"><a href="${externalUrl(story.url)}">${story.title}</a></${tag}>`;
}

// The photograph is optional. If it fails to load, the figure removes itself and the type carries the page.
export function picture(story) {
  if (!story.image) return "";
  return html`<figure class="picture"><img src="${externalUrl(story.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></figure>`;
}

function readOn(story) {
  return html`<p class="read-on"><a href="${externalUrl(story.url)}">Read it at ${story.sourceName}</a></p>`;
}

// The left page of the cover story: the headline on the issue colour.
export function leadVerso(story) {
  return html`<article class="lead-verso" id="${storyAnchor(story.id)}" aria-labelledby="${storyAnchor(story.id)}-title">
  <p class="kicker">Cover story<span>${sectionById(story.section).name}</span></p>
  ${headline(story, 2, `lead-title lead-title-${titleSize(story.title)}`)}
  ${byline(story)}
</article>`;
}

// The right page of the cover story: the picture and the words.
export function leadRecto(story, date) {
  return html`<div class="lead-recto">
  ${picture(story)}
  <p class="standfirst drop">${standfirst(story)}</p>
  ${meta(story, date)}
  ${readOn(story)}
</div>`;
}

// The left page of a feature: the department name over the picture. The spread starts here, so the story's anchor does too.
export function featureVerso(story, sectionId) {
  const section = sectionById(sectionId);
  return html`<div class="feature-verso" id="${storyAnchor(story.id)}">
  <header class="department-head">
    <h2 class="department-name">${section.name}</h2>
    <p class="department-note">${section.note}</p>
  </header>
  ${picture(story)}
</div>`;
}

// The right page of a feature: the headline and the words, set large.
export function featureRecto(story, date) {
  return html`<article class="feature-recto" aria-labelledby="${storyAnchor(story.id)}-title">
  <p class="kicker">Feature</p>
  ${headline(story, 3, "feature-title")}
  ${byline(story)}
  <p class="standfirst drop">${standfirst(story)}</p>
  ${meta(story, date)}
  ${readOn(story)}
</article>`;
}

// A story on a page of stories. The page sets its size from the number of stories it holds.
export function pageStory(story, date, { withPicture = false } = {}) {
  const text = standfirst(story);
  return html`<article class="story" id="${storyAnchor(story.id)}" aria-labelledby="${storyAnchor(story.id)}-title">
  ${withPicture ? picture(story) : ""}
  ${headline(story, 3)}
  ${byline(story)}
  ${text ? html`<p class="standfirst">${text}</p>` : ""}
  ${meta(story, date)}
</article>`;
}
