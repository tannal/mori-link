import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { database } from "./store.mjs";
import { handle } from "../lib/social.ts";

const root = resolve("dist");
const db = database(process.env.MORI_DB || "mori.sqlite");
const types = {
  ".json": "application/json; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};
export const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self' https://api.deepseek.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  );
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/social" && req.method === "POST") {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 40000) {
          res.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
      const request = new Request(url, {
        method: "POST",
        headers: { "x-mori-token": req.headers["x-mori-token"] || "" },
        body: Buffer.concat(chunks),
      });
      const result = await handle(request, db);
      res.writeHead(result.status, Object.fromEntries(result.headers));
      res.end(await result.text());
      return;
    }
    const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (
      !/^(index\.html|favicon\.svg|jobs\.json|assets\/[a-zA-Z0-9_.-]+)$/.test(
        name,
      ) ||
      req.method !== "GET"
    ) {
      res.writeHead(404).end();
      return;
    }
    const data = await readFile(resolve(root, name));
    res
      .writeHead(200, {
        "Content-Type": types[extname(name)] || "application/octet-stream",
      })
      .end(data);
  } catch (err) {
    if (err.code === "ENOENT") {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(500).end("Request failed");
  }
});
if (import.meta.main) {
  const port = Number(process.env.PORT || 3000),
    host = process.env.HOST || "127.0.0.1";
  server.listen(port, host, () =>
    console.log("Mori is listening at http://" + host + ":" + port),
  );
}
