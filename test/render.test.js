import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { composeEdition } from "../src/edition.js";
import { selectEdition } from "../src/rank.js";
import { editionPage } from "../src/render/pages.js";
import { NOW, noSignals, story } from "./helpers.js";

const ATTACK = {
  title: `<script>alert("title")</script>`,
  url: "javascript:alert(1)",
  author: `"><img src=x onerror=alert(2)>`,
  summary: `<img src=x onerror=alert(3)> A summary that is long enough to make this the lead story of the day.`,
  image: `javascript:alert(4)`,
  sourceName: "<b>Evil</b>",
  weight: 5,
};

function hostileEdition() {
  const candidates = [story(ATTACK), ...["ai", "security", "systems", "web", "industry"].map((section) => story({ section }))];
  const selection = selectEdition(candidates, noSignals(), { now: NOW, seenUrls: new Set() });
  const health = [{ id: "example", ok: true }];
  return composeEdition({ selection, now: NOW, health, signalErrors: [], candidateCount: candidates.length });
}

describe("editionPage", () => {
  const edition = hostileEdition();
  const page = String(editionPage(edition, { path: "/", current: "today", assetVersion: "test", previous: null, next: null }));

  it("puts the hostile story on the cover", () => {
    assert.ok(edition.leadId);
    assert.match(page, /&lt;script&gt;alert\(&quot;title&quot;\)&lt;\/script&gt;/);
  });

  it("never prints feed markup as HTML", () => {
    assert.doesNotMatch(page, /<script>alert/);
    assert.doesNotMatch(page, /<img src=x/);
    assert.doesNotMatch(page, /<b>Evil<\/b>/);
  });

  it("never prints a javascript link or image", () => {
    assert.doesNotMatch(page, /(href|src)="\s*javascript:/i);
  });
});
