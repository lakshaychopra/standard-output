import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { folio } from "../src/render/folio.js";
import { paginate } from "../src/render/pagination.js";

const ids = (prefix, n) => Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}` }));

describe("paginate", () => {
  const parts = {
    lead: { id: "lead" },
    sections: [
      { id: "ai", stories: ids("ai", 7) },
      { id: "web", stories: ids("web", 1) },
    ],
  };
  const pages = paginate(parts, 12);

  it("puts the cover story on the spread after the contents", () => {
    assert.equal(pages.story.get("lead"), 4);
  });

  it("gives a feature a spread, the second story a page, and four briefs a page", () => {
    // ai opens on 6: feature 6-7, second story 8, five briefs on 9-10.
    assert.equal(pages.section.get("ai"), 6);
    assert.equal(pages.story.get("ai0"), 6);
    assert.equal(pages.story.get("ai1"), 8);
    assert.equal(pages.story.get("ai2"), 9);
    assert.equal(pages.story.get("ai5"), 9);
    assert.equal(pages.story.get("ai6"), 10);
  });

  it("starts each department after the last page of the one before", () => {
    assert.equal(pages.section.get("web"), 11);
    assert.equal(pages.wire, 13);
  });

  it("numbers an issue with no lead and no wire", () => {
    const bare = paginate({ lead: null, sections: [{ id: "ai", stories: ids("x", 1) }] }, 0);
    assert.equal(bare.section.get("ai"), 4);
    assert.equal(bare.wire, null);
  });
});

describe("paginate sheet ranges", () => {
  const pages = paginate({ lead: { id: "lead" }, sections: [{ id: "ai", stories: ids("ai", 7) }, { id: "sec", stories: ids("sec", 2) }] }, 9);

  it("gives every sheet the first and the last page it covers", () => {
    assert.deepEqual(pages.sheet.get("lead"), { first: 4, last: 5 });
    assert.deepEqual(pages.sheet.get("ai"), { first: 6, last: 10 });
    assert.deepEqual(pages.sheet.get("sec"), { first: 11, last: 13 });
    assert.deepEqual(pages.sheet.get("wire"), { first: 14, last: 15 });
    assert.equal(pages.last, 15);
  });

  it("puts every story page inside the range of its sheet", () => {
    for (const [id, page] of pages.story) {
      const sheetId = id === "lead" ? "lead" : id.replace(/\d+$/, "");
      const { first, last } = pages.sheet.get(sheetId);
      assert.ok(page >= first && page <= last, `${id} on ${page} is outside ${first}-${last}`);
    }
  });

  it("puts exactly four briefs on one page", () => {
    const four = paginate({ lead: null, sections: [{ id: "ai", stories: ids("ai", 6) }] }, 8);
    assert.deepEqual(four.sheet.get("ai"), { first: 4, last: 7 });
    assert.deepEqual(four.sheet.get("wire"), { first: 8, last: 8 });
  });
});

describe("folio", () => {
  const edition = { issue: 3, date: "2026-12-08" };

  it("prints a page range when a sheet covers more than one page", () => {
    const out = String(folio({ first: 6, last: 10 }, edition));
    assert.match(out, /<span class="folio-page">6–10<\/span>/);
    assert.match(out, /folio-verso/);
  });

  it("prints one number for a one-page sheet and puts odd pages on the right", () => {
    const out = String(folio({ first: 3, last: 3 }, edition));
    assert.match(out, /<span class="folio-page">3<\/span>/);
    assert.match(out, /folio-recto/);
  });

  it("prints nothing without a page", () => {
    assert.equal(String(folio(undefined, edition)), "");
  });
});
