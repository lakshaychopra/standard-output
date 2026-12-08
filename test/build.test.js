import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { livenessProblems } from "../src/build.js";

function edition(overrides = {}) {
  const sections = ["ai", "engineering", "systems", "security", "industry", "web"].map((id) => ({ id, stories: [{}, {}, {}] }));
  return { leadId: "s1", sections, stats: { stories: 30, sources: 78, sourcesOk: 70 }, ...overrides };
}

describe("livenessProblems", () => {
  it("passes a healthy edition", () => {
    assert.deepEqual(livenessProblems(edition()), []);
  });

  it("rejects a thin edition", () => {
    const problems = livenessProblems(edition({ stats: { stories: 9, sources: 78, sourcesOk: 70 } }));
    assert.match(problems.join(), /only 9 stories/);
  });

  it("rejects an edition when most feeds failed", () => {
    const problems = livenessProblems(edition({ stats: { stories: 30, sources: 78, sourcesOk: 20 } }));
    assert.match(problems.join(), /only 20 of 78 feeds/);
  });

  it("rejects an edition with too few filled sections or no lead", () => {
    const sections = ["ai", "web", "systems", "security"].map((id, n) => ({ id, stories: n < 2 ? [{}] : [] }));
    const problems = livenessProblems(edition({ sections, leadId: null }));
    assert.equal(problems.length, 2);
    assert.match(problems.join(), /only 2 sections/);
    assert.match(problems.join(), /no lead/);
  });
});
