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
  projects: () => ipcRenderer.invoke("projects:list"),
  answer: (id, ok) => ipcRenderer.send("chat:answer", { id, ok }),
  stop: () => ipcRenderer.send("chat:stop"),
  onEvent: (cb) => ipcRenderer.on("chat:event", (_e, ev) => cb(ev)),
});
