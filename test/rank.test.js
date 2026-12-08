import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EDITION } from "../src/config.js";
import { ageHours, buildWire, dedupe, score, selectEdition } from "../src/rank.js";
import { canonicalUrl } from "../src/text.js";
import { NOW, hoursAgo, noSignals, story } from "./helpers.js";

describe("ageHours", () => {
  it("measures hours since publication and never goes negative", () => {
    assert.equal(ageHours(story({ published: hoursAgo(10) }), NOW), 10);
    assert.equal(ageHours(story({ published: hoursAgo(-5) }), NOW), 0);
  });

  it("treats an undated story as a day and a half old", () => {
    assert.equal(ageHours(story({ published: null }), NOW), 36);
  });
});

describe("score", () => {
  it("ranks a fresh story above the same story a week old", () => {
    assert.ok(score(story({ published: hoursAgo(2) }), NOW) > score(story({ published: hoursAgo(168) }), NOW));
  });

  it("lifts a story that engineers discuss", () => {
    const quiet = story();
    const discussed = story({ signal: { hn: { points: 400 } } });
    assert.ok(score(discussed, NOW) > score(quiet, NOW));
  });

  it("lifts a story with a higher editorial weight", () => {
    assert.ok(score(story({ weight: 1.4 }), NOW) > score(story({ weight: 1 }), NOW));
  });
});

describe("dedupe", () => {
  it("drops a second copy of the same URL, ignoring tracking parameters", () => {
    const a = story({ url: "https://example.com/a" });
    const b = story({ url: "https://www.example.com/a/?utm_source=x" });
    assert.deepEqual(dedupe([a, b]).map((s) => s.id), [a.id]);
  });

  it("drops the same headline under a different URL", () => {
    const a = story({ title: "Rust 2.0 is released today" });
    const b = story({ title: "Rust 2.0 Is Released Today!" });
    assert.equal(dedupe([a, b]).length, 1);
  });

  it("drops URLs printed in an earlier edition", () => {
    const a = story();
    assert.equal(dedupe([a], new Set([canonicalUrl(a.url)])).length, 0);
  });

  it("does not change the input array", () => {
    const input = Object.freeze([story(), story()]);
    assert.equal(dedupe(input).length, 2);
  });
});

describe("selectEdition", () => {
  it("tops up a thin section with older stories, up to the minimum", () => {
    const fresh = [story({ section: "web", published: hoursAgo(5) })];
    const older = Array.from({ length: 6 }, () => story({ section: "web", published: hoursAgo(24 * 4) }));
    const tooOld = story({ section: "web", published: hoursAgo(24 * 11), weight: 3 });
    const { sections } = selectEdition([...fresh, ...older, tooOld], noSignals(), { now: NOW, seenUrls: new Set() });
    const web = sections.find((s) => s.id === "web").stories;
    assert.equal(web.length, EDITION.minPerSection);
    assert.equal(web[0].id, fresh[0].id);
    assert.ok(!web.some((s) => s.id === tooOld.id));
  });

  it("keeps a full section to fresh stories and caps it", () => {
    const fresh = Array.from({ length: 9 }, () => story({ section: "ai", published: hoursAgo(3) }));
    const older = story({ section: "ai", published: hoursAgo(24 * 4), weight: 5 });
    const { sections } = selectEdition([...fresh, older], noSignals(), { now: NOW, seenUrls: new Set() });
    const ai = sections.find((s) => s.id === "ai").stories;
    assert.equal(ai.length, EDITION.perSection);
    assert.ok(!ai.some((s) => s.id === older.id));
  });

  it("caps each source per section", () => {
    const sameSource = Array.from({ length: 5 }, () => story({ section: "systems", sourceId: "lwn" }));
    const { sections } = selectEdition(sameSource, noSignals(), { now: NOW, seenUrls: new Set() });
    assert.equal(sections.find((s) => s.id === "systems").stories.length, EDITION.perSourcePerSection);
  });

  it("picks a lead with text and keeps it out of the cover lines", () => {
    const silent = story({ summary: "", weight: 3 });
    const others = ["ai", "security", "industry", "web", "systems"].map((section) => story({ section }));
    const { lead, coverLines } = selectEdition([silent, ...others], noSignals(), { now: NOW, seenUrls: new Set() });
    assert.notEqual(lead.id, silent.id);
    assert.ok(lead.summary.length > 60);
    assert.ok(!coverLines.some((s) => s.id === lead.id));
    assert.ok(coverLines.length <= EDITION.coverLines);
  });

  it("returns no lead for an empty candidate list", () => {
    const { lead, sections } = selectEdition([], noSignals(), { now: NOW, seenUrls: new Set() });
    assert.equal(lead, null);
    assert.ok(sections.every((s) => s.stories.length === 0));
  });
});

describe("buildWire", () => {
  const hnRow = (n) => ({ hn: { title: `HN story item${n}`, url: `https://hn.example/${n}`, points: 1000 - n } });
  const lobRow = (n) => ({ lobsters: { title: `Lobsters story link${n}`, url: `https://lob.example/${n}`, points: 10 } });

  function signalsOf(rows) {
    const primary = (row) => row.hn ?? row.lobsters;
    return { byUrl: new Map(rows.map((row) => [canonicalUrl(primary(row).url), row])), errors: [] };
  }

  it("keeps places for Lobsters even when Hacker News scores are higher", () => {
    const rows = [...Array.from({ length: 20 }, (_, n) => hnRow(n)), ...Array.from({ length: 6 }, (_, n) => lobRow(n))];
    const wire = buildWire(signalsOf(rows), new Set());
    assert.equal(wire.length, EDITION.wireSize);
    assert.equal(wire.filter((row) => row.lobsters).length, EDITION.wireLobsters);
  });

  it("orders the wire by heat", () => {
    const rows = [...Array.from({ length: 20 }, (_, n) => hnRow(n)), lobRow(1)];
    const heats = buildWire(signalsOf(rows), new Set()).map((row) => row.heat);
    assert.deepEqual(heats, [...heats].sort((a, b) => b - a));
  });

  it("leaves out links already printed in the sections", () => {
    const rows = [hnRow(1), hnRow(2)];
    const wire = buildWire(signalsOf(rows), new Set([canonicalUrl("https://hn.example/1")]));
    assert.deepEqual(wire.map((row) => row.url), ["https://hn.example/2"]);
  });
});

describe("rank regressions", () => {
  // Bug: a date far in the future counted as age 0, so it ranked as new every day.
  it("treats a story dated more than a day ahead as too old to run", () => {
    assert.equal(ageHours(story({ published: hoursAgo(-24 * 365) }), NOW), Infinity);
    const { sections } = selectEdition([story({ section: "web", published: hoursAgo(-24 * 365) })], noSignals(), { now: NOW, seenUrls: new Set() });
    assert.equal(sections.find((s) => s.id === "web").stories.length, 0);
  });

  it("allows a small clock skew in the future", () => {
    assert.equal(ageHours(story({ published: hoursAgo(-2) }), NOW), 0);
  });

  // Bug: a thin section topped up with old stories could supply the lead.
  it("prefers a fresh lead over a stronger old story", () => {
    const old = story({ section: "web", published: hoursAgo(24 * 5), weight: 9 });
    const fresh = story({ section: "ai", published: hoursAgo(3), weight: 1 });
    const { lead } = selectEdition([old, fresh], noSignals(), { now: NOW, seenUrls: new Set() });
    assert.equal(lead.id, fresh.id);
  });
});

describe("wire regressions", () => {
  // Bug: a hot link ran on the wire on two days in a row, because the signal window is 36 hours.
  it("leaves out links that earlier editions printed", () => {
    const hn = (n) => ({ title: `Thread number${n} about compilers`, url: `https://hot.example/${n}`, points: 300 - n, comments: 10 });
    const signals = { byUrl: new Map([["hot.example/1", { hn: hn(1) }], ["hot.example/2", { hn: hn(2) }]]), errors: [] };
    const { wire } = selectEdition([], signals, { now: NOW, seenUrls: new Set(["hot.example/1"]) });
    assert.deepEqual(wire.map((row) => row.url), ["https://hot.example/2"]);
  });
});
