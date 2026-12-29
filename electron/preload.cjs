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
  saveDrawing: (name, contents) => ipcRenderer.invoke("drawing:save", name, contents),
  saveModel: (name, contents) => ipcRenderer.invoke("model:save", name, contents),
  readModel: (filePath) => ipcRenderer.invoke("model:read", filePath),
  controlWindow: (action) => ipcRenderer.invoke("window:control", action)
});
