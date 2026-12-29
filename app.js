import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { evaluateExpression } from "./math.mjs";
import { validateSource } from "./validation.mjs";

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
const fileIcons = { "js": "JS", "mjs": "JS", "ts": "TS", "svg": "◇", "glb": "◈", "gltf": "◈", "json": "{}", "md": "M", "html": "5", "css": "#", "txt": "T" };
const translations = {
  ru: {
    menuFile: "Файл", menuEdit: "Правка", menuSelection: "Выделение", menuView: "Вид", menuGo: "Переход", menuRun: "Запуск", menuTerminal: "Терминал", menuHelp: "Справка",
    explorer: "Проводник", outline: "Структура файла", run: "Запустить", compile: "Проверить", openProject: "Открыть папку проекта",
    fileReadError: "Не удалось открыть файл:", fileSaveError: "Не удалось сохранить файл:", fileCreateError: "Не удалось создать:", projectOpenError: "Не удалось открыть проект:",
    panelSearch: "Поиск", panelExtensions: "Расширения", panelSettings: "Настройки", searchHint: "Введите имя файла для поиска:", noResults: "Файл не найден.",
    actionsTitle: "Действия", saveAction: "Сохранить", checkAction: "Проверить код", runAction: "Запустить код", newFileAction: "Создать файл",
    undoAction: "Отменить", redoAction: "Повторить", cutAction: "Вырезать", copyAction: "Копировать", pasteAction: "Вставить",
    selectAllAction: "Выделить всё", selectLineAction: "Выделить строку", goToLineAction: "Перейти к строке",
    clipboardError: "Нет доступа к буферу обмена.", helpText: "Поддерживаются проверка JavaScript и JSON, запуск JavaScript в изолированной среде, рисунки SVG, модели GLB и схемы JSON.",
    moreActions: "Другие действия", closeTab: "Закрыть вкладку",
    resetAction: "Сбросить текущий инструмент",
    closeUnsaved: "Есть несохранённые изменения.", unsavedTitle: "Несохранённые изменения",
    discardAction: "Не сохранять", cancelAction: "Отмена", replaceFile: "Файл уже существует. Заменить его?",
    invalidDiagram: "Файл схемы повреждён или имеет неподдерживаемый формат.",
    clearDiagramConfirm: "Удалить все блоки схемы?", editNode: "Изменить блок", deleteNode: "Удалить блок",
    diagramSaved: "Схема сохранена отдельно.", diagramSaveError: "Не удалось сохранить схему:",
    saveDiagram: "Сохранить схему отдельно", diagramName: "Имя схемы:",
    invalidPath: "Укажите имя файла или папки внутри проекта.", emptyEditor: "Файл не открыт. Выберите файл в проводнике.",
    outputTitle: "Вывод программы", noOutput: "Пока нет вывода.", languageSetting: "Язык интерфейса", projectSetting: "Папка проекта",
    projectInfo: "Текущая папка проекта", extensionInfo: "Дополнительные расширения можно подключить позже.",
    workbench: "ТВОРЧЕСКАЯ СРЕДА", heading: "От идеи — к форме.",
    subheading: "Код, геометрия и свободное творчество — в одном пространстве.", viewCode: "Код", view3d: "3D", viewDraw: "Рисунок", viewDiagram: "Схема", viewMath: "Математика",
    autosaved: "Сохранено локально", canvas: "Холст", ready: "Готово", welcome: "Добро пожаловать в лабораторию", sample: "ПЕРВЫЙ ЭСКИЗ",
    artifactName: "Снежинка № 01", artifactDescription: "Векторная форма · 6 осей", floatingNote: "Маленькая идея.<br>Большое пространство.",
    terminal: "Терминал", problems: "Проблемы", output: "Вывод", terminalReady: " Среда готова. Запустите JavaScript-файл, чтобы увидеть вывод.", statusReady: "Готово",
    newFilePrompt: "Имя нового файла:", newFolderPrompt: "Имя новой папки:", fileExists: "Файл с таким именем уже есть.", fileCreated: "Файл создан.", folderCreated: "Папка создана.",
    compileOk: "✓ JavaScript проверен: синтаксических ошибок нет.", jsonCheckOk: "✓ JSON проверен: ошибок нет.",
    compileError: "Ошибка проверки:", running: "▶ Запуск JavaScript…", stopped: "Выполнение остановлено по тайм-ауту.",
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
    fileType: "Файл", language: "Язык",
    unsupportedRun: "Запуск поддерживается для файлов .js. Файлы .mjs можно проверить на синтаксис, но модульное выполнение пока не подключено.",
    resetDrawing: "Холст очищен.", resetScene: "Сцена обновлена.", nodeName: "Название блока:", untitled: "Новый блок",
    saveDrawing: "Сохранить рисунок", saveModel: "Сохранить 3D-модель", importModel: "Импортировать 3D-модель",
    modelSaved: "3D-модель сохранена отдельно.", drawingSaved: "Рисунок сохранён отдельно.", modelSaveError: "Не удалось сохранить модель:",
    drawingSaveError: "Не удалось сохранить рисунок:", modelLoaded: "3D-модель загружена.", drawingName: "Имя рисунка:", modelName: "Имя модели:",
    addCube: "Добавить куб", addSphere: "Добавить сферу", addPyramid: "Добавить пирамиду", addNodeIcon: "Добавить блок",
    clearCanvas: "Очистить холст", drawTool: "Кисть", saveDrawingTitle: "Сохранить рисунок отдельно",
    saveModelTitle: "Сохранить 3D-модель отдельно", importModelTitle: "Импортировать модель GLB", drawCanvasTitle: "Холст для рисования",
    modelCanvasTitle: "3D-сцена — вращение мышью, масштаб колёсиком", empty3d: "Сначала добавьте объект.",
    emptyDrawing: "Сначала нарисуйте что-нибудь.", nativeOnly: "Открытие сохранённых моделей доступно в приложении."
  },
  en: {
    menuFile: "File", menuEdit: "Edit", menuSelection: "Selection", menuView: "View", menuGo: "Go", menuRun: "Run", menuTerminal: "Terminal", menuHelp: "Help",
    explorer: "Explorer", outline: "File outline", run: "Run", compile: "Check", openProject: "Open project folder",
    fileReadError: "Could not open file:", fileSaveError: "Could not save file:", fileCreateError: "Could not create:", projectOpenError: "Could not open project:",
    panelSearch: "Search", panelExtensions: "Extensions", panelSettings: "Settings", searchHint: "Enter a file name to search:", noResults: "File not found.",
    actionsTitle: "Actions", saveAction: "Save", checkAction: "Check code", runAction: "Run code", newFileAction: "Create file",
    undoAction: "Undo", redoAction: "Redo", cutAction: "Cut", copyAction: "Copy", pasteAction: "Paste",
    selectAllAction: "Select all", selectLineAction: "Select line", goToLineAction: "Go to line",
    clipboardError: "Clipboard access was denied.", helpText: "Supported: JavaScript and JSON checks, JavaScript in an isolated runtime, SVG drawings, GLB models, and JSON diagrams.",
    moreActions: "More actions", closeTab: "Close tab",
    resetAction: "Reset current workspace",
    closeUnsaved: "There are unsaved changes.", unsavedTitle: "Unsaved changes",
    discardAction: "Discard", cancelAction: "Cancel", replaceFile: "This file already exists. Replace it?",
    invalidDiagram: "The diagram file is invalid or uses an unsupported format.",
    clearDiagramConfirm: "Delete all diagram blocks?", editNode: "Edit block", deleteNode: "Delete block",
    diagramSaved: "Diagram saved separately.", diagramSaveError: "Could not save diagram:",
    saveDiagram: "Save diagram separately", diagramName: "Diagram name:",
    invalidPath: "Enter a file or folder name inside the project.", emptyEditor: "No file is open. Choose a file in Explorer.",
    outputTitle: "Program output", noOutput: "No output yet.", languageSetting: "Interface language", projectSetting: "Project folder",
    projectInfo: "Current project folder", extensionInfo: "Additional extensions can be connected later.",
    workbench: "CREATIVE WORKBENCH", heading: "From an idea to a form.",
    subheading: "Code, geometry, and creative freedom — in one workspace.", viewCode: "Code", view3d: "3D", viewDraw: "Drawing", viewDiagram: "Diagram", viewMath: "Math",
    autosaved: "Saved locally", canvas: "Canvas", ready: "Ready", welcome: "Welcome to the creative lab", sample: "FIRST SKETCH",
    artifactName: "Snowflake No. 01", artifactDescription: "Vector form · 6 axes", floatingNote: "A small idea.<br>A world of space.",
    terminal: "Terminal", problems: "Problems", output: "Output", terminalReady: " Environment ready. Run a JavaScript file to see its output.", statusReady: "Ready",
    newFilePrompt: "Name the new file:", newFolderPrompt: "Name the new folder:", fileExists: "A file with that name already exists.", fileCreated: "File created.", folderCreated: "Folder created.",
    compileOk: "✓ JavaScript checked: no syntax errors.", jsonCheckOk: "✓ JSON checked: no errors.",
    compileError: "Check failed:", running: "▶ Running JavaScript…", stopped: "Execution stopped after timeout.",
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
    fileType: "File", language: "Language", unsupportedRun: "Only .js files can run. .mjs files can be syntax-checked, but module execution is not connected yet.",
    resetDrawing: "Canvas cleared.", resetScene: "Scene refreshed.", nodeName: "Block name:", untitled: "New block",
    saveDrawing: "Save drawing", saveModel: "Save 3D model", importModel: "Import 3D model",
    modelSaved: "3D model saved separately.", drawingSaved: "Drawing saved separately.", modelSaveError: "Could not save model:",
    drawingSaveError: "Could not save drawing:", modelLoaded: "3D model loaded.", drawingName: "Drawing name:", modelName: "Model name:",
    addCube: "Add cube", addSphere: "Add sphere", addPyramid: "Add pyramid", addNodeIcon: "Add block",
    clearCanvas: "Clear canvas", drawTool: "Brush", saveDrawingTitle: "Save drawing separately",
    saveModelTitle: "Save 3D model separately", importModelTitle: "Import GLB model", drawCanvasTitle: "Drawing canvas",
    modelCanvasTitle: "3D scene — drag to orbit, scroll to zoom", empty3d: "Add an object first.",
    emptyDrawing: "Draw something first.", nativeOnly: "Opening saved models is available in the Electron app."
  }
};

let state = loadState();
let activeView = "code";
let language = state.language || "ru";
let executionFrame;
let executionTimer;
let projectName = "ComradeSnowfall";
let collapsedFolders = new Set();
let outputHistory = [];
const nativeApp = Boolean(window.snowfall);
let drawingStrokes = [];
let currentStroke;
let renderer3d;
let camera3d;
let scene3d;
let controls3d;
let animationFrame3d;
let modelRoot;
let activeAsset;
let allowWindowClose = false;
let windowClosePending = false;
const gltfLoader = new GLTFLoader();
const gltfExporter = new GLTFExporter();
drawingStrokes = state.drawingStrokes;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      files: { ...starterFiles, ...(saved.files || {}) },
      folders: saved.folders || [],
      language: saved.language || "ru",
      drawing: saved.drawing || null,
      drawingStrokes: Array.isArray(saved.drawingStrokes) ? saved.drawingStrokes : [],
      diagramNodes: Array.isArray(saved.diagramNodes) ? saved.diagramNodes : []
    };
  } catch (error) {
    console.error("Could not read the saved workspace:", error);
    return { files: { ...starterFiles }, folders: [], language: "ru", drawing: null, drawingStrokes: [], diagramNodes: [] };
  }
}

function persist() {
  const savedState = { language, drawing: state.drawing, drawingStrokes, diagramNodes: state.diagramNodes };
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
  document.getElementById("language-toggle").textContent = "文";
  document.getElementById("language-toggle").title = language === "ru" ? "English" : "Русский";
  document.querySelectorAll("[data-i18n-title]").forEach((button) => {
    button.title = t(button.dataset.i18nTitle);
  });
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
  projectName = project.name;
  activeAsset = undefined;
  state.diagramNodes = [];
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
    activeView = "code";
    document.getElementById("code-editor").value = "";
    setActiveTab("");
    updateLineNumbers();
    renderView();
  }
  persist();
}

async function openProject() {
  if (!nativeApp) return notify(t("openProject"));
  try {
    const candidate = await window.snowfall.openProject();
    if (!candidate || !await confirmUnsavedChanges()) return;
    await loadNativeProject(await window.snowfall.selectProject());
  } catch (error) {
    notify(`${t("projectOpenError")} ${error.message}`);
  }
}

function extensionOf(name) {
  const filename = name.split("/").at(-1);
  return filename.includes(".") ? filename.split(".").pop().toLowerCase() : "txt";
}

function normalizeProjectPath(value) {
  const path = value.trim().replaceAll("\\", "/").replace(/^\/+/, "");
  const segments = path.split("/");
  if (!path || segments.some((segment) => !segment || segment === "." || segment === "..")) return "";
  return path;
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
  if (extensionOf(name) === "glb") {
    try {
      if (state.activeFile && !await confirmUnsavedChanges()) return;
      if (!nativeApp) throw new Error(t("nativeOnly"));
      state.activeFile = undefined;
      activeAsset = { name, type: "model" };
      setActiveTab(name);
      activeView = "3d";
      renderView();
      const bytes = await window.snowfall.readModel(name);
      await loadModelBytes(bytes);
      renderTree();
    } catch (error) {
      notify(`${t("fileReadError")} ${error.message}`, "error");
    }
    return;
  }
  if (extensionOf(name) === "svg") {
    if (state.activeFile && state.activeFile !== name && !await confirmUnsavedChanges()) return;
    try {
      const contents = nativeApp ? await window.snowfall.readFile(name) : state.files[name];
      if (!/<svg(?:\s|>)/i.test(contents.trimStart())) {
        state.files[name] = contents;
      } else {
        state.files[name] = contents;
        state.activeFile = undefined;
        activeAsset = { name, type: "svg", contents };
        setActiveTab(name);
        activeView = "asset";
        renderView();
        renderTree();
        return;
      }
    } catch (error) {
      notify(`${t("fileReadError")} ${error.message}`, "error");
      return;
    }
  }
  if (name.startsWith("diagrams/") && extensionOf(name) === "json") {
    if (state.activeFile && state.activeFile !== name && !await confirmUnsavedChanges()) return;
    try {
      const contents = nativeApp ? await window.snowfall.readFile(name) : state.files[name];
      state.diagramNodes = parseDiagram(contents);
      state.activeFile = undefined;
      activeAsset = { name, type: "diagram" };
      setActiveTab(name);
      activeView = "diagram";
      persist();
      renderView();
      renderTree();
      return;
    } catch (error) {
      notify(`${t("fileReadError")} ${error.message}`, "error");
      return;
    }
  }
  if (state.activeFile === name && document.getElementById("code-editor").dataset.loadedFile === name) {
    activeAsset = undefined;
    activeView = "code";
    renderView();
    document.getElementById("code-editor").focus();
    return;
  }
  if (state.activeFile && state.activeFile !== name && !await confirmUnsavedChanges()) return;
  if (nativeApp) {
    try {
      state.files[name] = await window.snowfall.readFile(name);
    } catch (error) {
      notify(`${t("fileReadError")} ${error.message}`);
      return;
    }
  }
  state.activeFile = name;
  activeAsset = undefined;
  activeView = "code";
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
  renderView();
}

function setActiveTab(name) {
  const filename = name.split("/").at(-1);
  const extension = extensionOf(name);
  document.getElementById("active-tab-name").textContent = filename;
  document.getElementById("pane-file-name").textContent = filename;
  document.getElementById("breadcrumb-name").textContent = filename;
  document.getElementById("language-label").textContent = languageName(extension);
  document.getElementById("status-language").textContent = languageName(extension);
  document.querySelectorAll(".js-badge").forEach((badge) => {
    badge.textContent = fileIcons[extension] || "T";
  });
  document.getElementById("unsaved-indicator").hidden = true;
}

function languageName(extension) {
  return ({ js: "JavaScript", mjs: "JavaScript", ts: "TypeScript", svg: "SVG", json: "JSON", md: "Markdown", html: "HTML", css: "CSS" })[extension] || "Plain Text";
}

function parseDiagram(contents) {
  const document = JSON.parse(contents);
  if (document?.version !== 1 || !Array.isArray(document.nodes)) throw new Error(t("invalidDiagram"));
  return document.nodes.map((node) => {
    if (typeof node?.id !== "string" || typeof node.title !== "string" || !Number.isFinite(node.x) || !Number.isFinite(node.y)) {
      throw new Error(t("invalidDiagram"));
    }
    return { id: node.id, title: node.title, x: Math.max(0, Math.min(90, node.x)), y: Math.max(0, Math.min(90, node.y)) };
  });
}

function updateLineNumbers() {
  const count = document.getElementById("code-editor").value.split("\n").length;
  document.getElementById("line-numbers").textContent = Array.from({ length: count }, (_, i) => i + 1).join("\n");
}

async function saveFile() {
  if (!state.activeFile) return notify(t("emptyEditor"), "warning");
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
  const cleanName = normalizeProjectPath(name);
  if (!cleanName) return notify(t("invalidPath"), "warning");
  if (Object.hasOwn(state.files, cleanName)) return notify(t("fileExists"));
  if (state.activeFile && !await confirmUnsavedChanges()) return;
  try {
    if (nativeApp) await window.snowfall.createFile(cleanName);
    state.files[cleanName] = "";
    persist();
    state.activeFile = undefined;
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
  const cleanName = normalizeProjectPath(name);
  if (!cleanName) return notify(t("invalidPath"), "warning");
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
  const extension = extensionOf(name);
  if (!["js", "mjs", "json"].includes(extension)) {
    appendOutput(t("unsupportedRun"), "warning");
    return;
  }
  try {
    await saveActiveWithoutNotification();
    if (nativeApp) await window.snowfall.compileFile(name);
    else validateSource(name, document.getElementById("code-editor").value);
    appendOutput(extension === "json" ? t("jsonCheckOk") : t("compileOk"), "success");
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
  if (extensionOf(name) !== "js") {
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
  actions.forEach(({ label, run, close = true }) => {
    const button = document.createElement("button");
    button.className = "mode-action";
    button.textContent = label;
    button.addEventListener("click", () => {
      if (close && run.close !== false) dialog.close();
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

function confirmUnsavedChanges() {
  if (!state.activeFile || document.getElementById("unsaved-indicator").hidden) return Promise.resolve(true);
  return new Promise((resolve) => {
    const dialog = document.getElementById("action-dialog");
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (dialog.open) dialog.close();
      resolve(result);
    };
    showDialog(t("unsavedTitle"), t("closeUnsaved"), [
      {
        label: t("saveAction"),
        close: false,
        run: async () => {
          try {
            await saveActiveWithoutNotification();
            finish(true);
          } catch (error) {
            notify(`${t("fileSaveError")} ${error.message}`, "error");
            finish(false);
          }
        }
      },
      { label: t("discardAction"), close: false, run: () => finish(true) },
      { label: t("cancelAction"), close: false, run: () => finish(false) }
    ]);
    dialog.addEventListener("close", () => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }, { once: true });
  });
}

function showFileMenu() {
  const actions = [
    { label: t("saveAction"), run: saveFile },
    { label: t("createFile"), run: newFile },
    { label: t("menuImport"), run: () => document.getElementById("import-file").click() },
    { label: t("openProject"), run: openProject },
    { label: t("menuClose"), run: closeActiveFile }
  ];
  showDialog(t("menuFile"), t("actionsTitle"), actions);
}

function showEditMenu() {
  const editor = document.getElementById("code-editor");
  const replaceSelection = async (replacement, clipboardText) => {
    try {
      if (clipboardText !== undefined) await navigator.clipboard.writeText(clipboardText);
      editor.focus();
      editor.setRangeText(replacement, editor.selectionStart, editor.selectionEnd, "end");
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    } catch {
      notify(t("clipboardError"), "error");
    }
  };
  showDialog(t("menuEdit"), t("actionsTitle"), [
    { label: t("undoAction"), run: () => { editor.focus(); document.execCommand("undo"); } },
    { label: t("redoAction"), run: () => { editor.focus(); document.execCommand("redo"); } },
    { label: t("cutAction"), run: () => replaceSelection("", editor.value.slice(editor.selectionStart, editor.selectionEnd)) },
    { label: t("copyAction"), run: async () => {
      try {
        await navigator.clipboard.writeText(editor.value.slice(editor.selectionStart, editor.selectionEnd));
      } catch {
        notify(t("clipboardError"), "error");
      }
    } },
    { label: t("pasteAction"), run: async () => {
      try {
        await replaceSelection(await navigator.clipboard.readText());
      } catch {
        notify(t("clipboardError"), "error");
      }
    } }
  ]);
}

function showSelectionMenu() {
  const editor = document.getElementById("code-editor");
  showDialog(t("menuSelection"), t("actionsTitle"), [
    { label: t("selectAllAction"), run: () => { editor.focus(); editor.select(); } },
    { label: t("selectLineAction"), run: () => {
      const start = editor.value.lastIndexOf("\n", editor.selectionStart - 1) + 1;
      const end = editor.value.indexOf("\n", editor.selectionStart);
      editor.focus();
      editor.setSelectionRange(start, end === -1 ? editor.value.length : end);
    } }
  ]);
}

function showViewMenu() {
  showDialog(t("menuView"), t("actionsTitle"), [
    ["code", "viewCode"], ["3d", "view3d"], ["draw", "viewDraw"], ["diagram", "viewDiagram"], ["math", "viewMath"]
  ].map(([view, key]) => ({
    label: t(key),
    run: () => {
      activeView = view;
      renderView();
    }
  })));
}

async function goToLine() {
  const value = await askText(t("goToLineAction"), "1", t("goToLineAction"));
  const lineNumber = Number.parseInt(value, 10);
  if (!Number.isInteger(lineNumber) || lineNumber < 1) return;
  const editor = document.getElementById("code-editor");
  const lines = editor.value.split("\n");
  const line = Math.min(lineNumber, lines.length) - 1;
  const start = lines.slice(0, line).reduce((offset, content) => offset + content.length + 1, 0);
  editor.focus();
  editor.setSelectionRange(start, start);
  editor.scrollTop = line * Number.parseFloat(getComputedStyle(editor).lineHeight);
}

function showHelp() {
  showDialog(language === "ru" ? "Справка" : "Help", t("helpText"), [{
    label: language === "ru" ? "Понятно" : "Got it",
    run: () => {}
  }]);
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
  if (state.activeFile && !await confirmUnsavedChanges()) return;
  if (!state.activeFile && !activeAsset) return;
  const closingAsset = !state.activeFile;
  if (activeAsset?.type === "model") clearModelRoot();
  activeAsset = undefined;
  state.activeFile = undefined;
  if (closingAsset) activeView = "code";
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
  if (activeView === "3d") clearModelRoot();
  if (activeView === "draw") {
    state.drawing = null;
    drawingStrokes = [];
    persist();
  }
  if (activeView === "diagram") {
    if (state.diagramNodes.length && !await askConfirm(t("clearDiagramConfirm"))) return;
    state.diagramNodes = [];
    persist();
    renderView();
    return;
  }
  if (activeView === "math") {
    renderView();
    return;
  }
  if (activeView === "code" && state.activeFile) {
    if (!await confirmUnsavedChanges()) return;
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
  dispose3d();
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
  if (activeView === "asset") renderAsset(panel);
  workbench.append(panel);
}

function renderAsset(panel) {
  const image = document.createElement("img");
  image.className = "asset-preview";
  image.alt = "";
  image.draggable = false;
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(activeAsset.contents)}`;
  panel.append(image);
}

function render3d(panel) {
  const toolbar = document.createElement("div");
  toolbar.className = "workspace-tools";
  toolbar.append(
    makeIconButton(t("addCube"), "◧", () => addPrimitive("cube")),
    makeIconButton(t("addSphere"), "●", () => addPrimitive("sphere")),
    makeIconButton(t("addPyramid"), "△", () => addPrimitive("pyramid")),
    makeIconButton(t("importModelTitle"), "↥", () => document.getElementById("import-model").click()),
    makeIconButton(t("saveModelTitle"), "↓", saveModel)
  );
  const stage = document.createElement("div");
  stage.className = "scene-stage webgl-stage";
  const canvas = document.createElement("canvas");
  canvas.className = "workspace-canvas";
  canvas.setAttribute("aria-label", t("modelCanvasTitle"));
  stage.append(canvas);
  panel.append(toolbar, stage);
  initialize3d(canvas);
}

function makeIconButton(label, icon, callback) {
  const button = document.createElement("button");
  button.className = "workspace-tool";
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.textContent = icon;
  button.addEventListener("click", callback);
  return button;
}

function initialize3d(canvas) {
  if (!scene3d) {
    scene3d = new THREE.Scene();
    scene3d.background = new THREE.Color("#f7f7f5");
    scene3d.add(new THREE.HemisphereLight("#ffffff", "#777777", 2.2));
    const keyLight = new THREE.DirectionalLight("#ffffff", 3);
    keyLight.position.set(5, 8, 6);
    scene3d.add(keyLight);
    const fillLight = new THREE.DirectionalLight("#ffffff", 1.2);
    fillLight.position.set(-5, 3, -4);
    scene3d.add(fillLight);
    const grid = new THREE.GridHelper(16, 32, "#c8c8c4", "#e0e0dc");
    grid.position.y = -0.02;
    scene3d.add(grid);
    modelRoot = new THREE.Group();
    scene3d.add(modelRoot);
  }
  camera3d = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  camera3d.position.set(5, 4, 7);
  renderer3d = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer3d.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer3d.outputColorSpace = THREE.SRGBColorSpace;
  renderer3d.toneMapping = THREE.ACESFilmicToneMapping;
  renderer3d.toneMappingExposure = 1.15;
  controls3d = new OrbitControls(camera3d, canvas);
  controls3d.enableDamping = true;
  controls3d.target.set(0, 0.7, 0);
  controls3d.update();
  const resizeObserver = new ResizeObserver(() => {
    if (!canvas.isConnected) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer3d.setSize(width, height, false);
    camera3d.aspect = width / height;
    camera3d.updateProjectionMatrix();
  });
  resizeObserver.observe(canvas.parentElement);
  canvas._snowfallResizeObserver = resizeObserver;
  renderer3d.setAnimationLoop(() => {
    controls3d.update();
    renderer3d.render(scene3d, camera3d);
  });
}

function dispose3d() {
  if (!renderer3d) return;
  renderer3d.setAnimationLoop(null);
  controls3d?.dispose();
  renderer3d.domElement._snowfallResizeObserver?.disconnect();
  renderer3d.dispose();
  renderer3d = undefined;
  camera3d = undefined;
  controls3d = undefined;
}

function addPrimitive(type) {
  if (!modelRoot) modelRoot = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: "#b7b7b1", roughness: 0.42, metalness: 0.08 });
  let geometry;
  if (type === "sphere") geometry = new THREE.SphereGeometry(0.7, 48, 32);
  else if (type === "pyramid") geometry = new THREE.ConeGeometry(0.8, 1.35, 4, 1);
  else geometry = new THREE.BoxGeometry(1.2, 1.2, 1.2);
  const mesh = new THREE.Mesh(geometry, material);
  const index = modelRoot.children.length;
  mesh.position.set((index % 4) * 1.7 - 2.55, type === "sphere" ? 0.72 : 0.62, Math.floor(index / 4) * 1.7 - 0.85);
  if (type === "pyramid") mesh.rotation.y = Math.PI / 4;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = `${type}-${index + 1}`;
  modelRoot.add(mesh);
}

function clearModelRoot() {
  if (!modelRoot) return;
  modelRoot.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
    else object.material.dispose();
  });
  modelRoot.clear();
}

async function saveModel() {
  if (!modelRoot?.children.length) return notify(t("empty3d"), "warning");
  const name = await askText(t("modelName"), `model-${Date.now()}`, t("saveAction"));
  if (!name) return;
  try {
    const result = await gltfExporter.parseAsync(modelRoot, { binary: true });
    const bytes = new Uint8Array(result);
    if (nativeApp) {
      const savedPath = await window.snowfall.saveModel(name, bytes);
      state.files[savedPath] = "";
      state.folders = [...new Set([...state.folders, "models"])];
      renderTree();
    } else {
      downloadFile(`${name}.glb`, new Blob([bytes], { type: "model/gltf-binary" }));
    }
    notify(t("modelSaved"), "success");
  } catch (error) {
    notify(`${t("modelSaveError")} ${error.message}`, "error");
  }
}

async function loadModelBytes(bytes) {
  if (scene3d && modelRoot) scene3d.remove(modelRoot);
  clearModelRoot();
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await gltfLoader.parseAsync(buffer, "");
  modelRoot = gltf.scene;
  if (scene3d) scene3d.add(modelRoot);
  if (activeView === "3d") renderView();
}

function downloadFile(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function renderDrawing(panel) {
  const toolbar = document.createElement("div");
  toolbar.className = "workspace-tools";
  toolbar.append(
    makeIconButton(t("clearCanvas"), "⌫", () => {
      state.drawing = null;
      drawingStrokes = [];
      persist();
      canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
      notify(t("resetDrawing"));
    }),
    makeIconButton(t("saveDrawingTitle"), "↓", saveDrawing)
  );
  panel.append(toolbar);
  const canvas = document.createElement("canvas");
  canvas.className = "workspace-canvas sketch-canvas";
  canvas.width = 1200;
  canvas.height = 600;
  canvas.setAttribute("aria-label", t("drawCanvasTitle"));
  panel.append(canvas);
  const ctx = canvas.getContext("2d");
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#252522";
  drawingStrokes.forEach((stroke) => drawStroke(ctx, stroke, canvas.width, canvas.height));
  let drawing = false;
  const point = (event) => {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * canvas.height / bounds.height
    };
  };
  canvas.addEventListener("pointerdown", (event) => {
    drawing = true;
    currentStroke = [point(event)];
    drawingStrokes.push(currentStroke);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const p = point(event);
    currentStroke.push(p);
    drawStroke(ctx, currentStroke, canvas.width, canvas.height);
  });
  canvas.addEventListener("pointerup", () => { drawing = false; currentStroke = undefined; persist(); });
  canvas.addEventListener("pointercancel", () => { drawing = false; currentStroke = undefined; persist(); });
}

function drawStroke(context, points, width, height) {
  if (!points.length) return;
  context.beginPath();
  context.moveTo(points[0].x / 1200 * width, points[0].y / 600 * height);
  for (const point of points.slice(1)) context.lineTo(point.x / 1200 * width, point.y / 600 * height);
  context.stroke();
}

async function saveDrawing() {
  if (!drawingStrokes.length) return notify(t("emptyDrawing"), "warning");
  const name = await askText(t("drawingName"), `drawing-${Date.now()}`, t("saveAction"));
  if (!name) return;
  const paths = drawingStrokes.map((stroke) => {
    const [first, ...rest] = stroke;
    if (!first) return "";
    const commands = [`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`];
    rest.forEach((point) => commands.push(`L ${point.x.toFixed(2)} ${point.y.toFixed(2)}`));
    return `<path d="${commands.join(" ")}" fill="none" stroke="#252522" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600">${paths}</svg>`;
  try {
    if (nativeApp) {
      const savedPath = await window.snowfall.saveDrawing(name, svg);
      state.files[savedPath] = svg;
      state.folders = [...new Set([...state.folders, "drawings"])];
      renderTree();
    } else {
      downloadFile(`${name}.svg`, new Blob([svg], { type: "image/svg+xml" }));
    }
    notify(t("drawingSaved"), "success");
  } catch (error) {
    notify(`${t("drawingSaveError")} ${error.message}`, "error");
  }
}

function renderDiagram(panel) {
  const toolbar = document.createElement("div");
  toolbar.className = "workspace-tools";
  const board = document.createElement("div");
  board.className = "diagram-board";
  const addNode = makeIconButton(t("addNodeIcon"), "＋", async () => {
    const name = await askText(t("nodeName"), t("untitled"), t("addNode"));
    if (!name) return;
    const index = state.diagramNodes.length;
    state.diagramNodes.push({
      id: `${Date.now()}-${index}`,
      title: name,
      x: 8 + (index % 3) * 29,
      y: 12 + Math.floor(index / 3) * 24
    });
    persist();
    renderView();
  });
  const clear = makeIconButton(t("clearCanvas"), "⌫", async () => {
    if (!state.diagramNodes.length || !await askConfirm(t("clearDiagramConfirm"))) return;
    state.diagramNodes = [];
    persist();
    renderView();
  });
  toolbar.append(addNode, makeIconButton(t("saveDiagram"), "↓", saveDiagram), clear);
  state.diagramNodes.forEach((data) => board.append(makeNode(data)));
  panel.append(toolbar, board);
}

function makeNode(data) {
  const node = document.createElement("button");
  node.className = "diagram-node";
  node.type = "button";
  node.title = data.title;
  node.setAttribute("aria-label", `${t("editNode")}: ${data.title}`);
  node.textContent = data.title;
  node.style.left = `${data.x}%`;
  node.style.top = `${data.y}%`;
  let dragged = false;
  let suppressClick = false;
  node.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const board = node.parentElement;
    const bounds = board.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const initialLeft = node.offsetLeft;
    const initialTop = node.offsetTop;
    dragged = false;
    node.setPointerCapture(event.pointerId);
    const move = (pointerEvent) => {
      const deltaX = pointerEvent.clientX - startX;
      const deltaY = pointerEvent.clientY - startY;
      if (Math.abs(deltaX) + Math.abs(deltaY) > 3) dragged = true;
      if (!dragged || !bounds.width || !bounds.height) return;
      const left = Math.max(0, Math.min(bounds.width - node.offsetWidth, initialLeft + deltaX));
      const top = Math.max(0, Math.min(bounds.height - node.offsetHeight, initialTop + deltaY));
      node.style.left = `${left / bounds.width * 100}%`;
      node.style.top = `${top / bounds.height * 100}%`;
    };
    const finish = () => {
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", finish);
      node.removeEventListener("pointercancel", finish);
      if (!dragged || !bounds.width || !bounds.height) return;
      data.x = Math.min(90, Math.max(0, node.offsetLeft / bounds.width * 100));
      data.y = Math.min(90, Math.max(0, node.offsetTop / bounds.height * 100));
      persist();
      suppressClick = true;
      window.setTimeout(() => { suppressClick = false; }, 0);
    };
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", finish);
    node.addEventListener("pointercancel", finish);
  });
  node.addEventListener("click", async () => {
    if (suppressClick) return;
    const input = document.createElement("input");
    input.className = "dialog-input";
    input.value = data.title;
    showDialog(t("editNode"), input, [
      {
        label: t("saveAction"),
        run: () => {
          const value = input.value.trim();
          if (!value) return;
          data.title = value;
          persist();
          renderView();
        }
      },
      {
        label: t("deleteNode"),
        run: () => {
          state.diagramNodes = state.diagramNodes.filter((item) => item.id !== data.id);
          persist();
          renderView();
        }
      }
    ]);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        document.querySelector(".dialog-actions button")?.click();
      }
    });
    input.focus();
    input.select();
  });
  return node;
}

async function saveDiagram() {
  const name = await askText(t("diagramName"), `diagram-${Date.now()}`, t("saveAction"));
  if (!name) return;
  const cleanName = normalizeProjectPath(name);
  if (!cleanName || cleanName.includes("/")) return notify(t("invalidPath"), "warning");
  const filePath = `diagrams/${cleanName}.json`;
  if (Object.hasOwn(state.files, filePath) && !await askConfirm(t("replaceFile"))) return;
  const contents = JSON.stringify({ version: 1, nodes: state.diagramNodes }, null, 2);
  try {
    if (nativeApp) await window.snowfall.saveFile(filePath, contents);
    else downloadFile(`${cleanName}.json`, new Blob([contents], { type: "application/json" }));
    state.files[filePath] = contents;
    state.folders = [...new Set([...state.folders, "diagrams"])];
    persist();
    renderTree();
    notify(t("diagramSaved"), "success");
  } catch (error) {
    notify(`${t("diagramSaveError")} ${error.message}`, "error");
  }
}

function renderMath(panel) {
  const toolbar = document.createElement("div");
  toolbar.className = "workspace-tools";
  toolbar.append(makeIconButton(t("calculate"), "∑", openCalculator));
  panel.append(toolbar);
}

function openCalculator() {
  const display = document.createElement("div");
  display.className = "math-display";
  const label = document.createElement("label");
  label.textContent = t("calcLabel");
  label.htmlFor = "math-expression";
  const input = document.createElement("input");
  input.id = "math-expression";
  input.className = "math-input";
  input.value = "sqrt(144) + sin(pi / 2) * 3";
  input.autocomplete = "off";
  const result = document.createElement("div");
  result.className = "math-result";
  result.setAttribute("aria-live", "polite");
  display.append(label, input, result);
  const calculate = () => {
    try {
      const value = evaluateExpression(input.value);
      if (!Number.isFinite(value)) throw new Error("Result is not finite");
      result.textContent = new Intl.NumberFormat(language === "ru" ? "ru-RU" : "en-US", { maximumFractionDigits: 10 }).format(value);
      result.style.color = "#282823";
    } catch {
      result.textContent = t("calcError");
      result.style.color = "#a4473d";
    }
  };
  calculate.close = false;
  showDialog(t("calculate"), display, [{ label: t("calculate"), run: calculate }]);
  input.addEventListener("keydown", (event) => { if (event.key === "Enter") calculate(); });
  input.focus();
}

function importFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", async () => {
    try {
      const name = normalizeProjectPath(file.name);
      if (!name) throw new Error(t("invalidPath"));
      if (state.activeFile && !await confirmUnsavedChanges()) return;
      if (Object.hasOwn(state.files, name) && !await askConfirm(t("replaceFile"))) return;
      const contents = String(reader.result);
      if (nativeApp) await window.snowfall.saveFile(name, contents);
      state.files[name] = contents;
      persist();
      state.activeFile = undefined;
      await openFile(name);
      notify(t("fileCreated"));
    } catch (error) {
      notify(`${t("fileReadError")} ${error.message}`, "error");
    }
  });
  reader.addEventListener("error", () => notify(t("fileReadError"), "error"));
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
  const editor = event.currentTarget;
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const update = () => editor.dispatchEvent(new Event("input", { bubbles: true }));
  if (event.key === "Tab" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    if (event.shiftKey) {
      const lineStart = editor.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const indentLength = editor.value.startsWith("  ", lineStart) ? 2 : editor.value.startsWith("\t", lineStart) ? 1 : 0;
      if (indentLength) {
        editor.setRangeText("", lineStart, lineStart + indentLength, "end");
        const offset = Math.min(indentLength, Math.max(0, start - lineStart));
        editor.setSelectionRange(Math.max(lineStart, start - offset), Math.max(lineStart, end - offset));
      }
    } else editor.setRangeText("  ", start, end, "end");
    update();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const pairs = { "(": ")", "[": "]", "{": "}", "\"": "\"", "'": "'", "`": "`" };
  if (pairs[event.key] && start === end) {
    event.preventDefault();
    editor.setRangeText(event.key + pairs[event.key], start, end, "end");
    editor.setSelectionRange(start + 1, start + 1);
    update();
    return;
  }
  if ([")", "]", "}", "\"", "'", "`"].includes(event.key) && editor.value[start] === event.key && start === end) {
    event.preventDefault();
    editor.setSelectionRange(start + 1, start + 1);
    return;
  }
  if (event.key === "Backspace" && start === end && start > 0) {
    const pair = { "(": ")", "[": "]", "{": "}", "\"": "\"", "'": "'", "`": "`" };
    if (pair[editor.value[start - 1]] === editor.value[start]) {
      event.preventDefault();
      editor.setRangeText("", start - 1, start + 1, "end");
      update();
      return;
    }
  }
  if (event.key === "Enter") {
    event.preventDefault();
    const before = editor.value.slice(0, start);
    const after = editor.value.slice(end);
    const lineStart = before.lastIndexOf("\n") + 1;
    const indent = before.slice(lineStart).match(/^[ \t]*/)[0];
    const extraIndent = /[([{]\s*$/.test(before) ? "  " : "";
    if (extraIndent && /^[)\]}]/.test(after)) {
      const insertion = `\n${indent}${extraIndent}\n${indent}`;
      editor.setRangeText(insertion, start, end, "end");
      editor.setSelectionRange(start + 1 + indent.length + extraIndent.length, start + 1 + indent.length + extraIndent.length);
    } else {
      const insertion = `\n${indent}${extraIndent}`;
      editor.setRangeText(insertion, start, end, "end");
    }
    update();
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
document.getElementById("import-model").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (file) {
    try {
      const buffer = await file.arrayBuffer();
      activeView = "3d";
      state.activeFile = undefined;
      renderView();
      const gltf = await gltfLoader.parseAsync(buffer, "");
      if (scene3d && modelRoot) scene3d.remove(modelRoot);
      clearModelRoot();
      modelRoot = gltf.scene;
      scene3d.add(modelRoot);
      renderView();
    } catch (error) {
      notify(`${t("modelSaveError")} ${error.message}`, "error");
    }
  }
  event.target.value = "";
});
document.getElementById("more-actions").addEventListener("click", showQuickActions);
document.getElementById("close-tab").addEventListener("click", closeActiveFile);
document.querySelectorAll(".menu-bar [data-menu]").forEach((button) => {
  button.addEventListener("click", () => {
    const actions = {
      file: showFileMenu,
      edit: showEditMenu,
      selection: showSelectionMenu,
      view: showViewMenu,
      go: goToLine,
      run: runJavaScript,
      terminal: showOutput,
      help: showHelp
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
window.addEventListener("beforeunload", (event) => {
  if (nativeApp && !allowWindowClose && state.activeFile && !document.getElementById("unsaved-indicator").hidden) {
    event.preventDefault();
    if (!windowClosePending) {
      windowClosePending = true;
      confirmUnsavedChanges().then((confirmed) => {
        windowClosePending = false;
        if (!confirmed) return;
        allowWindowClose = true;
        window.snowfall.controlWindow("close");
      });
    }
    return;
  }
  if (!nativeApp && state.activeFile && !document.getElementById("unsaved-indicator").hidden) saveActiveWithoutNotification();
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
