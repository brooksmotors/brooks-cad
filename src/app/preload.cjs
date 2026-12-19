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
    rescan: (p) => ipcRenderer.invoke("proj:rescan", p),
    addFile: (p, n, file) => ipcRenderer.invoke("proj:addfile", p, n, file),
  },
  drawing: {
    load: (p) => ipcRenderer.invoke("drawing:load", p),
    save: (p, d) => ipcRenderer.invoke("drawing:save", p, d),
    image: (p, file) => ipcRenderer.invoke("drawing:image", p, file),
    prompt: (p, n) => ipcRenderer.invoke("drawing:prompt", p, n),
    fromModel: (p) => ipcRenderer.invoke("drawing:model", p),
  },
  mesh: { load: (p) => ipcRenderer.invoke("mesh:load", p) },
  flow: {
    load: (p) => ipcRenderer.invoke("flow:load", p),
    save: (p, steps) => ipcRenderer.invoke("flow:save", p, steps),
    template: () => ipcRenderer.invoke("flow:template"),
  },
  prompt: {
    print: (p, mode, material, pick) => ipcRenderer.invoke("prompt:print", p, mode, material, pick),
    finish: (p, kind, photo, material) => ipcRenderer.invoke("prompt:finish", p, kind, photo, material),
    improve: (p) => ipcRenderer.invoke("prompt:improve", p),
    export: (p) => ipcRenderer.invoke("prompt:export", p),
  },
  fusionOpen: (p) => ipcRenderer.invoke("fusion:open", p),
  openApp: () => ipcRenderer.invoke("link:open-app"),
  reveal: (file) => ipcRenderer.invoke("link:reveal", file),
  projects: () => ipcRenderer.invoke("projects:list"),
  answer: (id, ok) => ipcRenderer.send("chat:answer", { id, ok }),
  stop: () => ipcRenderer.send("chat:stop"),
  onEvent: (cb) => ipcRenderer.on("chat:event", (_e, ev) => cb(ev)),
});
