// @ts-nocheck (browser/preload code, not Node: checked by running the app)
// Bridge: the page may only send a prompt, answer a question and stop. No Node in the page.
const { contextBridge, ipcRenderer, webUtils } = require("electron");
contextBridge.exposeInMainWorld("cad", {
  send: (prompt, sessionId, cwd) => ipcRenderer.send("chat:send", { prompt, sessionId, cwd }),
  loadChat: (key) => ipcRenderer.invoke("chat:load", key),
  saveChat: (key, data) => ipcRenderer.invoke("chat:save", key, data),
  printerStatus: () => ipcRenderer.invoke("printer:status"),
  filament: () => ipcRenderer.invoke("filament:list"),
  phoneStart: () => ipcRenderer.invoke("phone:start"),
  pathOf: (file) => webUtils.getPathForFile(file),
  proj: {
    load: (p) => ipcRenderer.invoke("proj:load", p),
    rename: (p, name) => ipcRenderer.invoke("proj:rename", p, name),
    add: (p, label) => ipcRenderer.invoke("proj:add", p, label),
    update: (p, n, patch) => ipcRenderer.invoke("proj:update", p, n, patch),
    trash: (p, n) => ipcRenderer.invoke("proj:trash", p, n),
    pack: (p, n) => ipcRenderer.invoke("proj:pack", p, n),
    prompt: (p, n) => ipcRenderer.invoke("proj:prompt", p, n),
    addFile: (p, n, file) => ipcRenderer.invoke("proj:addfile", p, n, file),
  },
  openApp: () => ipcRenderer.invoke("link:open-app"),
  reveal: (file) => ipcRenderer.invoke("link:reveal", file),
  projects: () => ipcRenderer.invoke("projects:list"),
  answer: (id, ok) => ipcRenderer.send("chat:answer", { id, ok }),
  stop: () => ipcRenderer.send("chat:stop"),
  onEvent: (cb) => ipcRenderer.on("chat:event", (_e, ev) => cb(ev)),
});
