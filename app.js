const STORAGE_KEY = "comrade-snowfall.workspace.v1";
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
const fileIcons = { "js": "JS", "mjs": "JS", "ts": "TS", "svg": "◇", "json": "{}", "md": "M", "html": "5", "css": "#", "txt": "T" };
const translations = {
  ru: {
    menuFile: "Файл", menuEdit: "Правка", menuSelection: "Выделение", menuView: "Вид", menuGo: "Переход", menuRun: "Запуск", menuTerminal: "Терминал", menuHelp: "Справка",
    explorer: "Проводник", outline: "Структура файла", run: "Запустить", compile: "Проверить", openProject: "Открыть папку проекта",
    fileReadError: "Не удалось открыть файл:", fileSaveError: "Не удалось сохранить файл:", fileCreateError: "Не удалось создать:", projectOpenError: "Не удалось открыть проект:",
    panelSearch: "Поиск", panelExtensions: "Расширения", panelSettings: "Настройки", searchHint: "Введите имя файла для поиска:", noResults: "Файл не найден.",
    actionsTitle: "Действия", saveAction: "Сохранить", checkAction: "Проверить код", runAction: "Запустить код", newFileAction: "Создать файл",
    moreActions: "Другие действия", closeTab: "Закрыть вкладку",
    resetAction: "Сбросить текущий инструмент",
    closeUnsaved: "Есть несохранённые изменения. Закрыть файл без сохранения?", emptyEditor: "Файл не открыт. Выберите файл в проводнике.",
    outputTitle: "Вывод программы", noOutput: "Пока нет вывода.", languageSetting: "Язык интерфейса", projectSetting: "Папка проекта",
    projectInfo: "Текущая папка проекта", extensionInfo: "Дополнительные расширения можно подключить позже.",
    workbench: "ТВОРЧЕСКАЯ СРЕДА", heading: "От идеи — к форме.",
    subheading: "Код, геометрия и свободное творчество — в одном пространстве.", viewCode: "Код", view3d: "3D", viewDraw: "Рисунок", viewDiagram: "Схема", viewMath: "Математика",
    autosaved: "Сохранено локально", canvas: "Холст", ready: "Готово", welcome: "Добро пожаловать в лабораторию", sample: "ПЕРВЫЙ ЭСКИЗ",
    artifactName: "Снежинка № 01", artifactDescription: "Векторная форма · 6 осей", floatingNote: "Маленькая идея.<br>Большое пространство.",
    terminal: "Терминал", problems: "Проблемы", output: "Вывод", terminalReady: " Среда готова. Запустите JavaScript-файл, чтобы увидеть вывод.", statusReady: "Готово",
    newFilePrompt: "Имя нового файла:", newFolderPrompt: "Имя новой папки:", fileExists: "Файл с таким именем уже есть.", fileCreated: "Файл создан.", folderCreated: "Папка создана.",
    compileOk: "✓ JavaScript скомпилирован без синтаксических ошибок.", compileError: "Ошибка компиляции:", running: "▶ Запуск JavaScript…", stopped: "Выполнение остановлено по тайм-ауту.",
    saved: "Файл сохранён.", noFile: "Откройте файл, чтобы продолжить.", createFile: "Новый файл", createFolder: "Новая папка", deleteFile: "Удалить файл",
    shapeCube: "Куб", shapeSphere: "Сфера", shapePyramid: "Пирамида", shapeCount: "Примитивов:", addShape: "Добавить примитив",
    drawHint: "Рисуйте свободно — эскиз сохраняется в этом браузере.", clearDrawing: "Очистить холст",
    diagramTitle: "Новая схема", addNode: "Добавить блок", diagramHint: "Нажмите на блок, чтобы изменить его название.",
    calcLabel: "ВЫРАЖЕНИЕ", calculate: "Вычислить", calcHint: "Поддерживаются: + − × ÷ ^, скобки, pi, e, sin, cos, tan, sqrt, abs, log, ln.",
    calcError: "Проверьте выражение", mathTitle: "Математическая лаборатория",
    threeTitle: "Пространственная лаборатория", threeDescription: "Собирайте объёмные формы из базовых геометрических примитивов.",
    drawTitle: "Свободный рисунок", diagramDescription: "Визуализируйте идеи в виде связанной блок-схемы.",
    codeTitle: "Редактор кода", codeDescription: "Пишите JavaScript, сохраняйте файлы и проверяйте запуск.",
    menuImport: "Открыть файл…", menuClose: "Закрыть текущий файл", menuRunFile: "Запустить JavaScript", searchPrompt: "Поиск по файлам",
    fileType: "Файл", language: "Язык", unsupportedRun: "Для этого типа файла пока нет подключённого компилятора. JavaScript можно запускать прямо в браузере.",
    resetDrawing: "Холст очищен.", resetScene: "Сцена обновлена.", nodeName: "Название блока:", untitled: "Новый блок"
  },
  en: {
    menuFile: "File", menuEdit: "Edit", menuSelection: "Selection", menuView: "View", menuGo: "Go", menuRun: "Run", menuTerminal: "Terminal", menuHelp: "Help",
    explorer: "Explorer", outline: "File outline", run: "Run", compile: "Check", openProject: "Open project folder",
    fileReadError: "Could not open file:", fileSaveError: "Could not save file:", fileCreateError: "Could not create:", projectOpenError: "Could not open project:",
    panelSearch: "Search", panelExtensions: "Extensions", panelSettings: "Settings", searchHint: "Enter a file name to search:", noResults: "File not found.",
    actionsTitle: "Actions", saveAction: "Save", checkAction: "Check code", runAction: "Run code", newFileAction: "Create file",
    moreActions: "More actions", closeTab: "Close tab",
    resetAction: "Reset current workspace",
    closeUnsaved: "There are unsaved changes. Close this file without saving?", emptyEditor: "No file is open. Choose a file in Explorer.",
    outputTitle: "Program output", noOutput: "No output yet.", languageSetting: "Interface language", projectSetting: "Project folder",
    projectInfo: "Current project folder", extensionInfo: "Additional extensions can be connected later.",
    workbench: "CREATIVE WORKBENCH", heading: "From an idea to a form.",
    subheading: "Code, geometry, and creative freedom — in one workspace.", viewCode: "Code", view3d: "3D", viewDraw: "Drawing", viewDiagram: "Diagram", viewMath: "Math",
    autosaved: "Saved locally", canvas: "Canvas", ready: "Ready", welcome: "Welcome to the creative lab", sample: "FIRST SKETCH",
    artifactName: "Snowflake No. 01", artifactDescription: "Vector form · 6 axes", floatingNote: "A small idea.<br>A world of space.",
    terminal: "Terminal", problems: "Problems", output: "Output", terminalReady: " Environment ready. Run a JavaScript file to see its output.", statusReady: "Ready",
    newFilePrompt: "Name the new file:", newFolderPrompt: "Name the new folder:", fileExists: "A file with that name already exists.", fileCreated: "File created.", folderCreated: "Folder created.",
    compileOk: "✓ JavaScript compiled with no syntax errors.", compileError: "Compile error:", running: "▶ Running JavaScript…", stopped: "Execution stopped after timeout.",
    saved: "File saved.", noFile: "Open a file to continue.", createFile: "New file", createFolder: "New folder", deleteFile: "Delete file",
    shapeCube: "Cube", shapeSphere: "Sphere", shapePyramid: "Pyramid", shapeCount: "Primitives:", addShape: "Add primitive",
    drawHint: "Draw freely — your sketch is saved in this browser.", clearDrawing: "Clear canvas",
    diagramTitle: "New diagram", addNode: "Add block", diagramHint: "Click a block to change its name.",
    calcLabel: "EXPRESSION", calculate: "Calculate", calcHint: "Supported: + − × ÷ ^, parentheses, pi, e, sin, cos, tan, sqrt, abs, log, ln.",
    calcError: "Check your expression", mathTitle: "Math lab",
    threeTitle: "3D workspace", threeDescription: "Build spatial forms from basic geometric primitives.",
    drawTitle: "Free drawing", diagramDescription: "Visualize ideas as a connected flow diagram.",
    codeTitle: "Code editor", codeDescription: "Write JavaScript, save files, and test your code.",
    menuImport: "Open file…", menuClose: "Close current file", menuRunFile: "Run JavaScript", searchPrompt: "Search files",
    fileType: "File", language: "Language", unsupportedRun: "No compiler is connected for this file type yet. JavaScript can run directly in the browser.",
    resetDrawing: "Canvas cleared.", resetScene: "Scene refreshed.", nodeName: "Block name:", untitled: "New block"
  }
};

let state = loadState();
let activeView = "code";
let language = state.language || "ru";
let executionFrame;
let executionTimer;
let sceneShapes = ["cube", "sphere", "pyramid"];
let projectName = "ComradeSnowfall";
let collapsedFolders = new Set();
let outputHistory = [];
let currentDialogAction;
const nativeApp = Boolean(window.snowfall);

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { files: { ...starterFiles, ...(saved.files || {}) }, folders: saved.folders || [], language: saved.language || "ru", drawing: saved.drawing || null };
  } catch (error) {
    console.error("Could not read the saved workspace:", error);
    return { files: { ...starterFiles }, folders: [], language: "ru", drawing: null };
  }
}

function persist() {
  const savedState = { language, drawing: state.drawing };
  if (!nativeApp) Object.assign(savedState, { files: state.files, folders: state.folders });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(savedState));
}

function t(key) {
  return translations[language][key] || translations.en[key] || key;
}

function applyLanguage() {
  document.documentElement.lang = language;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const value = t(el.dataset.i18n);
    if (value.includes("<br>")) el.innerHTML = value;
    else el.textContent = value;
  });
  document.getElementById("language-toggle").textContent = language === "ru" ? "EN" : "RU";
  document.getElementById("new-file").title = t("createFile");
  document.getElementById("new-folder").title = t("createFolder");
  document.getElementById("open-project").title = t("openProject");
  document.getElementById("compile-file").title = t("compile");
  document.getElementById("save-file").title = t("saveAction");
  document.getElementById("run-file").title = t("runAction");
  document.getElementById("more-actions").title = t("moreActions");
  document.getElementById("close-tab").title = t("closeTab");
  document.getElementById("close-tab").setAttribute("aria-label", t("closeTab"));
  document.querySelectorAll("[data-window-action]").forEach((button) => {
    button.title = ({ minimize: language === "ru" ? "Свернуть" : "Minimize", maximize: language === "ru" ? "Развернуть" : "Maximize", close: language === "ru" ? "Закрыть" : "Close" })[button.dataset.windowAction];
  });
  document.getElementById("code-editor").setAttribute("aria-label", t("codeTitle"));
  document.getElementById("code-editor").placeholder = state.activeFile ? "" : t("emptyEditor");
  document.querySelectorAll(".activity-button").forEach((button) => {
    const key = ({ explorer: "explorer", search: "panelSearch", extensions: "panelExtensions" })[button.dataset.panel] || "panelSettings";
    button.title = t(key);
    if (button.dataset.panel) button.setAttribute("aria-label", t(key));
    else button.setAttribute("aria-label", t("panelSettings"));
  });
  renderTree();
  renderView();
}

function activeFile() {
  return state.activeFile && Object.hasOwn(state.files, state.activeFile) ? state.activeFile : undefined;
}

async function loadNativeProject(project) {
  if (!project) return;
  if (state.activeFile && !document.getElementById("unsaved-indicator").hidden && !await askConfirm(t("closeUnsaved"))) return;
  projectName = project.name;
  state.files = Object.fromEntries(project.files.map((filePath) => [filePath, ""]));
  state.folders = [...new Set([...(project.folders || []), ...project.files.flatMap((filePath) => {
    const segments = filePath.split("/");
    return segments.slice(0, -1).map((_, index) => segments.slice(0, index + 1).join("/"));
  })])];
  document.getElementById("window-project-name").textContent = project.name;
  document.getElementById("project-folder-name").textContent = project.name.toUpperCase();
  renderTree();
  const nextFile = state.files[state.activeFile] !== undefined ? state.activeFile : project.files[0];
  state.activeFile = undefined;
  if (nextFile) await openFile(nextFile);
  else {
    state.activeFile = undefined;
    document.getElementById("code-editor").value = "";
    document.getElementById("active-tab-name").textContent = "";
    document.getElementById("pane-file-name").textContent = "";
    updateLineNumbers();
  }
}

async function openProject() {
  if (!nativeApp) return notify(t("openProject"));
  try {
    const project = await window.snowfall.openProject();
    if (project) await loadNativeProject(project);
  } catch (error) {
    notify(`${t("projectOpenError")} ${error.message}`);
  }
}

function extensionOf(name) {
  const filename = name.split("/").at(-1);
  return filename.includes(".") ? filename.split(".").pop().toLowerCase() : "txt";
}

function renderTree() {
  const tree = document.getElementById("file-tree");
  tree.replaceChildren();
  const entries = new Set([...Object.keys(state.files), ...state.folders]);
  function appendDirectory(container, directory, depth) {
    const prefix = directory ? `${directory}/` : "";
    const children = [...entries]
      .filter((entry) => entry.startsWith(prefix) && entry !== directory)
      .map((entry) => entry.slice(prefix.length))
      .filter((entry) => entry && !entry.includes("/"));
    const childFolders = new Set([...entries]
      .filter((entry) => entry.startsWith(prefix) && entry !== directory)
      .map((entry) => entry.slice(prefix.length).split("/")[0])
      .filter((entry) => {
        const candidate = prefix + entry;
        return [...entries].some((value) => value.startsWith(`${candidate}/`)) || state.folders.includes(candidate);
      }));
    children.filter((name) => !childFolders.has(name)).forEach((name) => {
      const filePath = prefix + name;
      container.append(makeTreeItem(filePath, "file", filePath === activeFile(), depth));
    });
    childFolders.forEach((name) => {
      const folderPath = prefix + name;
      const folder = makeTreeItem(folderPath, "folder", false, depth);
      const childList = document.createElement("div");
      childList.className = "file-children";
      childList.hidden = collapsedFolders.has(folderPath);
      appendDirectory(childList, folderPath, depth + 1);
      container.append(folder, childList);
    });
  }
  appendDirectory(tree, "", 0);
}

function makeTreeItem(filePath, kind, selected, depth) {
  const name = filePath.split("/").at(-1);
  const item = document.createElement("button");
  item.className = `tree-item ${kind}${selected ? " selected" : ""}`;
  item.style.setProperty("--tree-depth", depth);
  item.setAttribute("role", "treeitem");
  const icon = document.createElement("span");
  const ext = extensionOf(name);
  icon.className = `tree-icon ${ext}`;
  icon.textContent = kind === "folder" ? (collapsedFolders.has(filePath) ? "›" : "⌄") : (fileIcons[ext] || "·");
  const label = document.createElement("span");
  label.textContent = name;
  item.append(icon, label);
  if (kind === "folder") {
    item.dataset.directory = filePath;
    item.setAttribute("aria-expanded", String(!collapsedFolders.has(filePath)));
  } else item.dataset.file = filePath;
  return item;
}

async function openFile(name) {
  if (!Object.hasOwn(state.files, name)) return;
  if (state.activeFile === name && document.getElementById("code-editor").dataset.loadedFile === name) {
    document.getElementById("code-editor").focus();
    return;
  }
  if (state.activeFile && state.activeFile !== name && !document.getElementById("unsaved-indicator").hidden && !await askConfirm(t("closeUnsaved"))) return;
  if (nativeApp) {
    try {
      state.files[name] = await window.snowfall.readFile(name);
    } catch (error) {
      notify(`${t("fileReadError")} ${error.message}`);
      return;
    }
  }
  state.activeFile = name;
  const filename = name.split("/").at(-1);
  const editor = document.getElementById("code-editor");
  editor.value = state.files[name];
  editor.dataset.loadedFile = name;
  document.getElementById("active-tab-name").textContent = filename;
  document.getElementById("pane-file-name").textContent = filename;
  document.getElementById("breadcrumb-name").textContent = filename;
  document.querySelector(".breadcrumb > span:first-child").textContent = name.includes("/") ? name.slice(0, name.lastIndexOf("/")) : projectName;
  document.getElementById("language-label").textContent = languageName(extensionOf(name));
  document.getElementById("status-language").textContent = languageName(extensionOf(name));
  document.querySelectorAll(".js-badge").forEach((badge) => {
    badge.textContent = fileIcons[extensionOf(name)] || "T";
  });
  document.getElementById("unsaved-indicator").hidden = true;
  updateLineNumbers();
  renderTree();
}

function languageName(extension) {
  return ({ js: "JavaScript", mjs: "JavaScript", ts: "TypeScript", svg: "SVG", json: "JSON", md: "Markdown", html: "HTML", css: "CSS" })[extension] || "Plain Text";
}

function updateLineNumbers() {
  const count = document.getElementById("code-editor").value.split("\n").length;
  document.getElementById("line-numbers").textContent = Array.from({ length: count }, (_, i) => i + 1).join("\n");
}

async function saveFile() {
  if (!state.activeFile) return;
  try {
    await saveActiveWithoutNotification();
    notify(t("saved"));
  } catch (error) {
    notify(`${t("fileSaveError")} ${error.message}`);
  }
}

async function newFile() {
  const currentPath = activeFile() || "";
  const currentFolder = currentPath.includes("/") ? currentPath.slice(0, currentPath.lastIndexOf("/") + 1) : "";
  const name = await askText(t("newFilePrompt"), `${currentFolder}untitled.js`, t("createFile"));
  if (!name) return;
  const cleanName = name.trim().replace(/^\/+/, "");
  if (!cleanName || cleanName.split(/[\\/]/).includes("..")) return;
  if (Object.hasOwn(state.files, cleanName)) return notify(t("fileExists"));
  try {
    if (nativeApp) await window.snowfall.createFile(cleanName);
    state.files[cleanName] = "";
    persist();
    await openFile(cleanName);
    notify(t("fileCreated"));
  } catch (error) {
    notify(`${t("fileCreateError")} ${error.message}`);
  }
}

async function newFolder() {
  const currentPath = activeFile() || "";
  const currentFolder = currentPath.includes("/") ? currentPath.slice(0, currentPath.lastIndexOf("/") + 1) : "";
  const name = await askText(t("newFolderPrompt"), currentFolder, t("createFolder"));
  if (!name) return;
  const cleanName = name.trim();
  if (!cleanName || cleanName.split(/[\\/]/).includes("..")) return;
  try {
    if (nativeApp) await window.snowfall.createFolder(cleanName);
    if (!state.folders.includes(cleanName)) state.folders.push(cleanName);
    persist();
    renderTree();
    notify(t("folderCreated"));
  } catch (error) {
    notify(`${t("fileCreateError")} ${error.message}`);
  }
}

async function compileJavaScript() {
  const name = activeFile();
  if (!name) return notify(t("emptyEditor"), "warning");
  if (!["js", "mjs"].includes(extensionOf(name))) {
    appendOutput(t("unsupportedRun"), "warning");
    return;
  }
  try {
    await saveActiveWithoutNotification();
    if (nativeApp) await window.snowfall.compileFile(name);
    else new Function(document.getElementById("code-editor").value);
    appendOutput(t("compileOk"), "success");
  } catch (error) {
    appendOutput(`${t("compileError")} ${error.message}`, "error");
  }
}

async function saveActiveWithoutNotification() {
  if (!state.activeFile) return;
  state.files[activeFile()] = document.getElementById("code-editor").value;
  if (nativeApp) await window.snowfall.saveFile(activeFile(), state.files[activeFile()]);
  persist();
  document.getElementById("unsaved-indicator").hidden = true;
}

async function runJavaScript() {
  const name = activeFile();
  if (!name) return notify(t("emptyEditor"), "warning");
  if (!["js", "mjs"].includes(extensionOf(name))) {
    appendOutput(t("unsupportedRun"), "warning");
    return;
  }
  try {
    await saveActiveWithoutNotification();
  } catch (error) {
    appendOutput(`${t("fileSaveError")} ${error.message}`, "error");
    return;
  }
  try {
    new Function(document.getElementById("code-editor").value);
  } catch (error) {
    appendOutput(`${t("compileError")} ${error.message}`, "error");
    return;
  }
  stopExecution();
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.title = "JavaScript preview sandbox";
  frame.hidden = true;
  document.body.append(frame);
  executionFrame = frame;
  appendOutput(t("running"));
  const source = document.getElementById("code-editor").value;
  const safeSource = JSON.stringify(source).replace(/</g, "\\u003c");
  frame.srcdoc = `<!doctype html><meta charset="utf-8"><script>
    const send=(type,args)=>parent.postMessage({snowfall:true,type,args},'*');
    console.log=(...args)=>send('log',args.map(String));
    console.warn=(...args)=>send('warn',args.map(String));
    console.error=(...args)=>send('error',args.map(String));
    try {
      Promise.resolve((new Function(${safeSource}))()).then(
        ()=>send('done',[]),
        error=>{ send('error',[error.name+': '+error.message]); send('done',[]); }
      );
    } catch(error) { send('error',[error.name+': '+error.message]); send('done',[]); }
  <\/script>`;
  executionTimer = window.setTimeout(() => {
    stopExecution();
    appendOutput(t("stopped"), "warning");
  }, 4000);
}

function stopExecution() {
  if (executionTimer) window.clearTimeout(executionTimer);
  executionTimer = null;
  if (executionFrame) executionFrame.remove();
  executionFrame = null;
}

function appendOutput(text, kind) {
  outputHistory.push({ text, kind });
  if (outputHistory.length > 100) outputHistory.shift();
  notify(text, kind);
}

function notify(message, kind = "") {
  document.querySelector(".toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  if (kind) toast.dataset.kind = kind;
  toast.textContent = message;
  document.body.append(toast);
  window.setTimeout(() => toast.remove(), 2200);
}

function showDialog(title, contents, actions = []) {
  const dialog = document.getElementById("action-dialog");
  const heading = document.createElement("h2");
  heading.className = "dialog-title";
  heading.textContent = title;
  const body = document.createElement("div");
  body.className = "dialog-body";
  if (typeof contents === "string") {
    const text = document.createElement("p");
    text.textContent = contents;
    body.append(text);
  } else body.append(contents);
  const actionBar = document.createElement("div");
  actionBar.className = "dialog-actions";
  actions.forEach(({ label, run }) => {
    const button = document.createElement("button");
    button.className = "mode-action";
    button.textContent = label;
    button.addEventListener("click", () => {
      dialog.close();
      run();
    });
    actionBar.append(button);
  });
  dialog.replaceChildren();
  const close = document.createElement("button");
  close.className = "dialog-close";
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", language === "ru" ? "Закрыть" : "Close");
  close.addEventListener("click", () => dialog.close());
  dialog.append(close, heading, body, actionBar);
  dialog.showModal();
}

function askText(title, initialValue, actionLabel) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.className = "dialog-input";
    input.value = initialValue || "";
    input.autocomplete = "off";
    input.spellcheck = false;
    showDialog(title, input, [{
      label: actionLabel,
      run: () => resolve(input.value.trim())
    }]);
    const dialog = document.getElementById("action-dialog");
    dialog.addEventListener("close", () => resolve(null), { once: true });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        dialog.querySelector(".dialog-actions button")?.click();
      }
    });
    input.focus();
    input.select();
  });
}

function askConfirm(message) {
  return new Promise((resolve) => {
    const actions = document.createElement("div");
    actions.className = "confirm-actions";
    showDialog(language === "ru" ? "Подтверждение" : "Confirm", message, [
      { label: language === "ru" ? "Отмена" : "Cancel", run: () => resolve(false) },
      { label: language === "ru" ? "Продолжить" : "Continue", run: () => resolve(true) }
    ]);
    document.getElementById("action-dialog").addEventListener("close", () => resolve(false), { once: true });
  });
}

function showFileMenu() {
  const actions = [
    { label: t("createFile"), run: newFile },
    { label: t("menuImport"), run: () => document.getElementById("import-file").click() },
    { label: t("openProject"), run: openProject }
  ];
  showDialog(t("menuFile"), t("actionsTitle"), actions);
}

function showOutput() {
  const list = document.createElement("div");
  list.className = "output-list";
  if (!outputHistory.length) {
    const empty = document.createElement("p");
    empty.textContent = t("noOutput");
    list.append(empty);
  } else {
    outputHistory.forEach(({ text, kind }) => {
      const line = document.createElement("p");
      line.textContent = text;
      if (kind) line.dataset.kind = kind;
      list.append(line);
    });
  }
  showDialog(t("outputTitle"), list, [{
    label: language === "ru" ? "Очистить" : "Clear",
    run: () => { outputHistory = []; notify(t("noOutput")); }
  }]);
}

function showQuickActions() {
  const list = document.createElement("div");
  list.className = "quick-actions";
  showDialog(t("actionsTitle"), list, [
    { label: t("saveAction"), run: saveFile },
    { label: t("checkAction"), run: compileJavaScript },
    { label: t("runAction"), run: runJavaScript },
    { label: t("newFileAction"), run: newFile },
    { label: t("resetAction"), run: resetActiveView },
    { label: t("outputTitle"), run: showOutput }
  ]);
}

async function openSearch() {
  const query = await askText(t("panelSearch"), "", language === "ru" ? "Найти" : "Search");
  if (!query) return;
  const match = Object.keys(state.files).find((file) => file.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  if (match) {
    document.getElementById("sidebar").hidden = false;
    await openFile(match);
  } else notify(t("noResults"));
}

function showExtensions() {
  const list = document.createElement("ul");
  ["JavaScript · syntax check and run", "SVG · vector artwork", "3D · primitive scene", "Math · expression calculator"].forEach((item) => {
    const entry = document.createElement("li");
    entry.textContent = item;
    list.append(entry);
  });
  showDialog(t("panelExtensions"), list, [{ label: language === "ru" ? "Понятно" : "Got it", run: () => {} }]);
}

function showSettings() {
  const settings = document.createElement("div");
  settings.className = "settings-list";
  const languageLabel = document.createElement("p");
  languageLabel.textContent = `${t("languageSetting")}: ${language === "ru" ? "Русский" : "English"}`;
  const projectLabel = document.createElement("p");
  projectLabel.textContent = `${t("projectInfo")}: ${projectName}`;
  settings.append(languageLabel, projectLabel);
  showDialog(t("panelSettings"), settings, [
    { label: language === "ru" ? "English" : "Русский", run: toggleLanguage },
    { label: t("openProject"), run: openProject }
  ]);
}

function toggleLanguage() {
  language = language === "ru" ? "en" : "ru";
  state.language = language;
  persist();
  applyLanguage();
}

function closeActiveFile() {
  return closeActiveFileAsync();
}

async function closeActiveFileAsync() {
  if (!state.activeFile) return;
  if (!document.getElementById("unsaved-indicator").hidden && !await askConfirm(t("closeUnsaved"))) return;
  state.activeFile = undefined;
  document.getElementById("code-editor").value = "";
  delete document.getElementById("code-editor").dataset.loadedFile;
  document.getElementById("active-tab-name").textContent = "";
  document.getElementById("pane-file-name").textContent = "";
  document.getElementById("breadcrumb-name").textContent = "";
  document.getElementById("unsaved-indicator").hidden = true;
  updateLineNumbers();
  renderTree();
  renderView();
}

async function resetActiveView() {
  if (activeView === "3d") sceneShapes = ["cube", "sphere", "pyramid"];
  if (activeView === "draw") {
    state.drawing = null;
    persist();
  }
  if (activeView === "diagram" || activeView === "math") {
    renderView();
    return;
  }
  if (activeView === "code" && state.activeFile) {
    if (!document.getElementById("unsaved-indicator").hidden && !await askConfirm(t("closeUnsaved"))) return;
    const name = state.activeFile;
    if (nativeApp) {
      window.snowfall.readFile(name).then((contents) => {
        state.files[name] = contents;
        state.activeFile = undefined;
        openFile(name);
      }).catch((error) => notify(`${t("fileReadError")} ${error.message}`));
    } else {
      state.activeFile = undefined;
      openFile(name);
    }
    return;
  }
  renderView();
}

function renderView() {
  const editorPane = document.getElementById("editor-pane");
  const workbench = document.getElementById("workbench");
  workbench.querySelector(".mode-panel")?.remove();
  document.querySelectorAll(".view-tab").forEach((tab) => {
    const selected = tab.dataset.view === activeView;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  if (activeView === "code") {
    editorPane.hidden = false;
    editorPane.style.display = "flex";
    editorPane.classList.toggle("empty", !state.activeFile);
    editorPane.querySelector(".code-area").dataset.emptyMessage = state.activeFile ? "" : t("emptyEditor");
    return;
  }
  editorPane.hidden = true;
  editorPane.style.display = "none";
  const panel = document.createElement("section");
  panel.className = "mode-panel";
  if (activeView === "3d") render3d(panel);
  if (activeView === "draw") renderDrawing(panel);
  if (activeView === "diagram") renderDiagram(panel);
  if (activeView === "math") renderMath(panel);
  workbench.append(panel);
}

function addModeHeading(panel, title, description) {
  const heading = document.createElement("h2");
  heading.className = "mode-title";
  heading.textContent = title;
  const detail = document.createElement("p");
  detail.className = "mode-description";
  detail.textContent = description;
  panel.append(heading, detail);
}

function render3d(panel) {
  addModeHeading(panel, t("threeTitle"), t("threeDescription"));
  const toolbar = document.createElement("div");
  toolbar.className = "mode-toolbar";
  const actions = [
    ["cube", "shapeCube"], ["sphere", "shapeSphere"], ["pyramid", "shapePyramid"]
  ];
  actions.forEach(([shape, label]) => {
    const button = makeButton(t(label), () => { sceneShapes.push(shape); updateSceneCount(); });
    toolbar.append(button);
  });
  const count = document.createElement("span");
  count.className = "mode-description";
  count.id = "scene-count";
  count.textContent = `${t("shapeCount")} ${sceneShapes.length}`;
  toolbar.append(count);
  panel.append(toolbar);
  const stage = document.createElement("div");
  stage.className = "scene-stage";
  stage.innerHTML = renderSceneSvg();
  panel.append(stage);
  function updateSceneCount() {
    count.textContent = `${t("shapeCount")} ${sceneShapes.length}`;
    stage.innerHTML = renderSceneSvg();
  }
}

function renderSceneSvg() {
  const shapes = sceneShapes.slice(-5);
  const shapesSvg = shapes.map((shape, index) => {
    const x = 70 + index * 63;
    if (shape === "sphere") return `<circle cx="${x + 25}" cy="118" r="23" fill="url(#sphere)" stroke="#333" stroke-width="1"/>`;
    if (shape === "pyramid") return `<path d="M${x} 138  ${x + 25} 83 ${x + 50} 138z" fill="#e1e0da" stroke="#333"/><path d="m${x + 25} 83 0 55m-25-0 25-16 25 16" fill="none" stroke="#777"/>`;
    return `<path d="m${x} 111 25-14 25 14-25 14z" fill="#deddd7" stroke="#333"/><path d="M${x} 111v28l25 15v-29m25-14v28l-25 15" fill="#eee" stroke="#333"/><path d="m${x + 25} 97v28l25-14" fill="none" stroke="#999"/>`;
  }).join("");
  return `<svg viewBox="0 0 430 220" role="img" aria-label="Primitive 3D scene">
    <defs><radialGradient id="sphere" cx="35%" cy="28%"><stop stop-color="#fff"/><stop offset="1" stop-color="#c5c4bd"/></radialGradient></defs>
    <path d="M36 162h360" stroke="#aaa9a1" stroke-dasharray="3 5"/>${shapesSvg}
  </svg>`;
}

function makeButton(label, callback) {
  const button = document.createElement("button");
  button.className = "mode-action";
  button.textContent = label;
  button.addEventListener("click", callback);
  return button;
}

function renderDrawing(panel) {
  addModeHeading(panel, t("drawTitle"), t("drawHint"));
  const toolbar = document.createElement("div");
  toolbar.className = "mode-toolbar";
  const clear = makeButton(t("clearDrawing"), () => {
    state.drawing = null;
    persist();
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    notify(t("resetDrawing"));
  });
  toolbar.append(clear);
  panel.append(toolbar);
  const canvas = document.createElement("canvas");
  canvas.className = "sketch-canvas";
  canvas.width = 1200;
  canvas.height = 600;
  panel.append(canvas);
  const ctx = canvas.getContext("2d");
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (state.drawing) {
    const image = new Image();
    image.onload = () => ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.src = state.drawing;
  }
  let drawing = false;
  let dirty = false;
  let lastSave = 0;
  const point = (event) => {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * canvas.width / bounds.width, y: (event.clientY - bounds.top) * canvas.height / bounds.height };
  };
  canvas.addEventListener("pointerdown", (event) => {
    drawing = true;
    dirty = true;
    const p = point(event);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const p = point(event);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  });
  canvas.addEventListener("pointerup", () => { drawing = false; saveDrawing(); });
  canvas.addEventListener("pointercancel", () => { drawing = false; saveDrawing(); });
  function saveDrawing() {
    if (!dirty) return;
    try {
      state.drawing = canvas.toDataURL("image/png");
      persist();
      lastSave = Date.now();
      dirty = false;
    } catch (error) {
      console.error("Could not save the drawing:", error);
      if (Date.now() - lastSave > 2000) notify("Не удалось сохранить рисунок.");
    }
  }
}

function renderDiagram(panel) {
  addModeHeading(panel, t("diagramTitle"), t("diagramDescription"));
  const toolbar = document.createElement("div");
  toolbar.className = "mode-toolbar";
  const board = document.createElement("div");
  board.className = "diagram-board";
  const line = document.createElement("div");
  line.className = "diagram-line";
  board.append(line);
  [["node-a", "Вход", "Начало"], ["node-b", "Идея", "Процесс"], ["node-c", "Результат", "Выход"]].forEach((data) => board.append(makeNode(...data)));
  toolbar.append(makeButton(t("addNode"), async () => {
    const name = await askText(t("nodeName"), t("untitled"), t("addNode"));
    if (name) board.append(makeNode("node-extra", name, language === "ru" ? "Блок" : "Block"));
  }));
  panel.append(toolbar, board);
}

function makeNode(position, title, subtitle) {
  const node = document.createElement("button");
  node.className = `diagram-node ${position}`;
  node.innerHTML = `<span></span><small></small>`;
  node.querySelector("span").textContent = title;
  node.querySelector("small").textContent = subtitle;
  node.addEventListener("click", async () => {
    const name = await askText(t("nodeName"), node.querySelector("span").textContent, t("saveAction"));
    if (name) node.querySelector("span").textContent = name;
  });
  return node;
}

function renderMath(panel) {
  addModeHeading(panel, t("mathTitle"), "");
  const calc = document.createElement("div");
  calc.className = "math-panel";
  const display = document.createElement("div");
  display.className = "math-display";
  const label = document.createElement("label");
  label.textContent = t("calcLabel");
  label.htmlFor = "math-expression";
  const row = document.createElement("div");
  row.className = "math-input-row";
  const input = document.createElement("input");
  input.id = "math-expression";
  input.className = "math-input";
  input.value = "sqrt(144) + sin(pi / 2) * 3";
  input.autocomplete = "off";
  const calculate = makeButton(t("calculate"), calculateValue);
  const result = document.createElement("div");
  result.className = "math-result";
  result.setAttribute("aria-live", "polite");
  result.textContent = "15";
  const hint = document.createElement("p");
  hint.className = "math-hint";
  hint.textContent = t("calcHint");
  row.append(input, calculate);
  display.append(label, row, result, hint);
  calc.append(display);
  panel.append(calc);
  input.addEventListener("keydown", (event) => { if (event.key === "Enter") calculateValue(); });
  function calculateValue() {
    try {
      const value = evaluateExpression(input.value);
      if (!Number.isFinite(value)) throw new Error("Result is not finite");
      result.textContent = new Intl.NumberFormat(language === "ru" ? "ru-RU" : "en-US", { maximumFractionDigits: 10 }).format(value);
      result.style.color = "#282823";
    } catch {
      result.textContent = t("calcError");
      result.style.color = "#a4473d";
    }
  }
}

function evaluateExpression(source) {
  const tokens = source.match(/\s*(?:(\d*\.?\d+(?:e[+-]?\d+)?)|(pi|sqrt|sin|cos|tan|abs|log|ln|e)|([()+\-*/^]))\s*/igy);
  if (!tokens || tokens.join("").replace(/\s/g, "") !== source.replace(/\s/g, "")) throw new Error("Invalid token");
  const values = tokens.map((token) => token.trim().toLowerCase());
  let index = 0;
  const peek = () => values[index];
  const take = () => values[index++];
  const parsePrimary = () => {
    const token = take();
    if (token === "(") {
      const value = parseSum();
      if (take() !== ")") throw new Error("Missing closing parenthesis");
      return value;
    }
    if (token === "+" || token === "-") {
      const value = parseUnary();
      return token === "-" ? -value : value;
    }
    if (token === "pi") return Math.PI;
    if (token === "e") return Math.E;
    if (["sqrt", "sin", "cos", "tan", "abs", "log", "ln"].includes(token)) {
      const wrapped = peek() === "(";
      if (wrapped) take();
      const value = parseSum();
      if (wrapped && take() !== ")") throw new Error("Missing closing parenthesis");
      return ({ sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, log: Math.log10, ln: Math.log })[token](value);
    }
    if (token && /^\d/.test(token)) return Number(token);
    throw new Error("Expected a number");
  };
  const parseUnary = () => parsePrimary();
  const parsePower = () => {
    let value = parsePrimary();
    if (peek() === "^") { take(); value **= parseUnary(); }
    return value;
  };
  const parseProduct = () => {
    let value = parsePower();
    while (peek() === "*" || peek() === "/") {
      const op = take();
      const rhs = parsePower();
      value = op === "*" ? value * rhs : value / rhs;
    }
    return value;
  };
  const parseSum = () => {
    let value = parseProduct();
    while (peek() === "+" || peek() === "-") {
      const op = take();
      const rhs = parseProduct();
      value = op === "+" ? value + rhs : value - rhs;
    }
    return value;
  };
  const result = parseSum();
  if (index !== values.length) throw new Error("Unexpected token");
  return result;
}

function importFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", async () => {
    try {
      state.files[file.name] = String(reader.result);
      if (nativeApp) {
        await window.snowfall.createFile(file.name);
        await window.snowfall.saveFile(file.name, state.files[file.name]);
      }
      persist();
      await openFile(file.name);
      notify(t("fileCreated"));
    } catch (error) {
      notify(`${t("fileCreateError")} ${error.message}`);
    }
  });
  reader.addEventListener("error", () => notify("Не удалось открыть файл."));
  reader.readAsText(file);
}

document.getElementById("code-editor").addEventListener("input", (event) => {
  document.getElementById("unsaved-indicator").hidden = false;
  updateLineNumbers();
  const textBeforeCursor = event.target.value.slice(0, event.target.selectionStart);
  const line = textBeforeCursor.split("\n");
  document.getElementById("cursor-position").textContent = language === "ru" ? `Строка ${line.length}, столбец ${line.at(-1).length + 1}` : `Ln ${line.length}, Col ${line.at(-1).length + 1}`;
});
document.getElementById("code-editor").addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    event.preventDefault();
    const editor = event.currentTarget;
    const start = editor.selectionStart;
    editor.setRangeText("  ", start, editor.selectionEnd, "end");
    editor.dispatchEvent(new Event("input", { bubbles: true }));
  }
});
document.getElementById("code-editor").addEventListener("scroll", (event) => {
  document.getElementById("line-numbers").scrollTop = event.target.scrollTop;
});
document.getElementById("code-editor").addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); saveFile(); }
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); runJavaScript(); }
});
document.getElementById("file-tree").addEventListener("click", (event) => {
  const item = event.target.closest("[data-file]");
  if (item) {
    openFile(item.dataset.file);
    return;
  }
  const folder = event.target.closest("[data-directory]");
  if (folder) {
    const directory = folder.dataset.directory;
    if (collapsedFolders.has(directory)) collapsedFolders.delete(directory);
    else collapsedFolders.add(directory);
    renderTree();
  }
});
document.getElementById("new-file").addEventListener("click", newFile);
document.getElementById("new-folder").addEventListener("click", newFolder);
document.getElementById("open-project").addEventListener("click", openProject);
document.getElementById("save-file").addEventListener("click", saveFile);
document.getElementById("run-file").addEventListener("click", runJavaScript);
document.getElementById("compile-file").addEventListener("click", compileJavaScript);
document.querySelectorAll("[data-window-action]").forEach((button) => {
  button.addEventListener("click", () => {
    if (window.snowfall) window.snowfall.controlWindow(button.dataset.windowAction);
    else notify(language === "ru" ? "Управление окном доступно в приложении Electron." : "Window controls are available in the Electron app.");
  });
});
document.getElementById("language-toggle").addEventListener("click", toggleLanguage);
document.querySelectorAll(".view-tab").forEach((tab) => tab.addEventListener("click", () => {
  activeView = tab.dataset.view;
  renderView();
}));
document.querySelectorAll(".activity-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".activity-button").forEach((item) => item.classList.toggle("active", item === button));
    const panel = button.dataset.panel;
    if (panel === "explorer") document.getElementById("sidebar").hidden = !document.getElementById("sidebar").hidden;
    else if (panel === "search") openSearch();
    else if (panel === "extensions") showExtensions();
    else if (button.classList.contains("settings-button")) showSettings();
  });
});
document.getElementById("import-file").addEventListener("change", (event) => {
  importFile(event.target.files[0]);
  event.target.value = "";
});
document.getElementById("more-actions").addEventListener("click", showQuickActions);
document.getElementById("close-tab").addEventListener("click", closeActiveFile);
document.querySelectorAll(".menu-bar [data-menu]").forEach((button) => {
  button.addEventListener("click", () => {
    const actions = {
      file: showFileMenu,
      edit: () => document.getElementById("code-editor").focus(),
      selection: () => document.getElementById("code-editor").select(),
      view: () => { activeView = "code"; renderView(); },
      go: openSearch,
      run: runJavaScript,
      terminal: showOutput,
      help: () => notify("Comrade Snowfall · Creative IDE · 0.1.0")
    };
    actions[button.dataset.menu]?.();
  });
});
window.addEventListener("message", (event) => {
  if (!executionFrame || event.source !== executionFrame.contentWindow || !event.data?.snowfall) return;
  if (event.data.type === "done") {
    stopExecution();
    return;
  }
  const text = event.data.args.join(" ");
  appendOutput(text, event.data.type === "error" ? "error" : event.data.type === "warn" ? "warning" : "");
});
window.addEventListener("beforeunload", () => {
  if (!nativeApp && state.activeFile && document.getElementById("unsaved-indicator").hidden === false) saveActiveWithoutNotification();
  stopExecution();
});

state.activeFile = state.activeFile || "src/main.js";
openFile(activeFile());
applyLanguage();
if (nativeApp) {
  window.snowfall.getProject()
    .then(loadNativeProject)
    .catch((error) => notify(`${t("projectOpenError")} ${error.message}`));
}
