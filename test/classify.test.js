import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classify, isPromotional } from "../src/classify.js";

const topical = Object.freeze({ section: "industry", topical: true });
const fixed = Object.freeze({ section: "engineering", topical: false });
const item = (title, categories = []) => ({ title, categories });

describe("classify", () => {
  it("keeps the source section for a source that is not topical", () => {
    assert.equal(classify(item("Ransomware gang hits hospital"), fixed), "engineering");
  });

  it("moves a general news story to the section its headline names", () => {
    assert.equal(classify(item("Ransomware gang hits hospital network"), topical), "security");
    assert.equal(classify(item("OpenAI ships a new language model"), topical), "ai");
    assert.equal(classify(item("Nvidia unveils a new GPU"), topical), "systems");
    assert.equal(classify(item("Firefox adds a CSS feature"), topical), "web");
  });

  it("uses feed categories as well as the title", () => {
    assert.equal(classify(item("A quiet announcement", ["Machine learning"]), topical), "ai");
  });

  it("falls back to the source section when nothing matches", () => {
    assert.equal(classify(item("The company reports quarterly earnings"), topical), "industry");
  });

  it("does not count the word ai inside other words", () => {
    assert.equal(classify(item("Fair trade said the chair"), topical), "industry");
  });
});

describe("isPromotional", () => {
  it("drops shopping posts", () => {
    assert.equal(isPromotional(item("The best laptops to buy right now")), true);
    assert.equal(isPromotional(item("Save 40% off this SSD in a Black Friday deal")), true);
  });

  it("drops routine notices", () => {
    assert.equal(isPromotional(item("Security updates for Monday")), true);
    assert.equal(isPromotional(item("Five more stable kernel updates")), true);
    assert.equal(isPromotional(item("Kernel prepatch 6.19-rc3")), true);
    assert.equal(isPromotional(item("Desktop Wallpapers Edition")), true);
  });

  it("keeps ordinary stories", () => {
    assert.equal(isPromotional(item("How we cut our build times in half")), false);
    assert.equal(isPromotional(item("A security update to the kernel scheduler")), false);
  });
});

describe("isPromotional regressions", () => {
  // Bug: a bare "deal" dropped every M&A and licensing headline.
  it("keeps business deal stories", () => {
    assert.equal(isPromotional(item("Nvidia strikes $20B deal to buy Groq")), false);
    assert.equal(isPromotional(item("Microsoft and OpenAI sign new licensing deals")), false);
  });

  it("still drops shopping deal posts", () => {
    assert.equal(isPromotional(item("The best Black Friday laptop deals")), true);
    assert.equal(isPromotional(item("Today's best deals on SSDs")), true);
    assert.equal(isPromotional(item("Deal of the day: a cheap keyboard")), true);
  });
});
