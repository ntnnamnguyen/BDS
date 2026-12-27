#!/usr/bin/env node
/**
 * Local static server + Save API for inspector.html
 * Run: node web/scripts/poi-pipeline/serve-inspector.mjs
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { OUTPUT_DIR, PIPELINE_DIR } from "./lib/shared.mjs";

const PORT = Number(process.env.POI_INSPECTOR_PORT || 4177);
const HOST = "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (req.method === "POST" && pathname === "/api/save-master") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 20 * 1024 * 1024) req.destroy();
    });
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body);
        if (!Array.isArray(parsed.pois) || parsed.pois.length !== 177) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: `Expected 177 POIs, got ${parsed.pois?.length}` }));
          return;
        }
        const outFile = path.join(OUTPUT_DIR, "hanoi-pois.master.json");
        fs.writeFileSync(outFile, JSON.stringify(parsed, null, 2), "utf8");
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, path: outFile }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: String(err.message || err) }));
      }
    });
    return;
  }

  let relPath = pathname === "/" ? "inspector.html" : pathname.replace(/^\/+/, "");
  const fullPath = path.resolve(PIPELINE_DIR, relPath);
  if (!fullPath.startsWith(PIPELINE_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`\n[POI Inspector] Đang chạy tại: http://${HOST}:${PORT}/inspector.html`);
  console.log(`[POI Inspector] Lưu master trực tiếp vào: ${path.join(OUTPUT_DIR, "hanoi-pois.master.json")}`);
  console.log(`[POI Inspector] Nhấn Ctrl+C để dừng.\n`);
});
