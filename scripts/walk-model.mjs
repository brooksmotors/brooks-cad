// A small .3mf (an L-shaped bracket, stored zip) for the walk: a made-up test shape, not a real part.
import { crc32 } from "node:zlib";
/** @param {number} [h] height in mm, so two models differ */
export function boxMf(h = 12, extra = /** @type {string[][]} */ ([])) {
  const pts = [[0, 0], [120, 0], [120, 14], [14, 14], [14, 70], [0, 70]], n = pts.length;
  const vs = [0, h].flatMap((z) => pts.map(([x, y]) => `<vertex x="${x}" y="${y}" z="${z}"/>`)).join("");
  const flat = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]];
  const tri = [...flat.map(([a, b, c]) => [a, c, b]), ...flat.map((t) => t.map((i) => i + n)), ...pts.flatMap((_, i) => { const j = (i + 1) % n; return [[i, j, j + n], [i, j + n, i + n]]; })];
  const model = `<?xml version="1.0"?><model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><object id="1" type="model"><mesh><vertices>${vs}</vertices><triangles>${tri.map((t) => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join("")}</triangles></mesh></object></resources><build><item objectid="1"/></build></model>`;
  const files = [["3D/3dmodel.model", model], ["[Content_Types].xml", `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>`], ...extra];
  const local = [], central = []; let at = 0;
  for (const [name, text] of files) {
    const nb = Buffer.from(name), d = Buffer.from(text), head = Buffer.alloc(30), dir = Buffer.alloc(46), crc = crc32(d);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt32LE(crc, 14); head.writeUInt32LE(d.length, 18); head.writeUInt32LE(d.length, 22); head.writeUInt16LE(nb.length, 26);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(20, 4); dir.writeUInt16LE(20, 6); dir.writeUInt32LE(crc, 16); dir.writeUInt32LE(d.length, 20); dir.writeUInt32LE(d.length, 24); dir.writeUInt16LE(nb.length, 28); dir.writeUInt32LE(at, 42);
    local.push(head, nb, d); central.push(dir, nb); at += 30 + nb.length + d.length;
  }
  const c = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(c.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...local, c, end]);
}
