// @ts-check
// Read the shape of a part: STL (binary or ascii) and 3MF (a zip of XML). Pure and tested.
// Used for the measures taken straight from the model and for the 3D preview.
import { inflateRawSync } from "node:zlib";

/** @typedef {{ id: string, positions: Float32Array }} MeshObject */

/** STL to a flat list of triangle corners (x,y,z per corner, 3 corners per triangle). */
export function parseStl(/** @type {Uint8Array} */ buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.byteLength >= 84) {
    const n = dv.getUint32(80, true);
    if (84 + n * 50 === buf.byteLength) {
      const out = new Float32Array(n * 9);
      for (let t = 0; t < n; t++) {
        const o = 84 + t * 50 + 12; // skip the normal
        for (let k = 0; k < 9; k++) out[t * 9 + k] = dv.getFloat32(o + k * 4, true);
      }
      return out;
    }
  }
  const text = new TextDecoder().decode(buf);
  /** @type {number[]} */
  const v = [];
  for (const m of text.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) v.push(Number(m[1]), Number(m[2]), Number(m[3]));
  if (!v.length || v.length % 9 || v.some((x) => !Number.isFinite(x))) throw new Error("Geen geldige STL.");
  return Float32Array.from(v);
}

/** The files in a zip: name -> bytes (stored or deflated; zip64 sizes and offsets are read). */
export function unzip(/** @type {Uint8Array} */ buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const u64 = (/** @type {number} */ o) => Number(dv.getBigUint64(o, true));
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("Geen zip.");
  let count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  if ((count === 0xffff || p === 0xffffffff) && eocd >= 20 && dv.getUint32(eocd - 20, true) === 0x07064b50) {
    const e64 = u64(eocd - 20 + 8);
    if (dv.getUint32(e64, true) !== 0x06064b50) throw new Error("Zip beschadigd.");
    count = u64(e64 + 32); p = u64(e64 + 48);
  }
  /** @type {Map<string, Uint8Array>} */
  const files = new Map();
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("Zip beschadigd.");
    const method = dv.getUint16(p + 10, true);
    let csize = dv.getUint32(p + 20, true);
    const usize = dv.getUint32(p + 24, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    let local = dv.getUint32(p + 42, true);
    // zip64: the real values sit in the extra field 0x0001, in the order uncompressed, compressed, offset (only those that are 0xFFFFFFFF)
    for (let x = p + 46 + nlen, end = x + xlen; x + 4 <= end;) {
      const id = dv.getUint16(x, true), len = dv.getUint16(x + 2, true);
      if (id === 0x0001) {
        let o = x + 4;
        if (usize === 0xffffffff) o += 8;
        if (csize === 0xffffffff) { csize = u64(o); o += 8; }
        if (local === 0xffffffff) local = u64(o);
      }
      x += 4 + len;
    }
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nlen));
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const raw = buf.subarray(start, start + csize);
    if (method === 0) files.set(name, raw);
    else if (method === 8) files.set(name, inflateRawSync(raw));
    else throw new Error("Zip-methode niet ondersteund.");
    p += 46 + nlen + xlen + clen;
  }
  return files;
}

/** 3MF: every mesh object in every .model file under 3D/, as stored (no transforms). For measuring use placed3mf. */
export function parse3mf(/** @type {Uint8Array} */ buf) {
  /** @type {MeshObject[]} */
  const objects = [];
  for (const [name, bytes] of unzip(buf)) {
    if (!/^3D\/.*\.model$/i.test(name)) continue;
    const xml = new TextDecoder().decode(bytes);
    for (const om of xml.matchAll(/<object\b([^>]*)>([\s\S]*?)<\/object>/g)) {
      const mesh = om[2].match(/<mesh>([\s\S]*?)<\/mesh>/);
      if (!mesh) continue;
      const verts = [...mesh[1].matchAll(/<vertex\b[^>]*?\bx="([^"]+)"[^>]*?\by="([^"]+)"[^>]*?\bz="([^"]+)"/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
      const tris = [...mesh[1].matchAll(/<triangle\b[^>]*?\bv1="(\d+)"[^>]*?\bv2="(\d+)"[^>]*?\bv3="(\d+)"/g)];
      if (!verts.length || !tris.length) continue;
      const out = new Float32Array(tris.length * 9);
      tris.forEach((t, i) => { [1, 2, 3].forEach((c, k) => { const v = verts[Number(t[c])]; if (!v) throw new Error("3MF verwijst naar een punt dat niet bestaat."); out.set(v, i * 9 + k * 3); }); });
      objects.push({ id: `${name}#${om[1].match(/\bid="([^"]+)"/)?.[1] ?? objects.length}`, positions: out });
    }
  }
  return objects;
}

/**
 * How many separate parts a 3MF holds: the build items of the main model (an assembly of several meshes is ONE part),
 * else the number of mesh objects.
 */
export function partCount(/** @type {Uint8Array} */ buf) {
  let items = 0;
  for (const [name, bytes] of unzip(buf)) {
    if (!/^3D\/[^/]*\.model$/i.test(name)) continue;
    items += (new TextDecoder().decode(bytes).match(/<item\b/g) ?? []).length;
  }
  return items || parse3mf(buf).length;
}


const attr = (/** @type {string} */ tag, /** @type {string} */ name) => tag.match(new RegExp(`(?:^|[\\s:])${name}="([^"]*)"`))?.[1];
/** 3MF transform: 12 numbers (row-vector, 3x4). Missing = identity. */
const readTransform = (/** @type {string} */ tag) => {
  const t = attr(tag, "transform");
  if (t == null) return null;
  const m = t.trim().split(/\s+/).map(Number);
  if (m.length !== 12 || m.some((v) => !Number.isFinite(v))) throw new Error("3MF heeft een transformatie die ik niet kan lezen.");
  return m;
};
const applyT = (/** @type {Float32Array} */ p, /** @type {number[]|null} */ m) => {
  if (!m) return p;
  const o = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    o[i] = x * m[0] + y * m[3] + z * m[6] + m[9];
    o[i + 1] = x * m[1] + y * m[4] + z * m[7] + m[10];
    o[i + 2] = x * m[2] + y * m[5] + z * m[8] + m[11];
  }
  return o;
};

/**
 * The parts as they are placed in the file: every build item of the main model with its transform and the transforms of
 * its components applied (scale, move, rotate). A file without build items falls back to the raw mesh objects.
 * @returns {MeshObject[]} one entry per build item (components merged into it)
 */
export function placed3mf(/** @type {Uint8Array} */ buf) {
  const files = unzip(buf);
  /** @type {Map<string, {mesh: Float32Array|null, comps: {id: string, path: string, t: number[]|null}[]}>} */
  const objs = new Map();
  /** @type {Map<string, string>} */ const anyFile = new Map();
  /** @type {{id: string, t: number[]|null, file: string}[]} */ const items = [];
  const parsed = new Map(parse3mf(buf).map((o) => [o.id, o.positions]));
  for (const [name, bytes] of files) {
    if (!/^3D\/.*\.model$/i.test(name)) continue;
    const xml = new TextDecoder().decode(bytes);
    for (const om of xml.matchAll(/<object\b([^>]*)>([\s\S]*?)<\/object>/g)) {
      const id = attr(om[1], "id"); if (id == null) continue;
      const comps = [...om[2].matchAll(/<component\b([^>]*?)\/?>/g)].map((c) => ({ id: attr(c[1], "objectid") ?? "", path: (attr(c[1], "path") ?? "").replace(/^\//, ""), t: readTransform(c[1]) }));
      objs.set(`${name}|${id}`, { mesh: parsed.get(`${name}#${id}`) ?? null, comps });
      if (!anyFile.has(id)) anyFile.set(id, name);
    }
    if (/^3D\/[^/]*\.model$/i.test(name)) for (const it of xml.matchAll(/<item\b([^>]*?)\/?>/g)) items.push({ id: attr(it[1], "objectid") ?? "", t: readTransform(it[1]), file: name });
  }
  if (!items.length) return parse3mf(buf);
  const walk = (/** @type {string} */ file, /** @type {string} */ id, /** @type {number} */ depth) => {
    if (depth > 16) throw new Error("3MF is te diep geneste.");
    const o = objs.get(`${file}|${id}`) ?? (anyFile.has(id) ? objs.get(`${anyFile.get(id)}|${id}`) : undefined);
    if (!o) throw new Error("3MF verwijst naar een onderdeel dat niet bestaat.");
    const here = objs.has(`${file}|${id}`) ? file : /** @type {string} */ (anyFile.get(id));
    /** @type {Float32Array[]} */ const out = o.mesh ? [o.mesh] : [];
    for (const c of o.comps) for (const m of walk(c.path || here, c.id, depth + 1)) out.push(applyT(m, c.t));
    return out;
  };
  return items.map((it, i) => {
    const parts = walk(it.file, it.id, 0).map((m) => applyT(m, it.t));
    return { id: `item#${i}`, positions: joinMeshes(parts.map((positions) => ({ id: "", positions }))) };
  });
}

/** All meshes of a list as one run of corners (the parts of one object measured together). */
export const joinMeshes = (/** @type {MeshObject[]} */ objs) => {
  const out = new Float32Array(objs.reduce((n, o) => n + o.positions.length, 0));
  let at = 0; for (const o of objs) { out.set(o.positions, at); at += o.positions.length; }
  return out;
};

/** Smallest box around the corners: min, max and size (x,y,z), exact to the file's numbers. */
export function bounds(/** @type {Float32Array} */ p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { if (p[i + k] < min[k]) min[k] = p[i + k]; if (p[i + k] > max[k]) max[k] = p[i + k]; }
  return { min, max, size: [0, 1, 2].map((k) => max[k] - min[k]) };
}

/** The three outer measures of a part, longest first: only what the model itself says. */
export function outerMeasures(/** @type {Float32Array} */ positions) {
  const sorted = bounds(positions).size.map((v) => Math.round(v * 100) / 100).sort((a, b) => b - a);
  return [
    { label: "Lengte (uit model)", value: sorted[0] },
    { label: "Breedte (uit model)", value: sorted[1] },
    { label: "Dikte (uit model)", value: sorted[2] },
  ];
}
