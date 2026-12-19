// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync, crc32 } from "node:zlib";
import { parseStl, parse3mf, bounds, outerMeasures, unzip } from "./mesh.mjs";

/** A box with its corner at the origin as triangles (12) */
function boxTriangles(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const c = [[0,0,0],[x,0,0],[x,y,0],[0,y,0],[0,0,z],[x,0,z],[x,y,z],[0,y,z]];
  const f = [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
  return { c, f };
}
const binaryStl = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
  const { c, f } = boxTriangles(x, y, z);
  const b = new ArrayBuffer(84 + 50 * f.length); const dv = new DataView(b);
  dv.setUint32(80, f.length, true);
  f.forEach((t, i) => t.forEach((vi, k) => c[vi].forEach((n, a) => dv.setFloat32(84 + i * 50 + 12 + (k * 3 + a) * 4, n, true))));
  return new Uint8Array(b);
};
/** Build a tiny zip (deflated) */
function zip(/** @type {Record<string, string>} */ files) {
  /** @type {Buffer[]} */ const parts = []; /** @type {Buffer[]} */ const central = []; let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = Buffer.from(text), comp = deflateRawSync(data), nm = Buffer.from(name);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc32(data), 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc32(data), 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(offset, 42);
    parts.push(lh, nm, comp); central.push(ch, nm); offset += 30 + nm.length + comp.length;
  }
  const cd = Buffer.concat(central); const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...parts, cd, end]));
}
const model = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, id = 1) => {
  const { c, f } = boxTriangles(x, y, z);
  return `<?xml version="1.0"?><model unit="millimeter"><resources><object id="${id}" type="model"><mesh><vertices>${c.map(([a, b, d]) => `<vertex x="${a}" y="${b}" z="${d}"/>`).join("")}</vertices><triangles>${f.map(([a, b, d]) => `<triangle v1="${a}" v2="${b}" v3="${d}"/>`).join("")}</triangles></mesh></object></resources><build/></model>`;
};

test("binary STL: the box is read back with its exact size", () => {
  const p = parseStl(binaryStl(146, 193, 6));
  assert.equal(p.length, 12 * 9);
  assert.deepEqual(bounds(p).size, [146, 193, 6]);
});
test("ascii STL works too, and junk is refused", () => {
  const txt = "solid x\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 10 0 0\nvertex 0 5 2\nendloop\nendfacet\nendsolid";
  assert.deepEqual(bounds(parseStl(new TextEncoder().encode(txt))).size, [10, 5, 2]);
  assert.throws(() => parseStl(new TextEncoder().encode("hallo")));
});
test("3MF: one object gives its size; outer measures come longest first, from the model only", () => {
  const objs = parse3mf(zip({ "3D/3dmodel.model": model(6, 146, 193) }));
  assert.equal(objs.length, 1);
  assert.deepEqual(outerMeasures(objs[0].positions).map((m) => m.value), [193, 146, 6]);
  assert.match(outerMeasures(objs[0].positions)[0].label, /uit model/);
});
test("3MF with parts in other model files counts every part", () => {
  const objs = parse3mf(zip({ "3D/3dmodel.model": "<model><resources><object id=\"9\"><components/></object></resources></model>", "3D/Objects/a.model": model(1, 2, 3, 1), "3D/Objects/b.model": model(1, 2, 3, 2), "Metadata/x.xml": "<a/>" }));
  assert.equal(objs.length, 2);
});
test("a file that is not a zip is refused", () => {
  assert.throws(() => unzip(new Uint8Array(40)));
});
