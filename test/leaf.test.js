// The turning leaf in site/leaf.js. It is a browser script, so the test runs it with a stand-in window.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

function loadLeaf() {
  const source = readFileSync(new URL("../site/leaf.js", import.meta.url), "utf8");
  const win = {};
  new Function("window", source)(win);
  return win.bookLeaf;
}

describe("the turning leaf", () => {
  const leaf = loadLeaf();

  // The leaf curls, so its free edge crosses the spine before its hinge stands upright at the middle of the turn.
  // A reader who lets go once the free edge is over the spine sees the page more than half turned, and it must land.
  it("lands a released page once its free edge crosses the spine, before the hinge is upright", () => {
    assert.equal(typeof leaf.TIPPING, "number");
    assert.ok(leaf.TIPPING > 0.4 && leaf.TIPPING < 0.5, `TIPPING is ${leaf.TIPPING}`);
  });
});
