const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");

let mainWindow;
let projectRoot;
let pendingProjectRoot;

const starterFiles = {
  "src/main.js": `// Comrade Snowfall — творческая лаборатория
// Измени код и нажми «Запустить», чтобы увидеть вывод.

function createScene() {
  const shape = "snowflake";
  const axes = 6;
  console.log(\`Создана форма: \${shape}, осей: \${axes}\`);
}

function drawSnowflake() {
  return "✳";
}

createScene();
console.log("Добро пожаловать в Comrade Snowfall", drawSnowflake());`,
  "src/scene.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">
  <circle cx="160" cy="100" r="58" fill="none" stroke="#222" />
  <path d="M160 35v130M104 67l112 66M104 133l112-66" stroke="#222" />
</svg>`,
  "README.md": "# Comrade Snowfall\n\nТворческая среда для кода, геометрии, схем и расчётов.\n",
  "package.json": `{
  "name": "snowfall-studio",
  "version": "0.1.0",
  "private": true
}`
};

function resolveProjectPath(input, { allowRoot = false } = {}) {
  if (!projectRoot || typeof input !== "string" || input.includes("\0")) {
    throw new Error("Сначала откройте папку проекта.");
  }
  const resolved = path.resolve(projectRoot, input);
  const relative = path.relative(projectRoot, resolved);
  if ((!allowRoot && !relative) || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error("Путь находится за пределами проекта.");
  }
  return resolved;
}

async function assertInsideProject(target, { allowMissing = false } = {}) {
  let realPath;
  try {
    realPath = await fs.realpath(target);
  } catch (error) {
    if (!allowMissing || error.code !== "ENOENT") throw error;
    const parent = path.dirname(target);
    await assertInsideProject(parent);
    return target;
  }
  const relative = path.relative(projectRoot, realPath);
  if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error("Символическая ссылка ведёт за пределы проекта.");
  }
  return realPath;
}

async function ensureProjectDirectory(directory) {
  let ancestor = directory;
  while (true) {
    try {
      await assertInsideProject(ancestor);
      break;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      const parent = path.dirname(ancestor);
      if (parent === ancestor) throw error;
      ancestor = parent;
    }
  }
  await fs.mkdir(directory, { recursive: true });
  return assertInsideProject(directory);
}

async function listProjectEntries(directory = projectRoot, relativeDirectory = "") {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  const folders = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) continue;
    const relativePath = path.posix.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) {
      folders.push(relativePath);
      const childEntries = await listProjectEntries(fullPath, relativePath);
      files.push(...childEntries.files);
      folders.push(...childEntries.folders);
    }
    else if (entry.isFile()) files.push(relativePath);
  }
  return { files, folders };
}

async function projectSnapshot(root = projectRoot) {
  const entries = await listProjectEntries(root);
  return { name: path.basename(root), ...entries };
}

async function initializeProject() {
  const documents = app.getPath("documents");
  projectRoot = path.join(documents, "ComradeSnowfall");
  await fs.mkdir(projectRoot, { recursive: true });
  for (const [relativePath, contents] of Object.entries(starterFiles)) {
    const target = resolveProjectPath(relativePath);
    await fs.mkdir(path.dirname(target), { recursive: true });
    try {
      await fs.writeFile(target, contents, { flag: "wx" });
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
}

function registerIpcHandlers() {
  ipcMain.handle("project:get", async () => projectSnapshot());
  ipcMain.handle("project:open", async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: "Открыть папку проекта",
      properties: ["openDirectory"]
    });
    if (result.canceled || !result.filePaths[0]) return null;
    pendingProjectRoot = result.filePaths[0];
    return projectSnapshot(pendingProjectRoot);
  });
  ipcMain.handle("project:select", async () => {
    if (!pendingProjectRoot) throw new Error("Сначала выберите папку проекта.");
    projectRoot = pendingProjectRoot;
    pendingProjectRoot = undefined;
    return projectSnapshot();
  });
  ipcMain.handle("file:read", async (_event, filePath) => {
    const target = resolveProjectPath(filePath);
    await assertInsideProject(target);
    return fs.readFile(target, "utf8");
  });
  ipcMain.handle("file:save", async (_event, filePath, contents) => {
    if (typeof contents !== "string") throw new Error("Содержимое файла должно быть текстом.");
    const target = resolveProjectPath(filePath);
    await ensureProjectDirectory(path.dirname(target));
    await assertInsideProject(target, { allowMissing: true });
    await fs.writeFile(target, contents, "utf8");
    return true;
  });
  ipcMain.handle("file:create", async (_event, filePath) => {
    const target = resolveProjectPath(filePath);
    await ensureProjectDirectory(path.dirname(target));
    await assertInsideProject(target, { allowMissing: true });
    await fs.writeFile(target, "", { flag: "wx" });
    return true;
  });
  ipcMain.handle("folder:create", async (_event, folderPath) => {
    const target = resolveProjectPath(folderPath);
    await ensureProjectDirectory(path.dirname(target));
    await fs.mkdir(target);
    await assertInsideProject(target);
    return true;
  });
  ipcMain.handle("file:compile", async (_event, filePath) => {
    const target = resolveProjectPath(filePath);
    await assertInsideProject(target);
    const source = await fs.readFile(target, "utf8");
    const { validateSource } = await import("../validation.mjs");
    validateSource(target, source);
    return true;
  });
  ipcMain.handle("drawing:save", async (_event, name, contents) => {
    if (typeof name !== "string" || !/^[\p{L}\p{N}_-]{1,60}$/u.test(name) || typeof contents !== "string" || !contents.startsWith("<svg")) {
      throw new Error("Недопустимый формат рисунка.");
    }
    const directory = resolveProjectPath("drawings");
    await fs.mkdir(directory, { recursive: true });
    const target = resolveProjectPath(path.posix.join("drawings", `${name}.svg`));
    await assertInsideProject(target, { allowMissing: true });
    await fs.writeFile(target, contents, { flag: "wx" });
    return `drawings/${name}.svg`;
  });
  ipcMain.handle("model:save", async (_event, name, contents) => {
    if (typeof name !== "string" || !/^[\p{L}\p{N}_-]{1,60}$/u.test(name) || !(contents instanceof Uint8Array) || contents.byteLength < 20) {
      throw new Error("Недопустимый формат 3D-модели.");
    }
    const directory = resolveProjectPath("models");
    await fs.mkdir(directory, { recursive: true });
    const target = resolveProjectPath(path.posix.join("models", `${name}.glb`));
    await assertInsideProject(target, { allowMissing: true });
    await fs.writeFile(target, Buffer.from(contents), { flag: "wx" });
    return `models/${name}.glb`;
  });
  ipcMain.handle("model:read", async (_event, filePath) => {
    const target = resolveProjectPath(filePath);
    if (path.extname(target).toLowerCase() !== ".glb") throw new Error("Поддерживаются только модели GLB.");
    await assertInsideProject(target);
    return new Uint8Array(await fs.readFile(target));
  });
  ipcMain.handle("window:control", (_event, action) => {
    if (!mainWindow) return;
    if (action === "minimize") mainWindow.minimize();
    else if (action === "maximize") mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
    else if (action === "close") mainWindow.close();
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 850,
    minHeight: 600,
    frame: false,
    backgroundColor: "#111111",
    title: "Comrade Snowfall",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow.loadFile(path.join(__dirname, "..", "index.html"));
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, url) => {
    const requestedPath = new URL(url).pathname;
    if (requestedPath !== path.join(__dirname, "..", "index.html")) event.preventDefault();
  });
  mainWindow.on("closed", () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  await initializeProject();
  registerIpcHandlers();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error) => {
  dialog.showErrorBox("Comrade Snowfall", error.message);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
