// Discussion signals from Hacker News and Lobsters.
// A story that engineers discuss ranks higher, and the most discussed links form "The wire".
import { fetchJson } from "./net.js";
import { canonicalUrl, isHttpUrl } from "./text.js";

const HN_ITEM = "https://news.ycombinator.com/item?id=";

function hnStories(sinceEpoch) {
  const front = "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=60";
  const top = `https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=100&numericFilters=created_at_i>${sinceEpoch},points>80`;
  return Promise.all([fetchJson(front), fetchJson(top)]).then(([a, b]) =>
    [...a.hits, ...b.hits].map((hit) => ({
      site: "hn",
      title: hit.title,
      url: isHttpUrl(hit.url) ? hit.url : `${HN_ITEM}${hit.objectID}`,
      discussionUrl: `${HN_ITEM}${hit.objectID}`,
      points: hit.points ?? 0,
      comments: hit.num_comments ?? 0,
      created: new Date((hit.created_at_i ?? 0) * 1000).toISOString(),
    })),
  );
}

function lobstersStories() {
  return fetchJson("https://lobste.rs/hottest.json").then((stories) =>
    stories.map((story) => ({
      site: "lobsters",
      title: story.title,
      url: isHttpUrl(story.url) ? story.url : story.comments_url,
      discussionUrl: story.comments_url,
      points: story.score ?? 0,
      comments: story.comment_count ?? 0,
      created: story.created_at,
      tags: story.tags ?? [],
    })),
  );
}

// Keeps the strongest entry per site for each URL.
function indexByUrl(stories) {
  return stories.reduce((index, story) => {
    const key = canonicalUrl(story.url);
    const current = index.get(key) ?? {};
    const previous = current[story.site];
    if (previous && previous.points >= story.points) return index;
    const next = new Map(index);
    next.set(key, { ...current, [story.site]: story });
    return next;
  }, new Map());
}

// Lobsters is a much smaller room than Hacker News, so one of its votes counts for more.
const LOBSTERS_WEIGHT = 15;

export function heat(signal) {
  if (!signal) return 0;
  return (signal.hn?.points ?? 0) + LOBSTERS_WEIGHT * (signal.lobsters?.points ?? 0);
}

export async function fetchSignals(now = Date.now()) {
  const since = Math.floor(now / 1000) - 36 * 3600;
  const [hn, lobsters] = await Promise.allSettled([hnStories(since), lobstersStories()]);
  const errors = [hn, lobsters].filter((r) => r.status === "rejected").map((r) => r.reason.message);
  const stories = [hn, lobsters].flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return { byUrl: indexByUrl(stories), errors };
}

export function signalFor(signals, url) {
  return signals.byUrl.get(canonicalUrl(url)) ?? null;
}
