// The book must agree with itself: a page number printed on the cover, the contents or a folio
// must be the page that really holds the story. A stale number sends the reader to the wrong page.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { composeEdition } from "../src/edition.js";
import { selectEdition } from "../src/rank.js";
import { editionPage } from "../src/render/pages.js";
import { NOW, noSignals, story } from "./helpers.js";

const SECTION_IDS = ["ai", "engineering", "systems", "security", "industry", "web"];

function wireItem(n) {
  return { title: `Wire link ${n}`, url: `https://wire.example/${n}`, hn: null, lobsters: null };
}

function fullEdition() {
  const candidates = SECTION_IDS.flatMap((section, s) =>
    Array.from({ length: 3 + s }, (_, i) => story({ section, weight: 6 - s + i / 10 })),
  );
  const selection = selectEdition(candidates, noSignals(), { now: NOW, seenUrls: new Set() });
  const edition = composeEdition({ selection, now: NOW, health: [{ id: "x", ok: true }], signalErrors: [], candidateCount: candidates.length });
  return { ...edition, wire: Array.from({ length: 9 }, (_, i) => wireItem(i + 1)) };
}

// Splits the page into book pages: [{ number, html }].
function bookPages(document) {
  return [...document.matchAll(/<section class="book-page[^"]*"[^>]*data-page="(\d+)"[\s\S]*?(?=<section class="book-page|<\/div><!-- book -->)/g)].map(
    (m) => ({ number: Number(m[1]), html: m[0] }),
  );
}

function pageOfId(pages) {
  return new Map(pages.flatMap((p) => [...p.html.matchAll(/ id="([^"]+)"/g)].map((m) => [m[1], p.number])));
}

describe("the book", () => {
  const document = String(editionPage(fullEdition(), { path: "/", current: "today", assetVersion: "t", previous: null, next: null }));
  const pages = bookPages(document);
  const where = pageOfId(pages);

  it("numbers its pages from 1 without a gap", () => {
    assert.ok(pages.length > 10, `only ${pages.length} pages`);
    assert.deepEqual(pages.map((p) => p.number), pages.map((_, i) => i + 1));
  });

  it("prints on each folio the number of its own page", () => {
    for (const p of pages) {
      const printed = p.html.match(/<span class="folio-page">(\d+)<\/span>/);
      if (printed) assert.equal(Number(printed[1]), p.number);
    }
    assert.equal(pages.filter((p) => p.html.includes("folio-page")).length, pages.length - 2, "every page but the covers has a folio");
  });

  it("sends every page number on the cover and the contents to the page that holds the story", () => {
    const refs = [...document.matchAll(/<a href="#([^"]+)"[^>]*>(?:(?!<\/a>)[\s\S])*?<span class="(?:cover-line|cover-story|contents|opener)-page">(?:Page )?(\d+)<\/span>/g)];
    assert.ok(refs.length >= 10, `only ${refs.length} page references`);
    for (const [, id, number] of refs) assert.equal(where.get(id), Number(number), `#${id} is printed as page ${number}`);
  });

  it("has a target for every link inside the book", () => {
    for (const [, id] of document.matchAll(/href="#([^"]+)"/g)) assert.ok(id === "main" || where.has(id), `#${id} has no target`);
  });

  it("closes on the back cover with the way to other issues", () => {
    assert.match(pages.at(-1).html, /book-page-back/);
  });
});
