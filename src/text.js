// Text helpers for feed content: entity decoding, HTML stripping, excerpts, URL keys.

const NAMED_ENTITIES = Object.freeze({
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“",
  mdash: "—", ndash: "–", hellip: "…", middot: "·",
  copy: "©", reg: "®", trade: "™", eacute: "é", times: "×",
});

export function decodeEntities(input) {
  return String(input ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    if (body[0] === "#") {
      const code = body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

// C0 controls, DEL and noncharacters: invalid in XML 1.0, so feed.xml must never carry them.
// Tab, LF and CR are left for the whitespace pass.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g;

const BOILERPLATE = [
  /The post .{1,200}? appeared first on .{1,120}?\.?$/i,
  /\b(Continue reading|Read more|Read the full (story|article|post))\b.*$/i,
  /\[(…|\.\.\.)\]\s*$/,
  /Comments$/,
];

export function stripHtml(html) {
  const withoutBlocks = String(html ?? "")
    .replace(/<(script|style|figcaption|pre|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  let text = decodeEntities(decodeEntities(withoutBlocks)).replace(CONTROL_CHARS, "").replace(/\s+/g, " ").trim();
  for (const pattern of BOILERPLATE) text = text.replace(pattern, "").trim();
  return text;
}

// Leading feed tags such as "[$]" or "[AINews]", and leading emoji, are publisher furniture.
const TITLE_PREFIX = /^(\s*(\[[^\]]{1,24}\]|[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+))+\s*/u;

export function cleanTitle(raw) {
  return stripHtml(raw).replace(/\s+([:;,.!?])/g, "$1").replace(TITLE_PREFIX, "");
}

// Cuts at a word boundary and closes with an ellipsis when the text was longer.
export function excerpt(text, maxWords = 48) {
  const words = String(text ?? "").split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(" ");
  const cut = words.slice(0, maxWords).join(" ").replace(/[,;:\-–—]+$/, "");
  return `${cut}…`;
}

export function wordCount(text) {
  return String(text ?? "").split(/\s+/).filter(Boolean).length;
}

const TRACKING_PARAMS = /^(utm_|ref$|ref_src$|source$|mc_cid$|mc_eid$|fbclid$|gclid$|sk$)/i;

export function canonicalUrl(raw) {
  try {
    const url = new URL(raw);
    url.hash = "";
    url.hostname = url.hostname.replace(/^www\./, "").toLowerCase();
    url.protocol = "https:";
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
    }
    const path = url.pathname.replace(/\/+$/, "") || "/";
    return `${url.hostname}${path}${url.search}`;
  } catch {
    return String(raw ?? "").trim().toLowerCase();
  }
}

// A loose key for spotting the same story under two different URLs.
export function titleKey(title) {
  return String(title ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 10)
    .join(" ");
}

export function isHttpUrl(raw) {
  try {
    const { protocol } = new URL(raw);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}
