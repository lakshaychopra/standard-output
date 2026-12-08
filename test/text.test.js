import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canonicalUrl, cleanTitle, decodeEntities, excerpt, isHttpUrl, stripHtml, titleKey } from "../src/text.js";

describe("decodeEntities", () => {
  it("decodes named, decimal and hex entities", () => {
    assert.equal(decodeEntities("Tom &amp; Jerry &#8217;s &#x2014; &hellip;"), "Tom & Jerry ’s — …");
  });

  it("leaves unknown and out-of-range entities alone", () => {
    assert.equal(decodeEntities("&bogus; &#0; &#x110000;"), "&bogus; &#0; &#x110000;");
  });
});

describe("stripHtml", () => {
  it("removes tags, scripts and figure captions", () => {
    assert.equal(stripHtml("<p>One</p><script>alert(1)</script><figure><figcaption>Cap</figcaption></figure><p>Two</p>"), "One Two");
  });

  it("removes WordPress and read-more boilerplate", () => {
    assert.equal(stripHtml("<p>Body text.</p><p>The post Body appeared first on Site.</p>"), "Body text.");
    assert.equal(stripHtml("Body text. Continue reading on Medium"), "Body text.");
  });

  it("decodes double-escaped entities", () => {
    assert.equal(stripHtml("A &amp;amp; B"), "A & B");
  });
});

describe("cleanTitle", () => {
  it("strips leading feed tags and emoji", () => {
    assert.equal(cleanTitle("[$] A native API"), "A native API");
    assert.equal(cleanTitle("[AINews] [Repost] Top papers"), "Top papers");
    assert.equal(cleanTitle("🔬 Robotics"), "Robotics");
    assert.equal(cleanTitle("❤️ Love letter"), "Love letter");
  });

  it("keeps brackets inside a title and closes space before punctuation", () => {
    assert.equal(cleanTitle("Plain [title] stays"), "Plain [title] stays");
    assert.equal(cleanTitle("Wait , what ?"), "Wait, what?");
  });
});

describe("excerpt", () => {
  it("returns short text unchanged", () => {
    assert.equal(excerpt("one two three", 5), "one two three");
  });

  it("cuts at a word boundary and drops trailing punctuation", () => {
    assert.equal(excerpt("one two three, four five", 3), "one two three…");
  });

  it("handles empty input", () => {
    assert.equal(excerpt(undefined, 3), "");
  });
});

describe("canonicalUrl", () => {
  it("removes www, the fragment, a trailing slash and tracking parameters", () => {
    assert.equal(canonicalUrl("http://WWW.Example.com/a/b/?utm_source=x&id=7#top"), "example.com/a/b?id=7");
  });

  it("treats http and https as the same story", () => {
    assert.equal(canonicalUrl("http://example.com/x"), canonicalUrl("https://example.com/x/"));
  });

  it("falls back to a lowercase string for an invalid URL", () => {
    assert.equal(canonicalUrl(" Not A URL "), "not a url");
  });
});

describe("titleKey", () => {
  it("ignores case, punctuation and short words", () => {
    assert.equal(titleKey("The A.I. Is Here: Now!"), titleKey("the ai is here now"));
  });
});

describe("isHttpUrl", () => {
  it("accepts http and https only", () => {
    assert.equal(isHttpUrl("https://example.com"), true);
    assert.equal(isHttpUrl("http://example.com"), true);
    assert.equal(isHttpUrl("javascript:alert(1)"), false);
    assert.equal(isHttpUrl("data:text/html,x"), false);
    assert.equal(isHttpUrl("/relative"), false);
    assert.equal(isHttpUrl(undefined), false);
  });
});

describe("text regressions", () => {
  // Bug: a numeric entity such as &#8; became a control character, which is invalid in feed.xml.
  it("removes control characters, raw or encoded, and keeps tabs and newlines as spaces", () => {
    assert.equal(stripHtml("A&#8;B\u0001C\tD"), "ABC D");
    assert.equal(cleanTitle("Title&#x1F;s"), "Titles");
  });

  // Bug: ?s= and ?r= were treated as tracking, so two different pages deduped to one.
  it("keeps the s and r query parameters", () => {
    assert.notEqual(canonicalUrl("https://example.com/search?s=rust"), canonicalUrl("https://example.com/search?s=go"));
  });
});
