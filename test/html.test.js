import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { escapeHtml, externalUrl, html, raw } from "../src/render/html.js";

describe("escapeHtml", () => {
  it("escapes the five HTML special characters", () => {
    assert.equal(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;");
  });
});

describe("html", () => {
  it("escapes interpolated values", () => {
    const title = "<script>alert(1)</script>";
    assert.equal(String(html`<h1>${title}</h1>`), "<h1>&lt;script&gt;alert(1)&lt;/script&gt;</h1>");
  });

  it("escapes a value that tries to leave an attribute", () => {
    const value = `x" onmouseover="alert(1)`;
    assert.equal(String(html`<a title="${value}">`), '<a title="x&quot; onmouseover=&quot;alert(1)">');
  });

  it("does not escape raw values or nested templates", () => {
    const inner = html`<em>${"a & b"}</em>`;
    assert.equal(String(html`<p>${inner}${raw("<br>")}</p>`), "<p><em>a &amp; b</em><br></p>");
  });

  it("joins arrays and drops null, undefined and false", () => {
    assert.equal(String(html`<ul>${["<a>", "b"].map((x) => html`<li>${x}</li>`)}${null}${undefined}${false}</ul>`), "<ul><li>&lt;a&gt;</li><li>b</li></ul>");
  });

  it("keeps zero", () => {
    assert.equal(String(html`${0}`), "0");
  });
});

describe("externalUrl", () => {
  it("passes http and https links", () => {
    assert.equal(externalUrl("https://example.com/a"), "https://example.com/a");
  });

  it("makes every other scheme inert", () => {
    assert.equal(externalUrl("javascript:alert(1)"), "#");
    assert.equal(externalUrl("data:text/html;base64,PHNjcmlwdD4="), "#");
    assert.equal(externalUrl(" JaVaScRiPt:alert(1)"), "#");
  });
});
