const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("snowfall", {
  getProject: () => ipcRenderer.invoke("project:get"),
  openProject: () => ipcRenderer.invoke("project:open"),
  selectProject: () => ipcRenderer.invoke("project:select"),
  readFile: (filePath) => ipcRenderer.invoke("file:read", filePath),
  saveFile: (filePath, contents) => ipcRenderer.invoke("file:save", filePath, contents),
  createFile: (filePath) => ipcRenderer.invoke("file:create", filePath),
  createFolder: (folderPath) => ipcRenderer.invoke("folder:create", folderPath),
  renameEntry: (fromPath, toPath) => ipcRenderer.invoke("file:rename", fromPath, toPath),
  deleteEntry: (filePath) => ipcRenderer.invoke("file:delete", filePath),
  revealPath: (filePath) => ipcRenderer.invoke("path:reveal", filePath),
  openExternal: (url) => ipcRenderer.invoke("url:open", url),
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
  selectAiModel: () => ipcRenderer.invoke("ai:select-model"),
  promptAi: (message, workspace) => ipcRenderer.invoke("ai:prompt", message, workspace),
  stopAi: () => ipcRenderer.invoke("ai:stop"),
  applyAiChange: (proposalId) => ipcRenderer.invoke("ai:apply-change", proposalId),
  resolveAiWorkspaceChange: (proposalId) => ipcRenderer.invoke("ai:resolve-workspace-change", proposalId),
  rejectAiChange: (proposalId) => ipcRenderer.invoke("ai:reject-change", proposalId),
  onAiEvent: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("ai:event", listener);
    return () => ipcRenderer.removeListener("ai:event", listener);
  },
  controlWindow: (action) => ipcRenderer.invoke("window:control", action)
});
