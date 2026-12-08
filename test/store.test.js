import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seenUrls, storiesOf } from "../src/store.js";

const edition = (date, urls) => ({ date, sections: [{ id: "ai", stories: urls.map((url) => ({ url })) }] });

describe("storiesOf", () => {
  it("flattens the sections", () => {
    assert.equal(storiesOf({ sections: [{ stories: [1, 2] }, { stories: [3] }] }).length, 3);
  });
});

describe("seenUrls", () => {
  const editions = [
    edition("2026-12-01", ["https://a.example/1"]),
    edition("2026-12-02", ["https://a.example/2"]),
    edition("2026-12-03", ["https://www.a.example/3/"]),
    edition("2026-12-04", ["https://a.example/4"]),
  ];

  it("collects canonical URLs from the last editions before the date", () => {
    assert.deepEqual([...seenUrls(editions, "2026-12-04", 2)].sort(), ["a.example/2", "a.example/3"]);
  });

  it("ignores the edition for the date itself, so a rebuild can reuse its stories", () => {
    assert.ok(!seenUrls(editions, "2026-12-04", 5).has("a.example/4"));
  });

  it("returns an empty set when there is no history", () => {
    assert.equal(seenUrls([], "2026-12-04", 5).size, 0);
  });
});

describe("seenUrls regressions", () => {
  // Bug: a hot link ran on the wire on two days in a row.
  it("includes the wire links of earlier editions", () => {
    const withWire = [{ date: "2026-12-07", sections: [], wire: [{ url: "https://hot.example/x" }] }];
    assert.ok(seenUrls(withWire, "2026-12-08", 5).has("hot.example/x"));
  });
});
