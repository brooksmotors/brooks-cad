// @ts-check
import { readFile, writeFile, mkdir, copyFile, stat, rename, readdir } from "node:fs/promises";
import { join, basename, extname } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const META = ".brooks-cad";
/** What a version keeps: source + exact print + photos. STL is never stored (exported from the .f3d on request). */
const KINDS = { f3d: [".f3d", ".f3z"], threemf: [".3mf"], photo: [".jpg", ".jpeg", ".png", ".heic", ".webp"], drawing: [".pdf", ".dxf", ".svg", ".dwg"] };

/** @typedef {{ n: number, label: string, status: string, notes: string, feedback: string, files: { f3d: string[], threemf: string[], photo: string[], drawing?: string[], settings?: string[] } }} Version */
/** @typedef {{ name: string, versions: Version[], designUrl?: string }} Project */

/** One write at a time per project: two quick edits (notes then feedback) each read-modify-write the same file. */
/** @type {Map<string, Promise<unknown>>} */
const queues = new Map();
/** @template T @param {string} path @param {() => Promise<T>} fn @returns {Promise<T>} */
function locked(path, fn) {
  const run = (queues.get(path) ?? Promise.resolve()).then(fn, fn);
  queues.set(path, run.catch(() => {}));
  return run;
}

const metaDir = (/** @type {string} */ p) => join(p, META);
const vDir = (/** @type {string} */ p, /** @type {number} */ n) => join(metaDir(p), `v${n}`);

/** @param {string} path @returns {Promise<Project>} */
export async function loadProject(path) {
  try {
    const o = JSON.parse(await readFile(join(metaDir(path), "project.json"), "utf8"));
    return { name: String(o.name ?? basename(path)), versions: Array.isArray(o.versions) ? o.versions : [], ...(typeof o.designUrl === "string" && o.designUrl ? { designUrl: o.designUrl } : {}) };
  } catch { return { name: basename(path), versions: [] }; }
}

/** @param {string} path @param {Project} p */
async function save(path, p) {
  await mkdir(metaDir(path), { recursive: true });
  const f = join(metaDir(path), "project.json");
  await writeFile(f + ".tmp", JSON.stringify(p, null, 1));
  await rename(f + ".tmp", f); // atomic: a crash or a second write never leaves half a file
  return p;
}

/** Display name only: the folder is never renamed. */
async function _renameProject(/** @type {string} */ path, /** @type {string} */ name) {
  const p = await loadProject(path);
  p.name = name.trim().slice(0, 80) || p.name;
  return save(path, p);
}

/** The 3D Builds link of the design (checked by the caller with cleanDesignUrl). */
async function _setDesignUrl(/** @type {string} */ path, /** @type {string} */ url) {
  const p = await loadProject(path);
  if (url) p.designUrl = url; else delete p.designUrl;
  return save(path, p);
}

async function _addVersion(/** @type {string} */ path, label = "") {
  const p = await loadProject(path);
  const n = Math.max(0, ...p.versions.map((v) => v.n)) + 1;
  p.versions.push({ n, label: label.trim().slice(0, 80) || `v${n}`, status: "nieuw", notes: "", feedback: "", files: { f3d: [], threemf: [], photo: [] } });
  await mkdir(vDir(path, n), { recursive: true });
  return save(path, p);
}

/** @param {string} path @param {number} n @param {Partial<Pick<Version, "label"|"status"|"notes"|"feedback">>} patch */
async function _updateVersion(path, n, patch) {
  const p = await loadProject(path);
  const v = p.versions.find((x) => x.n === n);
  if (!v) return p;
  for (const k of /** @type {const} */ (["label", "status", "notes", "feedback"]))
    if (typeof patch[k] === "string") v[k] = patch[k].slice(0, 4000);
  return save(path, p);
}

/** A new version keeps the print requirements files (slice-eisen.json) of the newest earlier version that had them. */
async function _carrySettings(/** @type {string} */ path, /** @type {number} */ n) {
  const p = await loadProject(path);
  const v = p.versions.find((x) => x.n === n);
  const from = p.versions.filter((x) => x.n < n && /** @type {any} */ (x.files).settings?.length).at(-1);
  if (!v || !from) return p;
  await mkdir(vDir(path, n), { recursive: true });
  const names = /** @type {string[]} */ (/** @type {any} */ (from.files).settings);
  const kept = [];
  for (const name of names) {
    try { await copyFile(join(vDir(path, from.n), basename(name)), join(vDir(path, n), basename(name))); kept.push(basename(name)); } catch { /* gone on disk: nothing to carry */ }
  }
  if (kept.length) /** @type {any} */ (v.files).settings = kept;
  return save(path, p);
}

/** Copies a file into the version folder (the original is never touched). Returns null when the type does not fit. */
async function _addFile(/** @type {string} */ path, /** @type {number} */ n, /** @type {string} */ src) {
  const ext = extname(src).toLowerCase();
  const kind = /** @type {keyof Version["files"] | undefined} */ (
    /** @type {(keyof typeof KINDS)[]} */ (Object.keys(KINDS)).find((k) => KINDS[k].includes(ext)));
  if (!kind) return null;
  const p = await loadProject(path);
  const v = p.versions.find((x) => x.n === n);
  if (!v) return null;
  await mkdir(vDir(path, n), { recursive: true });
  const name = basename(src);
  await copyFile(src, join(vDir(path, n), name));
  const list = (v.files[kind] ??= []);
  if (!list.includes(name)) list.push(name);
  return save(path, p);
}

/** Register files that appeared in a version folder since last time (for example a .3mf Fusion exported there). Nothing is copied or removed. */
async function _rescanVersion(/** @type {string} */ path, /** @type {number} */ n) {
  const p = await loadProject(path);
  const v = p.versions.find((x) => x.n === n);
  if (!v) return p;
  let changed = false;
  for (const f of await readdir(vDir(path, n)).catch(() => /** @type {string[]} */ ([]))) {
    const ext = extname(f).toLowerCase();
    const kind = /** @type {keyof Version["files"] | undefined} */ (/** @type {(keyof typeof KINDS)[]} */ (Object.keys(KINDS)).find((k) => KINDS[k].includes(ext)));
    const list = kind ? (v.files[kind] ??= []) : [];
    if (kind && !list.includes(f)) { list.push(f); changed = true; }
  }
  return changed ? save(path, p) : p;
}

/** Zip a version (macOS ditto) and hand the folder to the Trash through `trash`. Returns the zip path. */
async function _packVersion(/** @type {string} */ path, /** @type {number} */ n, /** @type {(p: string) => Promise<void>} */ trash) {
  const dir = vDir(path, n);
  const zip = join(metaDir(path), `v${n}.zip`);
  await run("ditto", ["-c", "-k", "--keepParent", dir, zip]);
  await stat(zip);
  await trash(dir);
  const p = await loadProject(path);
  const v = p.versions.find((x) => x.n === n);
  if (v) v.status = "ingepakt";
  await save(path, p);
  return zip;
}

/** Remove a version: its folder goes to the Trash (never a hard delete), the entry leaves the list. */
async function _trashVersion(/** @type {string} */ path, /** @type {number} */ n, /** @type {(p: string) => Promise<void>} */ trash) {
  await trash(vDir(path, n)).catch(() => {});
  const p = await loadProject(path);
  p.versions = p.versions.filter((v) => v.n !== n);
  return save(path, p);
}

/** The prompt that makes the next version from the last one's notes, feedback and photos. */
export function nextVersionPrompt(/** @type {string} */ path, /** @type {Version} */ v) {
  const photos = v.files.photo.map((f) => join(vDir(path, v.n), f));
  return `Maak versie ${v.n + 1} van dit project. Basis: v${v.n} (${join(vDir(path, v.n), v.files.f3d[0] ?? "")}).\n` +
    `Notities: ${v.notes || "geen"}\nReactie van Brooks op de print: ${v.feedback || "geen"}\n` +
    (photos.length ? `Foto's: ${photos.join(", ")}\n` : "") +
    `Pas het ontwerp aan op de reactie (op een kopie), maak eerst de maattekening, en wacht op mijn "klopt" voor je slicet. Verzin geen maten.`;
}


// Public mutators: serialized per project folder.
/** @type {typeof _renameProject} */
export const renameProject = (path, ...a) => locked(path, () => _renameProject(path, ...a));
/** @type {typeof _addVersion} */
export const addVersion = (path, ...a) => locked(path, () => _addVersion(path, ...a));
/** @type {typeof _updateVersion} */
export const updateVersion = (path, ...a) => locked(path, () => _updateVersion(path, ...a));
/** @type {typeof _addFile} */
export const addFile = (path, ...a) => locked(path, () => _addFile(path, ...a));
/** @type {typeof _setDesignUrl} */
export const setDesignUrl = (path, ...a) => locked(path, () => _setDesignUrl(path, ...a));
/** @type {typeof _carrySettings} */
export const carrySettings = (path, ...a) => locked(path, () => _carrySettings(path, ...a));
/** @type {typeof _rescanVersion} */
export const rescanVersion = (path, ...a) => locked(path, () => _rescanVersion(path, ...a));
/** @type {typeof _packVersion} */
export const packVersion = (path, ...a) => locked(path, () => _packVersion(path, ...a));
/** @type {typeof _trashVersion} */
export const trashVersion = (path, ...a) => locked(path, () => _trashVersion(path, ...a));
