const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { catalogSnapshot } = require("./catalog-db.cjs");

const root = path.dirname(__dirname);
const port = Number(process.env.PORT ?? 4175);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".mp4": "video/mp4", ".woff2": "font/woff2",
};

function handle(request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }
  if (pathname === "/api/catalog") {
    const body = JSON.stringify(catalogSnapshot());
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    response.end(request.method === "HEAD" ? undefined : body);
    return;
  }

  const filename = path.resolve(root, pathname === "/" ? "index.html" : pathname.slice(1));
  const relative = path.relative(root, filename).split(path.sep).join("/");
  const permitted = types[path.extname(filename).toLowerCase()];
  if (!filename.startsWith(root + path.sep) || !permitted
      || !/^(?:[^/\\]+\.(?:html|css|js)|assets\/[^\\]+)$/i.test(relative)
      || relative.toLowerCase() === "product-data.js") {
    response.writeHead(404).end();
    return;
  }
  fs.stat(filename, (error, file) => {
    if (error || !file.isFile()) {
      response.writeHead(404).end();
      return;
    }
    const headers = { "Content-Type": permitted, "Accept-Ranges": "bytes", "Content-Length": file.size };
    const range = request.headers.range;
    let start = 0;
    let end = file.size - 1;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (match) {
        start = match[1] ? Number(match[1]) : Math.max(0, file.size - Number(match[2]));
        end = match[1] && match[2] ? Math.min(end, Number(match[2])) : end;
      }
      if (!match || start > end) {
        response.writeHead(416, { "Content-Range": `bytes */${file.size}` }).end();
        return;
      }
      headers["Content-Length"] = end - start + 1;
      headers["Content-Range"] = `bytes ${start}-${end}/${file.size}`;
    }
    response.writeHead(range ? 206 : 200, headers);
    if (request.method === "HEAD" || file.size === 0) {
      response.end();
      return;
    }
    const stream = fs.createReadStream(filename, { start, end });
    stream.on("error", () => response.destroy());
    response.on("close", () => stream.destroy());
    stream.pipe(response);
  });
}

http.createServer((request, response) => {
  try {
    handle(request, response);
  } catch (error) {
    console.error(error.message);
    if (response.headersSent) response.destroy();
    else response.writeHead(503).end();
  }
}).listen(port, process.env.TRUVIE_HOST ?? "127.0.0.1", () => console.log(`Truvie listening on port ${port}`));
