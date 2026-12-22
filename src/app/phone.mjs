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

// "Rol toevoegen": two photos, camera straight away (a web page may only open it after one tap).
const ROLL = (/** @type {string} */ token) => `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Nieuwe rol</title><style>body{font:17px/1.4 -apple-system,sans-serif;margin:0;padding:24px}h2{margin:0 0 4px} /* own-variant: the phone page stands outside the app, no kit there */
label{display:block;background:#0062c4;color:#fff;border-radius:999px;text-align:center;padding:16px;margin:16px 0;font-weight:600} /* own-variant: the phone page stands outside the app, no kit there */
input{display:none}button{display:block;width:100%;background:none;border:0;color:#0062c4;font:inherit;padding:12px} /* own-variant: the phone page stands outside the app, no kit there */
.ok{color:#166c2c;font-weight:600}[hidden]{display:none}@media (prefers-color-scheme:dark){body{background:#000;color:#fff}.ok{color:#30d158}button{color:#64b0ff}} /* own-variant: the phone page stands outside the app, no kit there */</style>
<h2>Nieuwe rol</h2><p id=w>Twee foto's, dan klaar.</p>
<div id=a><label>1. Foto van de barcode<input type=file accept="image/*" capture=environment data-k=barcode></label><button id=skip>Geen barcode</button></div>
<div id=b hidden><p class=ok id=bo></p><label>2. Foto van het label<input type=file accept="image/*" capture=environment data-k=label></label><p>Label helemaal in beeld, recht van voren.</p></div>
<p id=s></p>
<script>const $=(i)=>document.getElementById(i);const next=(t)=>{$("w").textContent="Nog één foto.";$("a").hidden=true;$("b").hidden=false;$("bo").textContent=t};
$("skip").onclick=()=>next("Zonder barcode.");
document.querySelectorAll("input").forEach((f)=>f.onchange=async()=>{const x=f.files[0];if(!x)return;$("s").textContent="Bezig…";
try{const r=await fetch("/roll/${token}/"+f.dataset.k+"?name="+encodeURIComponent(x.name),{method:"POST",body:x});if(!r.ok)throw r.status;
$("s").textContent="";if(f.dataset.k==="barcode")next("✓ 1. Barcode staat erop");else{$("b").hidden=true;$("w").textContent="Klaar. Kijk op je Mac."}}
catch(e){$("s").textContent="Mislukt. Kijk of je iPhone op dezelfde wifi zit en probeer opnieuw."}f.value=""})</script>`;

/** Local-network address of this Mac (first non-internal IPv4), or null. */
export function lanIp() {
  for (const list of Object.values(networkInterfaces()))
    for (const n of list ?? []) if (n.family === "IPv4" && !n.internal) return n.address;
  return null;
}

/**
 * Tiny upload server for photos from the phone on the same wifi. A random token is in the URL; only images up to 25 MB.
 * @param {(file: string, kind?: string) => void} onPhoto kind: "barcode" or "label" when the page is for a new roll
 * @param {{ roll?: boolean }} [o]
 */
export function startPhoneServer(onPhoto, o = {}) {
  const token = randomBytes(16).toString("hex");
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (req.method === "GET" && url.pathname === `/${token}`) {
      res.setHeader("content-type", "text/html; charset=utf-8");
      return res.end((o.roll ? ROLL : PAGE)(token));
    }
    const kind = o.roll ? url.pathname.match(new RegExp(`^/roll/${token}/(barcode|label)$`))?.[1] : undefined;
    if (req.method === "POST" && (kind || (!o.roll && url.pathname === `/up/${token}`))) {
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
      onPhoto(file, kind);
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
