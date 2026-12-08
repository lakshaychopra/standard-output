// The page shell: head, top bar and footer, shared by every page.
import { SITE } from "../config.js";
import { SOURCES } from "../sources.js";
import { absoluteUrl, html, sitePath } from "./html.js";

// base.css carries the shell and the inner pages. issue.css carries the pages of an issue, and book.css opens them as a book.
export const STYLESHEETS = Object.freeze(["base.css", "issue.css", "book.css"]);
// book.js turns the pages. Without it, the pages of an issue stack and read top to bottom.
// Order matters: book.js uses the globals that the two scripts before it define.
export const SCRIPTS = Object.freeze(["paper-sound.js", "leaf.js", "book.js"]);

const FONTS =
  "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Source+Serif+4:ital,opsz,wght@0,8..60,300..700;1,8..60,300..700&display=swap";

const NAV = Object.freeze([
  { id: "today", label: "Today", path: "/" },
  { id: "archive", label: "Archive", path: "/archive/" },
  { id: "sources", label: "Sources", path: "/sources/" },
]);

function head({ title, description, path, color, assetVersion, book }) {
  return html`<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="${color.bg}">
<link rel="canonical" href="${absoluteUrl(path)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${absoluteUrl(path)}">
<link rel="alternate" type="application/atom+xml" title="${SITE.name}" href="${sitePath("/feed.xml")}">
<link rel="icon" href="${sitePath("/favicon.svg")}" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
${STYLESHEETS.map((file) => html`<link rel="stylesheet" href="${sitePath(`/${file}?v=${assetVersion}`)}">`)}
${book ? SCRIPTS.map((file) => html`<script defer src="${sitePath(`/${file}?v=${assetVersion}`)}"></script>`) : ""}
</head>`;
}

function topBar(current) {
  return html`<header class="bar">
  <div class="bar-inner">
    <a class="bar-name" href="${sitePath("/")}">${SITE.name}</a>
    <nav class="bar-nav" aria-label="Site">
      ${NAV.map((item) => html`<a href="${sitePath(item.path)}"${item.id === current ? html` aria-current="page"` : ""}>${item.label}</a>`)}
    </nav>
  </div>
</header>`;
}

function footer() {
  return html`<footer class="foot">
  <div class="foot-inner">
    <p class="foot-name">${SITE.name}</p>
    <p class="foot-note">Assembled every morning at 05:00 UTC from ${SOURCES.length} feeds and the front pages of Hacker News and Lobsters. Headlines go to the original publisher. Excerpts are short on purpose: read the piece where it was published.</p>
    <p class="foot-links"><a href="${sitePath("/archive/")}">Every issue</a> <a href="${sitePath("/sources/")}">How it is made</a> <a href="${sitePath("/feed.xml")}">Atom feed</a></p>
  </div>
</footer>`;
}

// color: the issue colour of the page, set as custom properties so the stylesheet can use it anywhere.
// book: the page is an issue. It loads the page-turning script, and the back cover replaces the site footer.
export function page({ title, description = SITE.tagline, path, current, color, assetVersion, body, book = false }) {
  return `<!doctype html>
<html lang="en"${book ? ' class="has-book"' : ""} style="--issue-bg:${color.bg};--issue-ink:${color.ink}">
${head({ title, description, path, color, assetVersion, book })}
<body>
<a class="skip" href="#main">Skip to the stories</a>
${topBar(current)}
<main id="main">
${body}
</main>
${book ? "" : footer()}
</body>
</html>
`;
}
