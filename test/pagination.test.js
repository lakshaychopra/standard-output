import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { folio } from "../src/render/folio.js";
import { paginate } from "../src/render/pagination.js";

const ids = (prefix, n) => Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}` }));
const kinds = (book) => book.pages.map((p) => p.kind);
const numbers = (book) => book.pages.map((p) => p.number);

describe("paginate", () => {
  const parts = {
    lead: { id: "lead" },
    sections: [
      { id: "ai", stories: ids("ai", 7) },
      { id: "web", stories: ids("web", 4) },
    ],
  };
  const book = paginate(parts, ids("w", 12));

  it("numbers the pages from 1 without a gap", () => {
    assert.deepEqual(numbers(book), book.pages.map((_, i) => i + 1));
    assert.equal(book.last, book.pages.length);
  });

  it("opens with the cover, the contents spread and the cover story spread", () => {
    assert.deepEqual(kinds(book).slice(0, 5), ["cover", "contents-verso", "contents-recto", "lead-verso", "lead-recto"]);
    assert.equal(book.story.get("lead"), 4);
  });

  it("sets each feature as a spread that starts on a left-hand page", () => {
    for (const p of book.pages.filter((page) => page.kind === "feature-verso")) {
      assert.equal(p.number % 2, 0, `feature of ${p.section} starts on ${p.number}`);
      assert.equal(book.pages[p.number].kind, "feature-recto");
    }
    assert.equal(book.story.get("ai0"), 6);
    assert.equal(book.section.get("ai"), 6);
  });

  it("puts the other stories of a department on an even number of pages, at most three a page", () => {
    // ai: 6 more stories on pages 8 and 9. web: 3 more stories on 12 and 13.
    const ai = book.pages.filter((p) => p.kind === "stories" && p.section === "ai");
    assert.deepEqual(ai.map((p) => p.stories.length), [3, 3]);
    const web = book.pages.filter((p) => p.kind === "stories" && p.section === "web");
    assert.deepEqual(web.map((p) => p.stories.length), [1, 2]);
    assert.equal(book.story.get("web1"), 12);
    assert.equal(book.story.get("web3"), 13);
  });

  it("gives the second story the first page of the department's other stories", () => {
    const first = book.pages.find((p) => p.kind === "stories" && p.section === "ai");
    assert.equal(first.stories[0].id, "ai1");
    assert.equal(first.opensSection, true);
  });

  it("sets six wire links a page, then closes on the back cover", () => {
    const wire = book.pages.filter((p) => p.kind === "wire");
    assert.deepEqual(wire.map((p) => [p.number, p.items.length, p.start]), [[14, 6, 1], [15, 6, 7]]);
    assert.equal(book.wire, 14);
    assert.equal(book.pages.at(-1).kind, "back");
    assert.equal(book.last, 16);
  });

  it("adds an opener page when a department would start on a right-hand page", () => {
    // ai has 2 stories: feature 4-5, second story 6. web must not start on 7, so 7 opens it.
    const odd = paginate({ lead: null, sections: [{ id: "ai", stories: ids("ai", 2) }, { id: "web", stories: ids("web", 1) }] }, []);
    assert.deepEqual(kinds(odd), ["cover", "contents-verso", "contents-recto", "feature-verso", "feature-recto", "stories", "opener", "feature-verso", "feature-recto", "back"]);
    assert.equal(odd.section.get("web"), 7);
    assert.equal(odd.story.get("web0"), 8);
    assert.equal(odd.wire, null);
  });

  it("splits seven other stories over four pages", () => {
    const seven = paginate({ lead: null, sections: [{ id: "ai", stories: ids("ai", 8) }] }, []);
    const pages = seven.pages.filter((p) => p.kind === "stories");
    assert.deepEqual(pages.map((p) => p.stories.length), [1, 2, 2, 2]);
  });

  it("skips a department with no stories", () => {
    const empty = paginate({ lead: null, sections: [{ id: "ai", stories: [] }] }, []);
    assert.deepEqual(kinds(empty), ["cover", "contents-verso", "contents-recto", "back"]);
  });
});

describe("folio", () => {
  const edition = { issue: 3, date: "2026-12-08" };

  it("puts an even page number on the left and an odd one on the right", () => {
    assert.match(String(folio(6, edition)), /folio-verso[\s\S]*<span class="folio-page">6<\/span>/);
    assert.match(String(folio(7, edition)), /folio-recto/);
  });

  it("prints nothing without a page", () => {
    assert.equal(String(folio(undefined, edition)), "");
  });
});
