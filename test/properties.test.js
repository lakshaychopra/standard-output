// Seeded property tests for the guards between feed content and the page.
// Replay a failure with SEED=<n> npm test.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { escapeHtml, externalUrl, html } from "../src/render/html.js";
import { excerpt } from "../src/text.js";

const SEED = Number(process.env.SEED ?? Date.now() % 1_000_000);
const RUNS = 2000;
const ALPHABET = [..."<>&\"'/=:; abcXYZ019é—\n\t", "javascript:", "data:", "http://", "https://", "<script>", "&amp;", "\u0000"];

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function strings(seed, count) {
  const next = rng(seed);
  return Array.from({ length: count }, () => Array.from({ length: Math.floor(next() * 24) }, () => ALPHABET[Math.floor(next() * ALPHABET.length)]).join(""));
}

describe(`guard properties (SEED=${SEED})`, () => {
  const inputs = strings(SEED, RUNS);

  it("escaped text never contains a character that opens a tag or leaves an attribute", () => {
    for (const input of inputs) assert.doesNotMatch(escapeHtml(input), /[<>"']/, `input: ${JSON.stringify(input)}`);
  });

  it("an interpolated value never adds a tag to a template", () => {
    for (const input of inputs) assert.equal(String(html`<p>${input}</p>`).split("<").length, 3, `input: ${JSON.stringify(input)}`);
  });

  it("an external link is either inert or http(s)", () => {
    for (const input of inputs) assert.match(externalUrl(input), /^(#|https?:\/\/)/, `input: ${JSON.stringify(input)}`);
  });

  it("an excerpt never exceeds its word limit", () => {
    for (const input of inputs) assert.ok(excerpt(input, 3).split(/\s+/).filter(Boolean).length <= 3, `input: ${JSON.stringify(input)}`);
  });
});
