// Small factories for test data. Each call returns a new object.
const NOW = Date.parse("2026-12-08T05:00:00Z");
const HOUR = 3_600_000;

export { NOW };

export function hoursAgo(hours) {
  return new Date(NOW - hours * HOUR).toISOString();
}

let counter = 0;

export function story(overrides = {}) {
  counter += 1;
  return {
    id: `s${counter}`,
    url: `https://example.com/story/${counter}`,
    title: `Notes on topic${counter} from the field`,
    summary: "A summary that is long enough to pass the lead filter, because the lead needs text under it.",
    author: "A. Writer",
    published: hoursAgo(4),
    image: null,
    sourceId: `source-${counter}`,
    sourceName: `Source ${counter}`,
    kind: "blog",
    section: "engineering",
    weight: 1,
    signal: null,
    ...overrides,
  };
}

export function noSignals() {
  return { byUrl: new Map(), errors: [] };
}
