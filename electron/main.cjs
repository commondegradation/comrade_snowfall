const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const WebSocket = require("ws");
const { pathToFileURL } = require("node:url");
const { LocalAiAgent } = require("./local-agent.cjs");

let mainWindow;
let projectRoot;
let pendingProjectRoot;
let terminalCwd;
let nextProcessId = 1;
const processes = new Map();
let debugSession;
let localAiAgent;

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

async function renameProjectEntry(fromPath, toPath) {
  const source = resolveProjectPath(fromPath);
  const target = resolveProjectPath(toPath);
  await assertInsideProject(source);
  const relativeTarget = path.relative(source, target);
  if (relativeTarget && !relativeTarget.startsWith(`..${path.sep}`) && !path.isAbsolute(relativeTarget)) {
    throw new Error("A folder cannot be moved inside itself.");
  }
  if (source === target) return toPath;
  await ensureProjectDirectory(path.dirname(target));
  await assertInsideProject(target, { allowMissing: true });
  try {
    await fs.access(target);
    throw new Error("An item with that name already exists.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  await fs.rename(source, target);
  return toPath;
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
  terminalCwd = projectRoot;
}

function startTrackedProcess(command, args, { cwd, label, shell = false, env = process.env } = {}) {
  const id = nextProcessId++;
  const child = spawn(command, args, {
    cwd,
    env,
    shell,
    detached: process.platform !== "win32",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"]
  });
  processes.set(id, child);
  const send = (stream, data) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send("process:event", { id, stream, data: data.toString(), label });
  };
  child.stdout.on("data", (data) => send("stdout", data));
  child.stderr.on("data", (data) => send("stderr", data));
  child.once("error", (error) => send("error", `${error.message}\n`));
  child.once("close", (code, signal) => {
    processes.delete(id);
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send("process:event", { id, stream: "exit", code, signal, label });
  });
  return id;
}

function stopTrackedProcess(child) {
  if (child.exitCode !== null || child.signalCode !== null) return false;
  if (process.platform === "win32") {
    const killer = spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
      windowsHide: true,
      stdio: "ignore"
    });
    killer.once("error", () => child.kill());
    return true;
  }
  try {
    process.kill(-child.pid, "SIGTERM");
    return true;
  } catch (error) {
    if (error.code === "ESRCH") return false;
    throw error;
  }
}

function runCommand(command, args, { cwd = projectRoot, timeout = 30000, env = process.env } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stdout = "";
    let stderr = "";
    let settled = false;
    let timer;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const append = (current, chunk) => `${current}${chunk.toString()}`.slice(-256 * 1024);
    child.stdout.on("data", (data) => { stdout = append(stdout, data); });
    child.stderr.on("data", (data) => { stderr = append(stderr, data); });
    child.once("error", (error) => finish({ code: -1, stdout, stderr: `${stderr}${error.message}\n` }));
    timer = setTimeout(() => {
      child.kill();
      finish({ code: -1, stdout, stderr: `${stderr}Process timed out after ${timeout} ms.\n` });
    }, timeout);
    child.once("close", (code, signal) => {
      clearTimeout(timer);
      finish({ code: code ?? -1, signal, stdout, stderr });
    });
  });
}

function nodeRuntime() {
  const command = availableTool(["node"]);
  return command
    ? { command, env: process.env }
    : { command: process.execPath, env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" } };
}

function availableTool(commands) {
  for (const command of commands) {
    const result = spawnSync(command, ["--version"], { windowsHide: true, timeout: 2500, stdio: "ignore" });
    if (!result.error && result.status === 0) return command;
  }
  return undefined;
}

function compilerMissing(name) {
  throw new Error(`${name} is not installed or is not available on PATH.`);
}

async function checkProjectFile(filePath) {
  const target = resolveProjectPath(filePath);
  await assertInsideProject(target);
  const extension = path.extname(target).toLowerCase();
  const source = await fs.readFile(target, "utf8");
  if (extension === ".js" || extension === ".mjs" || extension === ".json") {
    const { validateSource } = await import("../validation.mjs");
    validateSource(target, source);
    return { output: "Syntax check passed.", language: extension.slice(1) };
  }
  if (extension === ".ts" || extension === ".tsx") {
    const node = nodeRuntime();
    const compilerPath = path.join(__dirname, "..", "node_modules", "typescript", "bin", "tsc");
    const result = await runCommand(node.command, [
      compilerPath,
      "--noEmit",
      "--pretty", "false",
      "--target", "ES2022",
      "--module", "NodeNext",
      "--moduleResolution", "NodeNext",
      ...(extension === ".tsx" ? ["--jsx", "react-jsx"] : []),
      target
    ], { env: node.env });
    if (result.code !== 0) throw new Error((result.stdout + result.stderr).trim() || "TypeScript check failed.");
    return { output: "TypeScript type check passed.", language: "typescript" };
  }
  if (extension === ".py") {
    const python = availableTool(process.platform === "win32" ? ["python", "py"] : ["python3", "python"]);
    if (!python) compilerMissing("Python");
    const result = await runCommand(python, ["-c", "import ast,sys; ast.parse(open(sys.argv[1], encoding='utf-8').read(), filename=sys.argv[1])", target]);
    if (result.code !== 0) throw new Error((result.stdout + result.stderr).trim() || "Python syntax check failed.");
    return { output: "Python syntax check passed.", language: "python" };
  }
  if (extension === ".c" || extension === ".h") {
    const compiler = availableTool(["gcc", "clang"]);
    if (!compiler) compilerMissing("A C compiler (gcc or clang)");
    const result = await runCommand(compiler, ["-fsyntax-only", target]);
    if (result.code !== 0) throw new Error((result.stdout + result.stderr).trim() || "C compilation failed.");
    return { output: "C syntax check passed.", language: "c" };
  }
  if ([".cc", ".cpp", ".cxx", ".hpp"].includes(extension)) {
    const compiler = availableTool(["g++", "clang++"]);
    if (!compiler) compilerMissing("A C++ compiler (g++ or clang++)");
    const result = await runCommand(compiler, ["-fsyntax-only", target]);
    if (result.code !== 0) throw new Error((result.stdout + result.stderr).trim() || "C++ compilation failed.");
    return { output: "C++ syntax check passed.", language: "cpp" };
  }
  throw new Error("Syntax checking supports JavaScript, TypeScript, JSON, Python, C, and C++ files.");
}

async function runProjectFile(filePath) {
  const target = resolveProjectPath(filePath);
  await assertInsideProject(target);
  const extension = path.extname(target).toLowerCase();
  await checkProjectFile(filePath);
  const node = nodeRuntime();
  if (extension === ".js" || extension === ".mjs") {
    return { id: startTrackedProcess(node.command, [target], { cwd: projectRoot, label: filePath, env: node.env }) };
  }
  if (extension === ".ts" || extension === ".tsx") {
    const tsxLoader = path.join(__dirname, "..", "node_modules", "tsx", "dist", "loader.mjs");
    return { id: startTrackedProcess(node.command, ["--import", tsxLoader, target], { cwd: projectRoot, label: filePath, env: node.env }) };
  }
  if (extension === ".py") {
    const python = availableTool(process.platform === "win32" ? ["python", "py"] : ["python3", "python"]);
    if (!python) compilerMissing("Python");
    return { id: startTrackedProcess(python, [target], { cwd: projectRoot, label: filePath }) };
  }
  if ([".c", ".cc", ".cpp", ".cxx"].includes(extension)) {
    const isCpp = [".cc", ".cpp", ".cxx", ".hpp"].includes(extension);
    const compiler = availableTool(isCpp ? ["g++", "clang++"] : ["gcc", "clang"]);
    if (!compiler) compilerMissing(isCpp ? "A C++ compiler (g++ or clang++)" : "A C compiler (gcc or clang)");
    const outputDirectory = resolveProjectPath(".snowfall-build");
    await ensureProjectDirectory(outputDirectory);
    const output = path.join(outputDirectory, `${path.basename(target, path.extname(target))}${process.platform === "win32" ? ".exe" : ""}`);
    const result = await runCommand(compiler, [target, "-o", output]);
    if (result.code !== 0) throw new Error((result.stdout + result.stderr).trim() || `${isCpp ? "C++" : "C"} compilation failed.`);
    return {
      id: startTrackedProcess(output, [], { cwd: projectRoot, label: filePath }),
      output: (result.stdout + result.stderr).trim()
    };
  }
  throw new Error("Run is available for JavaScript, TypeScript, Python, C, and C++ files.");
}

function sendDebuggerEvent(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("debug:event", payload);
}

function debuggerCommand(method, params = {}, session = debugSession) {
  if (!session?.socket || session.socket.readyState !== WebSocket.OPEN) {
    return Promise.reject(new Error("The JavaScript debugger is not connected."));
  }
  const id = session.nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      session.pending.delete(id);
      reject(new Error(`Debugger command timed out: ${method}`));
    }, 5000);
    session.pending.set(id, { resolve, reject, timer });
    try {
      session.socket.send(JSON.stringify({ id, method, params }));
    } catch (error) {
      clearTimeout(timer);
      session.pending.delete(id);
      reject(error);
    }
  });
}

async function setDebuggerBreakpoint(lineNumber) {
  const session = debugSession;
  if (!session) throw new Error("Start the debugger before changing breakpoints.");
  if (session.breakpoints.has(lineNumber)) {
    const breakpointId = session.breakpoints.get(lineNumber);
    await debuggerCommand("Debugger.removeBreakpoint", { breakpointId }, session);
    session.breakpoints.delete(lineNumber);
    return { enabled: false, lineNumber };
  }
  const result = await debuggerCommand("Debugger.setBreakpointByUrl", {
    lineNumber: lineNumber - 1,
    url: session.targetUrl
  }, session);
  session.breakpoints.set(lineNumber, result.breakpointId);
  return { enabled: true, lineNumber };
}

async function reportDebuggerPause(session, params) {
  const frame = params.callFrames?.[0];
  const localScope = frame?.scopeChain?.find((scope) => scope.type === "local");
  let variables = [];
  if (localScope?.object?.objectId) {
    try {
      const { result } = await debuggerCommand("Runtime.getProperties", {
        objectId: localScope.object.objectId,
        ownProperties: true
      }, session);
      variables = result
        .filter((property) => property.enumerable && property.value)
        .slice(0, 60)
        .map((property) => ({
          name: property.name,
          value: property.value.description || String(property.value.value ?? property.value.type)
        }));
    } catch (error) {
      variables = [{ name: "debugger", value: error.message }];
    }
  }
  sendDebuggerEvent({
    type: "paused",
    reason: params.reason,
    file: session.filePath,
    line: (frame?.location?.lineNumber ?? 0) + 1,
    functionName: frame?.functionName || "(anonymous)",
    variables
  });
}

function onDebuggerMessage(session, data) {
  const message = JSON.parse(data.toString());
  if (message.id) {
    const pending = session.pending.get(message.id);
    if (!pending) return;
    clearTimeout(pending.timer);
    session.pending.delete(message.id);
    if (message.error) pending.reject(new Error(message.error.message));
    else pending.resolve(message.result || {});
    return;
  }
  if (message.method === "Debugger.paused") reportDebuggerPause(session, message.params).catch((error) => {
    sendDebuggerEvent({ type: "error", message: error.message });
  });
  else if (message.method === "Debugger.resumed") sendDebuggerEvent({ type: "resumed" });
  else if (message.method === "Runtime.executionContextCreated" && !session.mainExecutionContextId && message.params.context.auxData?.isDefault) {
    session.mainExecutionContextId = message.params.context.id;
  } else if (message.method === "Runtime.executionContextDestroyed" && message.params.executionContextId === session.mainExecutionContextId) {
    session.socket.close();
  }
}

async function attachDebugger(url, session, breakpoints) {
  session.socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Timed out connecting to the Node.js debugger.")), 5000);
    session.socket.once("open", () => { clearTimeout(timeout); resolve(); });
    session.socket.once("error", (error) => { clearTimeout(timeout); reject(error); });
  });
  session.socket.on("message", (data) => onDebuggerMessage(session, data));
  session.socket.on("close", () => sendDebuggerEvent({ type: "disconnected" }));
  session.socket.on("error", (error) => sendDebuggerEvent({ type: "error", message: error.message }));
  await debuggerCommand("Runtime.enable");
  await debuggerCommand("Debugger.enable");
  for (const lineNumber of breakpoints) await setDebuggerBreakpoint(lineNumber);
  await debuggerCommand("Runtime.runIfWaitingForDebugger");
  sendDebuggerEvent({ type: "started", file: session.filePath });
}

async function startDebugger(filePath, breakpointLines) {
  if (debugSession) throw new Error("Stop the current debug session before starting another.");
  const target = resolveProjectPath(filePath);
  await assertInsideProject(target);
  if (![".js", ".mjs"].includes(path.extname(target).toLowerCase())) {
    throw new Error("The Node.js debugger currently supports .js and .mjs files.");
  }
  await checkProjectFile(filePath);
  const id = nextProcessId++;
  const session = {
    id,
    filePath,
    targetUrl: pathToFileURL(target).href,
    socket: undefined,
    pending: new Map(),
    nextId: 1,
    breakpoints: new Map()
  };
  debugSession = session;
  const node = nodeRuntime();
  const child = spawn(node.command, ["--inspect-brk=127.0.0.1:0", target], {
    cwd: projectRoot,
    env: node.env,
    detached: process.platform !== "win32",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"]
  });
  processes.set(id, child);
  let connected = false;
  let stderr = "";
  const connection = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Timed out starting the Node.js debugger.")), 10000);
    child.stderr.on("data", async (chunk) => {
      const text = chunk.toString();
      stderr += text;
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("process:event", { id, stream: "stderr", data: text, label: filePath });
      const url = text.match(/Debugger listening on (ws:\/\/[^\s]+)/)?.[1];
      if (!url || connected) return;
      connected = true;
      try {
        await attachDebugger(url, session, breakpointLines);
        clearTimeout(timeout);
        resolve();
      } catch (error) {
        clearTimeout(timeout);
        reject(error);
      }
    });
    child.stdout.on("data", (chunk) => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("process:event", { id, stream: "stdout", data: chunk.toString(), label: filePath });
    });
    child.once("error", (error) => { clearTimeout(timeout); reject(error); });
    child.once("close", (code, signal) => {
      clearTimeout(timeout);
      processes.delete(id);
      if (debugSession === session) {
        debugSession = undefined;
        sendDebuggerEvent({ type: "terminated", code, signal });
      }
      for (const pending of session.pending.values()) {
        clearTimeout(pending.timer);
        pending.reject(new Error("Node.js exited while handling a debugger command."));
      }
      session.pending.clear();
      if (session.socket && session.socket.readyState !== WebSocket.CLOSED) session.socket.close();
      if (!connected) reject(new Error(stderr.trim() || `Node.js exited with code ${code}.`));
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("process:event", { id, stream: "exit", code, signal, label: filePath });
    });
  });
  try {
    await connection;
    return { id };
  } catch (error) {
    stopTrackedProcess(child);
    for (const pending of session.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(error);
    }
    session.pending.clear();
    if (session.socket && session.socket.readyState !== WebSocket.CLOSED) session.socket.close();
    if (debugSession === session) debugSession = undefined;
    throw error;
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
    if (localAiAgent?.isBusy) throw new Error("Остановите локального агента перед переключением проекта.");
    projectRoot = pendingProjectRoot;
    pendingProjectRoot = undefined;
    terminalCwd = projectRoot;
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
  ipcMain.handle("file:rename", async (_event, fromPath, toPath) => {
    if (typeof fromPath !== "string" || typeof toPath !== "string") throw new Error("Both paths are required.");
    return renameProjectEntry(fromPath, toPath);
  });
  ipcMain.handle("file:delete", async (_event, filePath) => {
    const target = resolveProjectPath(filePath);
    await assertInsideProject(target);
    await fs.rm(target, { recursive: true, force: false });
    return true;
  });
  ipcMain.handle("path:reveal", async (_event, filePath) => {
    const target = resolveProjectPath(filePath, { allowRoot: true });
    await assertInsideProject(target);
    shell.showItemInFolder(target);
    return true;
  });
  ipcMain.handle("url:open", async (_event, value) => {
    if (typeof value !== "string") throw new Error("A URL is required.");
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS links can be opened.");
    await shell.openExternal(url.href);
    return true;
  });
  ipcMain.handle("file:compile", async (_event, filePath) => {
    return checkProjectFile(filePath);
  });
  ipcMain.handle("file:run", async (_event, filePath) => runProjectFile(filePath));
  ipcMain.handle("debug:start", async (_event, filePath, breakpoints) => {
    if (!Array.isArray(breakpoints) || breakpoints.length > 200 || breakpoints.some((line) => !Number.isInteger(line) || line < 1)) {
      throw new Error("Breakpoints must be a list of positive line numbers.");
    }
    return startDebugger(filePath, [...new Set(breakpoints)]);
  });
  ipcMain.handle("debug:command", async (_event, action) => {
    const methods = {
      continue: "Debugger.resume",
      stepInto: "Debugger.stepInto",
      stepOut: "Debugger.stepOut",
      stepOver: "Debugger.stepOver"
    };
    const method = methods[action];
    if (!method) throw new Error("Unknown debugger action.");
    return debuggerCommand(method);
  });
  ipcMain.handle("debug:toggle-breakpoint", async (_event, lineNumber) => {
    if (!Number.isInteger(lineNumber) || lineNumber < 1) throw new Error("Breakpoint line must be a positive number.");
    return setDebuggerBreakpoint(lineNumber);
  });
  ipcMain.handle("terminal:run", async (_event, command) => {
    if (typeof command !== "string" || !command.trim() || command.length > 8192 || command.includes("\0")) {
      throw new Error("Enter a terminal command of at most 8192 characters.");
    }
    const changeDirectory = command.match(/^cd(?:\s+(.+?))?\s*$/);
    if (changeDirectory) {
      let requested = (changeDirectory[1] || projectRoot).trim().replace(/^["']|["']$/g, "");
      if (requested === "~") requested = projectRoot;
      const target = path.resolve(terminalCwd || projectRoot, requested);
      const safeTarget = resolveProjectPath(target, { allowRoot: true });
      await assertInsideProject(safeTarget);
      if (!(await fs.stat(safeTarget)).isDirectory()) throw new Error("That path is not a directory.");
      terminalCwd = safeTarget;
      return { cwd: path.relative(projectRoot, terminalCwd) || ".", output: "" };
    }
    const shell = process.platform === "win32" ? (process.env.ComSpec || "cmd.exe") : "/bin/bash";
    const args = process.platform === "win32" ? ["/d", "/s", "/c", command] : ["-lc", command];
    return {
      id: startTrackedProcess(shell, args, {
        cwd: terminalCwd || projectRoot,
        label: path.relative(projectRoot, terminalCwd || projectRoot) || "."
      })
    };
  });
  ipcMain.handle("terminal:run-file", async (_event, filePath) => runProjectFile(filePath));
  ipcMain.handle("process:stop", (_event, id) => {
    if (!Number.isInteger(id)) return false;
    const child = processes.get(id);
    if (!child) return false;
    return stopTrackedProcess(child);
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
  ipcMain.handle("ai:select-model", async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: "Выберите локальную GGUF-модель",
      properties: ["openFile"],
      filters: [{ name: "GGUF model", extensions: ["gguf"] }]
    });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    const modelPath = result.filePaths[0];
    if (path.extname(modelPath).toLowerCase() !== ".gguf") throw new Error("Выберите файл модели с расширением .gguf.");
    localAiAgent ||= new LocalAiAgent({
      resolveProjectPath,
      assertInsideProject,
      ensureProjectDirectory,
      projectSnapshot: () => projectSnapshot(),
      emit: (payload) => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("ai:event", payload);
      }
    });
    return localAiAgent.load(modelPath);
  });
  ipcMain.handle("ai:prompt", async (_event, message, workspace) => {
    if (!localAiAgent) throw new Error("Сначала выберите GGUF-модель.");
    return localAiAgent.prompt(message, workspace);
  });
  ipcMain.handle("ai:stop", () => localAiAgent?.stop() || false);
  ipcMain.handle("ai:apply-change", async (_event, proposalId) => {
    if (!localAiAgent) throw new Error("Локальный агент не запущен.");
    return localAiAgent.applyFileChange(proposalId);
  });
  ipcMain.handle("ai:resolve-workspace-change", (_event, proposalId) => {
    if (!localAiAgent) throw new Error("Локальный агент не запущен.");
    return localAiAgent.resolveWorkspaceProposal(proposalId);
  });
  ipcMain.handle("ai:reject-change", (_event, proposalId) => localAiAgent?.rejectProposal(proposalId) || false);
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
    backgroundColor: "#f5e9d6",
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
  localAiAgent?.unload().catch((error) => console.error("Could not release the local model:", error));
  for (const child of processes.values()) stopTrackedProcess(child);
  if (process.platform !== "darwin") app.quit();
});
