const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("snowfall", {
  getProject: () => ipcRenderer.invoke("project:get"),
  openProject: () => ipcRenderer.invoke("project:open"),
  selectProject: () => ipcRenderer.invoke("project:select"),
  readFile: (filePath) => ipcRenderer.invoke("file:read", filePath),
  saveFile: (filePath, contents) => ipcRenderer.invoke("file:save", filePath, contents),
  createFile: (filePath) => ipcRenderer.invoke("file:create", filePath),
  createFolder: (folderPath) => ipcRenderer.invoke("folder:create", folderPath),
  compileFile: (filePath) => ipcRenderer.invoke("file:compile", filePath),
  runFile: (filePath) => ipcRenderer.invoke("file:run", filePath),
  startDebugger: (filePath, breakpoints) => ipcRenderer.invoke("debug:start", filePath, breakpoints),
  debugCommand: (action) => ipcRenderer.invoke("debug:command", action),
  toggleBreakpoint: (lineNumber) => ipcRenderer.invoke("debug:toggle-breakpoint", lineNumber),
  runTerminal: (command) => ipcRenderer.invoke("terminal:run", command),
  stopProcess: (id) => ipcRenderer.invoke("process:stop", id),
  onProcessEvent: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("process:event", listener);
    return () => ipcRenderer.removeListener("process:event", listener);
  },
  onDebugEvent: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("debug:event", listener);
    return () => ipcRenderer.removeListener("debug:event", listener);
  },
  saveDrawing: (name, contents) => ipcRenderer.invoke("drawing:save", name, contents),
  saveModel: (name, contents) => ipcRenderer.invoke("model:save", name, contents),
  readModel: (filePath) => ipcRenderer.invoke("model:read", filePath),
  controlWindow: (action) => ipcRenderer.invoke("window:control", action)
});
