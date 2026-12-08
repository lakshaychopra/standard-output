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

  // The bug: the curl carried the free edge ahead of the hand. A reader who took the left page at its edge saw it
  // swing over the right half while the hand was still on the left, so it looked as if the right page turned.
  // held: how far out from the spine the reader holds the page. reach: where the hand is, both as shares of the page width.
  it("keeps the point of the page that the reader holds under the hand", () => {
    for (const held of [0.4, 0.7, 1]) {
      for (let i = 0; i <= 20; i += 1) {
        const reach = held - (2 * held * i) / 20;
        const at = leaf.reachAt(leaf.progressFor(reach, held), held);
        assert.ok(Math.abs(at - reach) < 0.01, `held at ${held}, hand at ${reach.toFixed(2)}, page at ${at.toFixed(2)}`);
      }
    }
  });
});
