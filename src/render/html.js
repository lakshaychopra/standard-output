// A tagged template that escapes every interpolated value unless it is marked raw.
// Feed content is untrusted. Nothing from a feed reaches the page without passing through here.
import { SITE } from "../config.js";
import { isHttpUrl } from "../text.js";

class Raw {
  constructor(value) {
    this.value = value;
  }

  toString() {
    return this.value;
  }
}

const ESCAPES = Object.freeze({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" });

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

export function raw(value) {
  return new Raw(String(value));
}

function render(value) {
  if (value === null || value === undefined || value === false) return "";
  if (Array.isArray(value)) return value.map(render).join("");
  if (value instanceof Raw) return value.value;
  return escapeHtml(value);
}

export function html(strings, ...values) {
  return raw(strings.reduce((out, chunk, i) => out + render(values[i - 1]) + chunk));
}

// Links that leave the site: only http(s) survives, re-serialized by the URL parser
// so stray whitespace and markup characters come out trimmed and percent-encoded.
// Anything else becomes inert.
export function externalUrl(url) {
  return isHttpUrl(url) ? new URL(url).href : "#";
}

// Links inside the site, prefixed for hosting under a subpath such as GitHub Pages.
export function sitePath(path) {
  return `${SITE.basePath}${path}`;
}

export function absoluteUrl(path) {
  return `${SITE.url.replace(/\/+$/, "")}${path}`;
}
