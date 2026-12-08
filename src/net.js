import { SITE } from "./config.js";

const DEFAULT_TIMEOUT_MS = 15_000;

const HEADERS = Object.freeze({
  "user-agent": `${SITE.botName}/1.0 (+${SITE.url})`,
  accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, application/json;q=0.8, */*;q=0.5",
});

async function request(url, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const response = await fetch(url, {
    headers: HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${new URL(url).host}`);
  }
  return response;
}

// Full-content feeds reach about 8 MB. The cap only stops a host that streams without end.
const DEFAULT_MAX_BYTES = 16 * 1024 * 1024;

async function readCapped(response, maxBytes) {
  const chunks = [];
  let size = 0;
  // Leaving the loop early cancels the stream and closes the connection.
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new Error(`Response from ${new URL(response.url).host} is larger than ${maxBytes} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);

// A byte order mark wins, then the Content-Type charset, then the XML declaration.
function charsetOf(contentType, bytes) {
  if (bytes.subarray(0, 3).equals(UTF8_BOM)) return "utf-8";
  const fromHeader = /charset\s*=\s*["']?([\w.:-]+)/i.exec(contentType ?? "")?.[1];
  const prolog = bytes.subarray(0, 256).toString("latin1");
  const fromProlog = /^\s*<\?xml[^>]*\bencoding\s*=\s*["']([\w.:-]+)["']/i.exec(prolog)?.[1];
  return fromHeader ?? fromProlog ?? "utf-8";
}

function decode(bytes, label) {
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    // An unknown label: UTF-8 is the most likely real encoding.
    return new TextDecoder("utf-8").decode(bytes);
  }
}

async function readText(url, options = {}) {
  const response = await request(url, options);
  const bytes = await readCapped(response, options.maxBytes ?? DEFAULT_MAX_BYTES);
  return decode(bytes, charsetOf(response.headers.get("content-type"), bytes));
}

// One retry, because a single dropped connection is the most common feed failure.
async function withRetry(task, retries = 1) {
  try {
    return await task();
  } catch (error) {
    if (retries <= 0) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    return withRetry(task, retries - 1);
  }
}

export function fetchText(url, options = {}) {
  return withRetry(() => readText(url, options), options.retries);
}

export function fetchJson(url, options = {}) {
  return withRetry(async () => JSON.parse(await readText(url, options)), options.retries);
}

// Runs async tasks with at most `limit` in flight. Keeps input order in the result.
export async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
