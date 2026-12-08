// Serves dist/ on http://localhost:4321 for previewing a build. Development only.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "dist");
const PORT = Number(process.env.PORT ?? 4321);
const TYPES = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".xml": "application/atom+xml; charset=utf-8",
  ".json": "application/json",
});

// Resolves a request path to a file inside dist/, or null. Paths that escape dist/ are refused.
async function resolve(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const target = path.resolve(ROOT, `.${decoded}`);
  if (target !== ROOT && !target.startsWith(`${ROOT}${path.sep}`)) return null;
  const info = await stat(target).catch(() => null);
  if (info?.isDirectory()) return resolve(path.posix.join(decoded, "index.html"));
  return info?.isFile() ? target : null;
}

createServer(async (request, response) => {
  const file = (await resolve(request.url ?? "/")) ?? path.join(ROOT, "404.html");
  const status = file.endsWith("404.html") ? 404 : 200;
  response.writeHead(status, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
}).listen(PORT, () => console.info(`serving ${ROOT} on http://localhost:${PORT}`));
