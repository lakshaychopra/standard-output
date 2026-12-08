import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyDeks, cleanDek, dekWriter, storiesToDek } from "../src/summarize.js";
import { story } from "./helpers.js";

function selection() {
  const lead = story();
  const cover = story();
  return Object.freeze({
    lead,
    coverLines: [cover],
    sections: [{ id: "ai", stories: [lead, cover, story(), story(), story()] }],
    wire: [],
  });
}

describe("cleanDek", () => {
  it("keeps one modest sentence and collapses whitespace", () => {
    assert.equal(cleanDek("  A team rebuilt its queue   and halved the latency.  "), "A team rebuilt its queue and halved the latency.");
  });

  it("rejects text that is too short, too long or carries markup", () => {
    assert.equal(cleanDek("Too short."), null);
    assert.equal(cleanDek(Array.from({ length: 41 }, () => "word").join(" ")), null);
    assert.equal(cleanDek("A sentence with <b>markup</b> in it is not allowed here."), null);
    assert.equal(cleanDek(undefined), null);
  });
});

describe("storiesToDek", () => {
  it("lists each story once, the lead first", () => {
    const input = selection();
    const ids = storiesToDek(input).map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(ids[0], input.lead.id);
    // The lead and the cover line are also the top two section stories: each is sent once.
    assert.equal(ids.length, 2);
  });
});

describe("applyDeks", () => {
  it("adds deks to copies and leaves the input unchanged", () => {
    const input = selection();
    const before = JSON.stringify(input);
    const output = applyDeks(input, new Map([[input.lead.id, "A dek for the lead story of the day."]]));
    assert.equal(JSON.stringify(input), before);
    assert.equal(output.lead.dek, "A dek for the lead story of the day.");
    assert.equal(output.sections[0].stories[0].dek, "A dek for the lead story of the day.");
    assert.equal(output.coverLines[0].dek, undefined);
    assert.notEqual(output.lead, input.lead);
  });

  it("handles a missing lead", () => {
    const output = applyDeks({ ...selection(), lead: null }, new Map());
    assert.equal(output.lead, null);
  });
});

describe("dekWriter", () => {
  it("returns the selection unchanged when no API key is set", async () => {
    const input = selection();
    assert.equal(await dekWriter({ apiKey: "" })(input), input);
  });
});
