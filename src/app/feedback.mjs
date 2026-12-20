// @ts-check
// The feedback tab (Brooks 2026-12-20, twin of the Brooks app's tab): a screenshot with a circle, one line, and it becomes a
// GitHub issue labelled "feedback" in this repo, which the daily feedback round picks up. No token is stored here: the issue
// is made with the `gh` login already on this Mac. A failure never loses the feedback: it is saved on disk first.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

// The PRIVATE app repo: brooks-cad is public, and a screenshot of projects and chats must not be (RC found this 20 Dec).
export const REPO = "brooksmotors/brooks-motors-app";
const SHOT_BRANCH = "feedback-shots";
const MAX_SHOT_BYTES = 1_500_000;

/** The screenshot from a data URL: only a JPEG or PNG whose bytes say so, at most MAX_SHOT_BYTES. @param {unknown} v */
export function shotFrom(v) {
  if (typeof v !== "string" || !v) return null;
  const m = v.match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error("Screenshot in een onbekend formaat.");
  const buf = Buffer.from(m[2], "base64");
  if (buf.length > MAX_SHOT_BYTES) throw new Error("Screenshot is te groot.");
  if (buf[0] === 0xff && buf[1] === 0xd8) return { buf, ext: "jpg" };
  if (buf[0] === 0x89 && buf[1] === 0x50) return { buf, ext: "png" };
  throw new Error("Screenshot in een onbekend formaat.");
}

/** The line itself: trimmed, at most 4000 characters; with only a circle drawn it says so. @param {unknown} v @param {boolean} hasShot */
export function bodyFrom(v, hasShot) {
  const body = String(v ?? "").trim().slice(0, 4000);
  if (body) return body;
  if (hasShot) return "Alleen omcirkeld";
  throw new Error("Omcirkel het op het scherm, of schrijf één regel.");
}

/** No @-mentions or #-links that would notify or link someone: a feedback line is plain text. @param {string} s */
export const ghSafe = (s) => s.replace(/@/g, "@\u200b").replace(/#(\d)/g, "#\u200b$1");

/** @param {{ id: string, body: string, view: string, shot: string | null }} f */
export function issueText(f) {
  const first = f.body.split("\n")[0].trim();
  const title = `[CAD] Feedback: ${ghSafe(first).slice(0, 70)}${first.length > 70 ? "…" : ""}`;
  const lines = [ghSafe(f.body), "", `Scherm: ${ghSafe(f.view)}`, `Feedback-id: ${f.id}`];
  if (f.shot) lines.push("", `![screenshot](${f.shot})`);
  return { title, body: lines.join("\n") };
}

/**
 * Save it on disk, then try GitHub. `run(args, stdin?)` runs `gh` (injected so a test needs no network).
 * @param {{ body: unknown, shot: unknown, view: string }} input
 * @param {{ dir: string, run: (args: string[], stdin?: string) => Promise<string> }} env
 * @returns {Promise<{ ok: boolean, issue: string | null, saved: string }>}
 */
export async function sendFeedback(input, env) {
  const shot = shotFrom(input.shot);
  const body = bodyFrom(input.body, !!shot);
  const id = new Date().toISOString().replace(/\D/g, "").slice(0, 14) + "-" + Math.random().toString(36).slice(2, 6);
  const view = String(input.view || "").slice(0, 80);
  await mkdir(env.dir, { recursive: true });
  if (shot) await writeFile(join(env.dir, `${id}.${shot.ext}`), shot.buf);
  await writeFile(join(env.dir, `${id}.json`), JSON.stringify({ id, body, view, at: Date.now() }, null, 1));
  const saved = join(env.dir, id);
  try {
    let link = null;
    if (shot) link = await uploadShot(id, shot, env.run).catch(() => null);
    const t = issueText({ id, body, view, shot: link });
    await env.run(["label", "create", "cad", "-R", REPO, "--color", "5319E7", "--force"]).catch(() => "");
    const out = await env.run(["issue", "create", "-R", REPO, "-t", t.title, "-b", t.body, "-l", "feedback", "-l", "cad"]);
    const url = out.trim().split("\n").pop() ?? "";
    return { ok: /^https:\/\/github\.com\//.test(url), issue: url || null, saved };
  } catch {
    return { ok: false, issue: null, saved };
  }
}

/** The screenshot on its own branch so main stays clean; its link, or null. @param {string} id @param {{ buf: Buffer, ext: string }} shot @param {(a: string[], s?: string) => Promise<string>} run */
async function uploadShot(id, shot, run) {
  const have = await run(["api", `repos/${REPO}/git/ref/heads/${SHOT_BRANCH}`]).then(() => true, () => false);
  if (!have) {
    const def = await run(["api", `repos/${REPO}`, "--jq", ".default_branch"]);
    const sha = await run(["api", `repos/${REPO}/git/ref/heads/${def.trim()}`, "--jq", ".object.sha"]);
    await run(["api", "-X", "POST", `repos/${REPO}/git/refs`, "-f", `ref=refs/heads/${SHOT_BRANCH}`, "-f", `sha=${sha.trim()}`]);
  }
  const file = `feedback-shots/${id}.${shot.ext}`;
  await run(["api", "-X", "PUT", `repos/${REPO}/contents/${file}`, "--input", "-"],
    JSON.stringify({ message: `Screenshot feedback ${id}`, content: shot.buf.toString("base64"), branch: SHOT_BRANCH }));
  return `https://github.com/${REPO}/blob/${SHOT_BRANCH}/${file}?raw=true`;
}
