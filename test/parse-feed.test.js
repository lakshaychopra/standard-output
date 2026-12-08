import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { parseFeed } from "../src/parse-feed.js";

const SOURCE = Object.freeze({ id: "example", site: "https://example.com/" });
const fixture = (name) => readFile(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

describe("parseFeed with RSS 2.0", async () => {
  const items = parseFeed(await fixture("rss.xml"), SOURCE);

  it("drops items without a title or with a non-http link", () => {
    assert.deepEqual(items.map((i) => i.title), ["A native API & more", "Relative link post"]);
  });

  it("reads the author, date, summary and media image", () => {
    const [first] = items;
    assert.equal(first.author, "Ada Lovelace");
    assert.equal(first.published, "2026-12-07T10:00:00.000Z");
    assert.equal(first.summary, "The first paragraph of a long post that explains a native API in plain words.");
    assert.equal(first.image, "https://example.com/cover.jpg");
    assert.equal(first.sourceId, "example");
  });

  it("resolves relative links and images against the site", () => {
    const second = items[1];
    assert.equal(second.url, "https://example.com/posts/two");
    assert.equal(second.image, "https://example.com/images/two.png");
  });

  it("takes the name out of an RSS email author and prefers the longer body", () => {
    const second = items[1];
    assert.equal(second.author, "Grace Hopper");
    assert.match(second.summary, /^A much longer body/);
    assert.equal(second.published, null);
  });
});

describe("parseFeed with Atom", async () => {
  const [entry] = parseFeed(await fixture("atom.xml"), SOURCE);

  it("uses the alternate link and strips markup from the title", () => {
    assert.equal(entry.url, "https://example.org/entry/1");
    assert.equal(entry.title, "Atom entry title");
  });

  it("prefers the published date over updated", () => {
    assert.equal(entry.published, "2026-12-06T08:30:00.000Z");
    assert.equal(entry.author, "Linus");
    assert.deepEqual(entry.categories, ["linux"]);
  });
});

describe("parseFeed with RSS 1.0 (RDF)", async () => {
  const [item] = parseFeed(await fixture("rdf.xml"), SOURCE);

  it("reads dc:date and dc:creator", () => {
    assert.equal(item.url, "https://example.net/a");
    assert.equal(item.published, "2026-12-05T11:00:00.000Z");
    assert.equal(item.author, "Ken");
  });
});

describe("parseFeed with an unknown document", () => {
  it("throws, so the source health records the failure", () => {
    assert.throws(() => parseFeed("<html><body>Not a feed</body></html>", SOURCE), /Unknown feed format/);
  });
});

describe("parseFeed regressions", async () => {
  // Bug: an opaque guid with no link became a made-up URL on the source's site.
  it("uses a guid as the link only when it is a permalink", async () => {
    const items = parseFeed(await fixture("guid.xml"), SOURCE);
    assert.deepEqual(items.map((i) => i.url), ["https://example.com/p/1", "https://example.com/p/2"]);
  });
});
