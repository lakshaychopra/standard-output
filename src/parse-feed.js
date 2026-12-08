// Normalizes RSS 2.0, RSS 1.0 (RDF) and Atom documents into one item shape:
// { url, title, summary, author, published, image, categories, sourceId }
import { XMLParser } from "fast-xml-parser";
import { cleanTitle, stripHtml, isHttpUrl } from "./text.js";

const ARRAY_TAGS = new Set(["item", "entry", "link", "category", "media:content", "media:thumbnail", "enclosure", "author", "dc:creator"]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
  parseTagValue: false,
  processEntities: true,
  htmlEntities: true,
  isArray: (name) => ARRAY_TAGS.has(name),
});

// A node can be a string, an object with #text, or an array of either.
function text(node) {
  if (node == null) return "";
  if (Array.isArray(node)) return text(node[0]);
  if (typeof node === "object") return String(node["#text"] ?? "");
  return String(node);
}

function atomLink(links) {
  const list = Array.isArray(links) ? links : [links];
  const alternate = list.find((l) => l && typeof l === "object" && (!l["@_rel"] || l["@_rel"] === "alternate"));
  if (alternate) return alternate["@_href"];
  return text(list[0]);
}

const PIXEL_HINTS = /(pixel|tracking|\/stat\?|feedburner|gravatar|emoji|\.svg(\?|$)|wp-includes|1x1|spacer)/i;

function firstImageInHtml(html) {
  for (const match of String(html ?? "").matchAll(/<img\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>/gi)) {
    const [tag, src] = match;
    if (PIXEL_HINTS.test(src)) continue;
    if (/\b(width|height)=["']?1["'\s>]/i.test(tag)) continue;
    return src.replace(/&amp;/g, "&");
  }
  return null;
}

function mediaImage(item) {
  const candidates = [
    ...(item["media:content"] ?? []),
    ...(item["media:thumbnail"] ?? []),
    ...(item["media:group"]?.["media:content"] ?? []),
    ...(item.enclosure ?? []).filter((e) => String(e["@_type"] ?? "").startsWith("image")),
  ];
  const image = candidates.find((c) => {
    const url = c?.["@_url"];
    const medium = c?.["@_medium"];
    return url && (!medium || medium === "image") && !PIXEL_HINTS.test(url);
  });
  return image?.["@_url"] ?? null;
}

function authorName(item) {
  const creator = text(item["dc:creator"]);
  if (creator) return creator;
  const author = item.author?.[0];
  if (author && typeof author === "object" && author.name) return text(author.name);
  const raw = text(author);
  // RSS <author> is often "email (Name)".
  const inParens = raw.match(/\(([^)]+)\)/);
  return inParens ? inParens[1] : raw.includes("@") ? "" : raw;
}

function pickSummary(item) {
  const candidates = [item.description, item.summary, item["media:group"]?.["media:description"], item["content:encoded"], item.content];
  for (const candidate of candidates) {
    const plain = stripHtml(text(candidate));
    if (plain.length >= 40) return plain;
  }
  return stripHtml(text(candidates.find(Boolean)));
}

function toDate(...values) {
  for (const value of values) {
    const time = Date.parse(text(value));
    if (Number.isFinite(time)) return new Date(time).toISOString();
  }
  return null;
}

function absolutize(url, base) {
  if (!url) return null;
  try {
    return new URL(url, base).toString();
  } catch {
    return null;
  }
}

// A guid stands in for the link only when it is a permalink with an absolute http(s) URL.
function guidUrl(guid) {
  const node = Array.isArray(guid) ? guid[0] : guid;
  if (node?.["@_isPermaLink"] === "false") return null;
  const value = text(node).trim();
  return /^https?:\/\//i.test(value) ? absolutize(value) : null;
}

function itemUrl(item, source) {
  if (!item.link) return guidUrl(item.guid);
  const raw = typeof item.link[0] === "object" ? atomLink(item.link) : text(item.link);
  return absolutize(String(raw ?? "").trim(), source.site);
}

function itemImage(item, url) {
  const html = text(item["content:encoded"]) || text(item.content) || text(item.description) || text(item.summary);
  const image = absolutize(mediaImage(item) ?? firstImageInHtml(html), url);
  return image && isHttpUrl(image) ? image : null;
}

function normalizeItem(item, source) {
  const url = itemUrl(item, source);
  const title = cleanTitle(text(item.title));
  if (!url || !isHttpUrl(url) || !title) return null;
  return {
    url,
    title,
    summary: pickSummary(item),
    author: stripHtml(authorName(item)),
    published: toDate(item.pubDate, item.published, item["dc:date"], item.updated),
    image: itemImage(item, url),
    categories: (item.category ?? []).map((c) => text(c) || c?.["@_term"]).filter(Boolean).slice(0, 8),
    sourceId: source.id,
  };
}

function rawItems(doc) {
  if (doc.rss) return doc.rss.channel?.item ?? [];
  if (doc.feed) return doc.feed.entry ?? [];
  if (doc["rdf:RDF"]) return doc["rdf:RDF"].item ?? [];
  throw new Error("Unknown feed format");
}

export function parseFeed(xml, source) {
  const doc = parser.parse(xml);
  return rawItems(doc)
    .map((item) => normalizeItem(item, source))
    .filter(Boolean);
}
