// @ts-check
import { app, BrowserWindow, ipcMain, shell } from "electron";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { runTurn } from "./agent.mjs";
import { compactLog } from "./compact.mjs";

const ROOT = join(homedir(), "projecten");

const here = dirname(fileURLToPath(import.meta.url));
/** @type {BrowserWindow | null} */
let win = null;
/** @type {Map<number, (ok: boolean) => void>} */
const pending = new Map();
let nextId = 1;
/** @type {AbortController | null} */
let current = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 720, minHeight: 520,
    titleBarStyle: "hiddenInset",
    backgroundColor: "#1c1c1e",
    webPreferences: { preload: join(here, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: "deny" }; });
  win.loadFile(join(here, "renderer", "index.html"));
}

// Saved chats: one file per chat (general + one per project folder) in the app's own data folder.
const chatFile = (/** @type {string} */ key) =>
  join(app.getPath("userData"), "chats", Buffer.from(key).toString("base64url") + ".json");
ipcMain.handle("chat:load", async (_e, key) => {
  try { return JSON.parse(await readFile(chatFile(String(key)), "utf8")); } catch { return { sessionId: null, log: [] }; }
});
ipcMain.handle("chat:save", async (_e, key, data) => {
  await mkdir(join(app.getPath("userData"), "chats"), { recursive: true });
  await writeFile(chatFile(String(key)), JSON.stringify({ sessionId: data.sessionId ?? null, log: compactLog(data.log ?? []) }));
});

// Sidebar: every folder in ~/projecten (projects, print builds in bambu-tests/ready).
ipcMain.handle("projects:list", async () => {
  const dirs = async (/** @type {string} */ d) =>
    (await readdir(d, { withFileTypes: true }).catch(() => [])).filter((e) => e.isDirectory() && !e.name.startsWith("."));
  const projects = (await dirs(ROOT)).map((e) => ({ name: e.name, path: join(ROOT, e.name) }));
  const ready = join(ROOT, "bambu-tests", "ready");
  const files = (await readdir(ready, { withFileTypes: true }).catch(() => []))
    .filter((e) => !e.name.startsWith(".")).map((e) => ({ name: e.name, path: join(ready, e.name) }));
  return { root: ROOT, projects, builds: files };
});

ipcMain.on("chat:send", async (_e, { prompt, sessionId, cwd }) => {
  current = new AbortController();
  const send = (/** @type {object} */ e) => win?.webContents.send("chat:event", e);
  try {
    await runTurn({
      prompt, sessionId, cwd: cwd && cwd.startsWith(ROOT) ? cwd : ROOT, signal: current.signal, onEvent: send,
      ask: (tool, input) => new Promise((resolve) => {
        const id = nextId++;
        pending.set(id, resolve);
        send({ type: "ask", id, tool, input });
      }),
    });
  } catch (err) {
    send({ type: "error", message: String(/** @type {Error} */ (err).message ?? err) });
  } finally {
    current = null;
  }
});
ipcMain.on("chat:answer", (_e, { id, ok }) => { pending.get(id)?.(ok); pending.delete(id); });
ipcMain.on("chat:stop", () => {
  for (const r of pending.values()) r(false);
  pending.clear();
  current?.abort();
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
