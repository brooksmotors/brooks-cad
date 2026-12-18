// @ts-check
import { app, BrowserWindow, ipcMain, shell } from "electron";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { runTurn } from "./agent.mjs";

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

ipcMain.on("chat:send", async (_e, { prompt, sessionId }) => {
  current = new AbortController();
  const send = (/** @type {object} */ e) => win?.webContents.send("chat:event", e);
  try {
    await runTurn({
      prompt, sessionId, signal: current.signal, onEvent: send,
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
ipcMain.on("chat:stop", () => current?.abort());

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
