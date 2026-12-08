import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, describe, it } from "node:test";
import { fetchText } from "../src/net.js";

const ROUTES = {
  "/big": (res) => {
    res.writeHead(200, { "content-type": "application/rss+xml" });
    const chunk = "x".repeat(64 * 1024);
    const write = () => (res.write(chunk) ? setImmediate(write) : res.once("drain", write));
    write();
  },
  "/full": (res) => {
    res.writeHead(200, { "content-type": "application/atom+xml" });
    res.end(Buffer.alloc(8 * 1024 * 1024, 0x61));
  },
  "/latin1": (res) => {
    res.writeHead(200, { "content-type": "application/rss+xml; charset=ISO-8859-1" });
    res.end(Buffer.from([0x43, 0x61, 0x66, 0xe9])); // "Café" in Latin-1
  },
  "/prolog": (res) => {
    res.writeHead(200, { "content-type": "application/xml" });
    res.end(Buffer.concat([Buffer.from('<?xml version="1.0" encoding="windows-1252"?><t>'), Buffer.from([0x93, 0x68, 0x69, 0x94]), Buffer.from("</t>")]));
  },
  "/utf8": (res) => {
    res.writeHead(200, { "content-type": "application/rss+xml" });
    res.end("Café — ok");
  },
};

describe("fetchText", () => {
  let server;
  let base;

  before(async () => {
    server = createServer((req, res) => (ROUTES[req.url] ?? ((r) => r.writeHead(404).end()))(res));
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => {
    server.closeAllConnections();
    server.close();
  });

  // Bug: a host that streams without end filled memory until the runner died.
  it("rejects a response larger than the byte cap", async () => {
    await assert.rejects(fetchText(`${base}/big`, { maxBytes: 256 * 1024, retries: 0 }), /larger than/);
  });

  // Bug: a 3 MB cap rejected Dan Luu (6.7 MB) and Phil Eaton (7.9 MB), whose feeds carry full articles.
  it("accepts a full-content feed of 8 MB with the default cap", async () => {
    assert.equal((await fetchText(`${base}/full`, { retries: 0 })).length, 8 * 1024 * 1024);
  });

  // Bug: every feed was decoded as UTF-8, so Latin-1 feeds printed replacement characters.
  it("decodes with the charset from the Content-Type header", async () => {
    assert.equal(await fetchText(`${base}/latin1`), "Café");
  });

  it("decodes with the encoding from the XML declaration", async () => {
    assert.match(await fetchText(`${base}/prolog`), /<t>“hi”<\/t>/);
  });

  it("decodes UTF-8 by default", async () => {
    assert.equal(await fetchText(`${base}/utf8`), "Café — ok");
  });
});
