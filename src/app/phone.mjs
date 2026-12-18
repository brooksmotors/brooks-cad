// @ts-check
import http from "node:http";
import { randomBytes } from "node:crypto";
import { networkInterfaces, homedir } from "node:os";
import { join, extname } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

export const UPLOAD_DIR = join(homedir(), "projecten", "telefoon-fotos");
const MAX = 25 * 1024 * 1024;
const EXT = new Set([".jpg", ".jpeg", ".png", ".heic", ".webp"]);

const PAGE = (/** @type {string} */ token) => `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Brooks CAD foto</title><body style="font:17px -apple-system,sans-serif;padding:24px;text-align:center">
<h2>Foto naar Brooks CAD</h2>
<input id=f type=file accept="image/*" style="font-size:17px">
<p id=s></p>
<script>f.onchange=async()=>{const x=f.files[0];if(!x)return;s.textContent="Bezig…";
const r=await fetch("/up/${token}?name="+encodeURIComponent(x.name),{method:"POST",body:x});
s.textContent=r.ok?"Gelukt, kijk op je Mac":"Mislukt ("+r.status+")"}</script>`;

/** Local-network address of this Mac (first non-internal IPv4), or null. */
export function lanIp() {
  for (const list of Object.values(networkInterfaces()))
    for (const n of list ?? []) if (n.family === "IPv4" && !n.internal) return n.address;
  return null;
}

/**
 * Tiny upload server for photos from the phone on the same wifi. A random token is in the URL; only images up to 25 MB.
 * @param {(file: string) => void} onPhoto
 */
export function startPhoneServer(onPhoto) {
  const token = randomBytes(16).toString("hex");
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (req.method === "GET" && url.pathname === `/${token}`) {
      res.setHeader("content-type", "text/html; charset=utf-8");
      return res.end(PAGE(token));
    }
    if (req.method === "POST" && url.pathname === `/up/${token}`) {
      const ext = extname(url.searchParams.get("name") ?? "").toLowerCase();
      if (!EXT.has(ext)) { res.statusCode = 415; return res.end("alleen foto's"); }
      /** @type {Buffer[]} */ const parts = [];
      let size = 0;
      for await (const c of req) {
        size += c.length;
        if (size > MAX) { res.statusCode = 413; return res.end("te groot"); }
        parts.push(c);
      }
      await mkdir(UPLOAD_DIR, { recursive: true });
      const file = join(UPLOAD_DIR, `foto-${Date.now()}${ext}`);
      await writeFile(file, Buffer.concat(parts));
      onPhoto(file);
      return res.end("ok");
    }
    res.statusCode = 404; res.end();
  });
  return new Promise((resolve) => {
    server.listen(0, "0.0.0.0", () => {
      const addr = /** @type {import("node:net").AddressInfo} */ (server.address());
      const ip = lanIp();
      resolve({ url: ip ? `http://${ip}:${addr.port}/${token}` : null, close: () => server.close() });
    });
  });
}
