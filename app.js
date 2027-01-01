import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { evaluateExpression } from "./math.mjs";
import { validateSource } from "./validation.mjs";
import { createCodeEditor } from "./editor.mjs";
import { createDrawingDocument, createDraftingWorkspace, drawingToDxf, drawingToSvg, normalizeDrawingDocument } from "./drafting.mjs";
import { normalizeAiWorkspaceProposal } from "./ai-workspace.mjs";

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
    contextOpen: "Открыть", contextRename: "Переименовать", contextDelete: "Удалить", contextCopyPath: "Копировать путь", contextReveal: "Показать в папке",
    deleteConfirm: "Удалить выбранный файл или папку вместе с содержимым?", renamePrompt: "Новое имя или путь:",
    explorer: "Проводник", outline: "Структура файла", run: "Запустить", compile: "Проверить", openProject: "Открыть папку проекта",
    fileReadError: "Не удалось открыть файл:", fileSaveError: "Не удалось сохранить файл:", fileCreateError: "Не удалось создать:", projectOpenError: "Не удалось открыть проект:",
    panelSearch: "Поиск", panelExtensions: "Расширения", panelSettings: "Настройки", searchHint: "Введите имя файла для поиска:", noResults: "Файл не найден.",
    searchPlaceholder: "Имя файла или текст…", searchPromptHint: "Совпадения появятся здесь", themeSetting: "Тема оформления",
    themeOcean: "Океан", themePaper: "Бумага", themeMonochrome: "Монохром", aboutAction: "О приложении",
    aiTitle: "Локальный ИИ-агент", aiChooseModel: "Выбрать GGUF-модель", aiNoModel: "Модель не выбрана",
    aiLoading: "Загрузка локальной модели…", aiInputPlaceholder: "Опишите задачу…", aiSend: "Отправить",
    aiStop: "Остановить", aiWelcome: "Выберите GGUF-файл, чтобы запустить локального агента.",
    aiModelHelp: "Модель выполняется на этом устройстве. Поддерживаются файлы .gguf.",
    aiApply: "Применить", aiReject: "Отклонить", aiProposal: "Предложение агента",
    aiUser: "Вы", aiAgent: "Агент", aiTool: "Инструмент", aiProposalTruncated: "Предпросмотр обрезан.",
    aiModelLoaded: "Модель готова", aiCancelled: "Ответ остановлен.", aiChanged: "Изменение применено.",
    aiModelError: "Не удалось загрузить модель:", aiAgentError: "Ошибка локального агента:",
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
    terminalReady: " Среда готова. Запустите JavaScript-файл, чтобы увидеть вывод.", statusReady: "Готово",
    newFilePrompt: "Имя нового файла:", newFolderPrompt: "Имя новой папки:", fileExists: "Файл с таким именем уже есть.", fileCreated: "Файл создан.", folderCreated: "Папка создана.",
    compileOk: "✓ Проверка и компиляция завершены.", jsonCheckOk: "✓ JSON проверен: ошибок нет.",
    compileError: "Ошибка проверки:", running: "▶ Выполнение запущено", stopped: "Выполнение остановлено.",
    runtimeUnavailable: "Запуск файлов доступен в настольном приложении.",
    terminalCommand: "Введите команду и нажмите Enter",
    terminalTab: "Терминал", outputTab: "Вывод", problemsTab: "Проблемы",
    terminalClear: "Очистить терминал", terminalStop: "Остановить процесс", terminalClose: "Закрыть терминал",
    processExit: "Процесс завершился с кодом", processStopped: "Процесс остановлен.",
    debugStart: "Начать отладку", debugContinue: "Продолжить", debugStepOver: "Шаг через", debugStepInto: "Шаг внутрь",
    debugStepOut: "Шаг наружу", debugPaused: "Пауза", debugStarted: "Отладчик подключён.", debugUnsupported: "Отладчик пока поддерживает JavaScript (.js, .mjs).",
    breakpoint: "Точка останова", variables: "Переменные",
    saved: "Файл сохранён.", noFile: "Откройте файл, чтобы продолжить.", createFile: "Новый файл", createFolder: "Новая папка", deleteFile: "Удалить файл",
    shapeCube: "Куб", shapeSphere: "Сфера", shapePyramid: "Пирамида", shapeCount: "Примитивов:", addShape: "Добавить примитив",
    drawHint: "Рисуйте свободно — эскиз сохраняется в этом браузере.", clearDrawing: "Очистить холст",
    diagramTitle: "Новая схема", addNode: "Добавить блок", diagramHint: "Нажмите на блок, чтобы изменить его название.",
    diagramConnect: "Соединить блоки", diagramConnectStart: "Выберите первый блок для связи.", diagramConnectFinish: "Теперь выберите второй блок.",
    diagramImage: "Прикрепить изображение", diagramLink: "Прикрепить ссылку", diagramRemoveAttachment: "Убрать вложение",
    diagramImageTooLarge: "Изображение должно быть не больше 1 МБ.", diagramInvalidLink: "Разрешены только ссылки HTTP и HTTPS.",
    diagramSelectNode: "Сначала выберите блок.",
    calcLabel: "ВЫРАЖЕНИЕ", calculate: "Вычислить", calcHint: "Поддерживаются: + − × ÷ ^, скобки, pi, e, sin, cos, tan, sqrt, abs, log, ln.",
    calcError: "Проверьте выражение", mathTitle: "Математическая лаборатория",
    threeTitle: "Пространственная лаборатория", threeDescription: "Собирайте объёмные формы из базовых геометрических примитивов.",
    drawTitle: "Свободный рисунок", diagramDescription: "Визуализируйте идеи в виде связанной блок-схемы.",
    draftModeTitle: "Чертёж ЕСКД", draftSketchMode: "Эскиз", draftGOSTMode: "Чертёж по ЕСКД",
    draftTool_select: "Выбор", draftTool_line: "Отрезок", draftTool_polyline: "Ломаная", draftTool_rectangle: "Прямоугольник",
    draftTool_circle: "Окружность", draftTool_arc: "Дуга (центр, начало, конец)", draftTool_dimension: "Размер", draftTool_centerline: "Осевая линия",
    draftTool_text: "Текст", draftTool_erase: "Ластик", draftUndo: "Отменить действие", draftRedo: "Повторить действие",
    draftDelete: "Удалить выбранное", draftSnap: "Привязка 5 мм", draftOrtho: "Орто", draftToggleLayer: "Показать / скрыть слой",
    draftLayer: "Слой", draftLayer_object: "Основная линия", draftLayer_thin: "Тонкая линия",
    draftLayer_center: "Штрихпунктирная осевая", draftLayer_hidden: "Штриховая невидимого контура",
    draftLayer_dimension: "Размерная линия", draftLayer_construction: "Линия построения",
    draftFormat: "Формат листа", draftOrientation: "Ориентация листа", draftPortrait: "Книжная", draftLandscape: "Альбомная",
    draftScale: "Масштаб", draftZoomOut: "Уменьшить", draftZoomIn: "Увеличить", draftFit: "Вписать лист",
    draftTitleBlock: "Основная надпись (ГОСТ 2.104)", draftExportSvg: "Экспорт SVG", draftExportDxf: "Экспорт DXF",
    draftSave: "Сохранить чертёж", draftTitleBlockEditor: "Основная надпись чертежа",
    draftDesignation: "Обозначение", draftTitle: "Наименование", draftOrganization: "Организация",
    draftDeveloper: "Разработал", draftChecker: "Проверил", draftController: "Технический контроль",
    draftApprover: "Утвердил", draftDate: "Дата", draftSheet: "Лист", draftSheets: "Листов",
    draftTextPrompt: "Текст надписи:", draftNamePrompt: "Имя файла чертежа:", draftSaved: "Чертёж сохранён в SVG и редактируемом формате.",
    draftExported: "Файл чертежа экспортирован.", draftInvalid: "Не удалось открыть файл чертежа:",
    modelDuplicate: "Дублировать объект", modelDelete: "Удалить объект", modelMove: "Переместить (G)",
    modelRotate: "Вращать (R)", modelScale: "Масштаб (S)", modelProperties: "Свойства объекта",
    modelObject: "Имя", modelColor: "Материал / цвет", modelHint: "Выберите объект. G — перемещение, R — вращение, S — масштаб, Ctrl+D — дубликат.",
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
    contextOpen: "Open", contextRename: "Rename", contextDelete: "Delete", contextCopyPath: "Copy path", contextReveal: "Reveal in folder",
    deleteConfirm: "Delete the selected file or folder and its contents?", renamePrompt: "New name or path:",
    explorer: "Explorer", outline: "File outline", run: "Run", compile: "Check", openProject: "Open project folder",
    fileReadError: "Could not open file:", fileSaveError: "Could not save file:", fileCreateError: "Could not create:", projectOpenError: "Could not open project:",
    panelSearch: "Search", panelExtensions: "Extensions", panelSettings: "Settings", searchHint: "Enter a file name to search:", noResults: "File not found.",
    searchPlaceholder: "File name or text…", searchPromptHint: "Matches will appear here", themeSetting: "Color theme",
    themeOcean: "Ocean", themePaper: "Paper", themeMonochrome: "Monochrome", aboutAction: "About",
    aiTitle: "Local AI Agent", aiChooseModel: "Choose GGUF model", aiNoModel: "No model selected",
    aiLoading: "Loading local model…", aiInputPlaceholder: "Describe a task…", aiSend: "Send",
    aiStop: "Stop", aiWelcome: "Choose a GGUF file to start the local agent.",
    aiModelHelp: "The model runs on this device. .gguf files are supported.",
    aiApply: "Apply", aiReject: "Reject", aiProposal: "Agent proposal",
    aiUser: "You", aiAgent: "Agent", aiTool: "Tool", aiProposalTruncated: "Preview truncated.",
    aiModelLoaded: "Model ready", aiCancelled: "Response stopped.", aiChanged: "Change applied.",
    aiModelError: "Could not load model:", aiAgentError: "Local agent error:",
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
    terminalReady: " Environment ready. Run a JavaScript file to see its output.", statusReady: "Ready",
    newFilePrompt: "Name the new file:", newFolderPrompt: "Name the new folder:", fileExists: "A file with that name already exists.", fileCreated: "File created.", folderCreated: "Folder created.",
    compileOk: "✓ Check and compilation completed.", jsonCheckOk: "✓ JSON checked: no errors.",
    compileError: "Check failed:", running: "▶ Process started", stopped: "Execution stopped.",
    runtimeUnavailable: "Running project files is available in the desktop app.",
    terminalCommand: "Type a command and press Enter",
    terminalTab: "Terminal", outputTab: "Output", problemsTab: "Problems",
    terminalClear: "Clear terminal", terminalStop: "Stop process", terminalClose: "Close terminal",
    processExit: "Process exited with code", processStopped: "Process stopped.",
    debugStart: "Start debugging", debugContinue: "Continue", debugStepOver: "Step over", debugStepInto: "Step into",
    debugStepOut: "Step out", debugPaused: "Paused", debugStarted: "Debugger attached.", debugUnsupported: "The debugger currently supports JavaScript (.js, .mjs).",
    breakpoint: "Breakpoint", variables: "Variables",
    saved: "File saved.", noFile: "Open a file to continue.", createFile: "New file", createFolder: "New folder", deleteFile: "Delete file",
    shapeCube: "Cube", shapeSphere: "Sphere", shapePyramid: "Pyramid", shapeCount: "Primitives:", addShape: "Add primitive",
    drawHint: "Draw freely — your sketch is saved in this browser.", clearDrawing: "Clear canvas",
    diagramTitle: "New diagram", addNode: "Add block", diagramHint: "Click a block to change its name.",
    diagramConnect: "Connect blocks", diagramConnectStart: "Select the first block to connect.", diagramConnectFinish: "Now select the second block.",
    diagramImage: "Attach image", diagramLink: "Attach link", diagramRemoveAttachment: "Remove attachment",
    diagramImageTooLarge: "Images must be 1 MB or smaller.", diagramInvalidLink: "Only HTTP and HTTPS links are allowed.",
    diagramSelectNode: "Select a block first.",
    calcLabel: "EXPRESSION", calculate: "Calculate", calcHint: "Supported: + − × ÷ ^, parentheses, pi, e, sin, cos, tan, sqrt, abs, log, ln.",
    calcError: "Check your expression", mathTitle: "Math lab",
    threeTitle: "3D workspace", threeDescription: "Build spatial forms from basic geometric primitives.",
    drawTitle: "Free drawing", diagramDescription: "Visualize ideas as a connected flow diagram.",
    draftModeTitle: "ESKD drafting", draftSketchMode: "Sketch", draftGOSTMode: "ESKD drawing",
    draftTool_select: "Select", draftTool_line: "Line", draftTool_polyline: "Polyline", draftTool_rectangle: "Rectangle",
    draftTool_circle: "Circle", draftTool_arc: "Arc (center, start, end)", draftTool_dimension: "Dimension", draftTool_centerline: "Center line",
    draftTool_text: "Text", draftTool_erase: "Erase", draftUndo: "Undo", draftRedo: "Redo",
    draftDelete: "Delete selected", draftSnap: "Snap 5 mm", draftOrtho: "Ortho", draftToggleLayer: "Toggle layer visibility",
    draftLayer: "Layer", draftLayer_object: "Visible outline", draftLayer_thin: "Thin line",
    draftLayer_center: "Center line", draftLayer_hidden: "Hidden outline", draftLayer_dimension: "Dimensions",
    draftLayer_construction: "Construction", draftFormat: "Sheet format", draftOrientation: "Sheet orientation",
    draftPortrait: "Portrait", draftLandscape: "Landscape", draftScale: "Scale",
    draftZoomOut: "Zoom out", draftZoomIn: "Zoom in", draftFit: "Fit sheet",
    draftTitleBlock: "Title block (GOST 2.104)", draftExportSvg: "Export SVG", draftExportDxf: "Export DXF",
    draftSave: "Save drawing", draftTitleBlockEditor: "Drawing title block",
    draftDesignation: "Designation", draftTitle: "Title", draftOrganization: "Organization",
    draftDeveloper: "Developer", draftChecker: "Checker", draftController: "Technical control",
    draftApprover: "Approved by", draftDate: "Date", draftSheet: "Sheet", draftSheets: "Sheets",
    draftTextPrompt: "Text label:", draftNamePrompt: "Drawing file name:", draftSaved: "Drawing saved as SVG and editable source.",
    draftExported: "Drawing file exported.", draftInvalid: "Could not open drawing file:",
    modelDuplicate: "Duplicate object", modelDelete: "Delete object", modelMove: "Move (G)",
    modelRotate: "Rotate (R)", modelScale: "Scale (S)", modelProperties: "Object properties",
    modelObject: "Name", modelColor: "Material / color", modelHint: "Select an object. G moves, R rotates, S scales, Ctrl+D duplicates.",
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
let activePanel = "explorer";
let activeTheme = state.theme || "paper";
let drawingMode = "draft";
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
let transformControls3d;
let selected3d;
let selectionHelper3d;
let animationFrame3d;
let modelRoot;
let activeAsset;
let selectedDiagramNodeId;
let diagramLinkMode = false;
let diagramLinkStart;
let allowWindowClose = false;
let windowClosePending = false;
let activeProcessId;
let debugProcessId;
const processIds = new Set();
const completedProcessIds = new Set();

function trackProcess(id) {
  if (completedProcessIds.delete(id)) return false;
  processIds.add(id);
  return true;
}

const terminalHistory = [];
let terminalHistoryIndex = 0;
let aiBusy = false;
let aiModelReady = false;
let aiResponseContent;
let aiResponseMessage;
let aiErrorReported = false;
const aiProposalElements = new Map();
const gltfLoader = new GLTFLoader();
const gltfExporter = new GLTFExporter();
const codeEditor = createCodeEditor(document.getElementById("code-editor"), {
  onChange: () => document.getElementById("code-editor").dispatchEvent(new Event("input", { bubbles: true })),
  onBreakpointChange: toggleBreakpoint
});
document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
  el.placeholder = t(el.dataset.i18nPlaceholder);
});
const editor = codeEditor.host;
drawingStrokes = state.drawingStrokes;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      files: { ...starterFiles, ...(saved.files || {}) },
      folders: saved.folders || [],
      language: saved.language || "ru",
      theme: ["ocean", "paper", "monochrome"].includes(saved.theme) ? saved.theme : "paper",
      drawing: saved.drawing || null,
      drawingStrokes: Array.isArray(saved.drawingStrokes) ? saved.drawingStrokes : [],
      drafting: saved.drafting ? normalizeDrawingDocument(saved.drafting) : createDrawingDocument(),
      diagramNodes: Array.isArray(saved.diagramNodes) ? saved.diagramNodes : [],
      diagramLinks: Array.isArray(saved.diagramLinks) ? saved.diagramLinks : [],
      breakpoints: saved.breakpoints && typeof saved.breakpoints === "object" ? saved.breakpoints : {}
    };
  } catch (error) {
    console.error("Could not read the saved workspace:", error);
    return { files: { ...starterFiles }, folders: [], language: "ru", theme: "paper", drawing: null, drawingStrokes: [], drafting: createDrawingDocument(), diagramNodes: [], diagramLinks: [], breakpoints: {} };
  }
}

function persist() {
  const savedState = { language, theme: activeTheme, drawing: state.drawing, drawingStrokes, drafting: state.drafting, diagramNodes: state.diagramNodes, diagramLinks: state.diagramLinks, breakpoints: state.breakpoints };
  if (!nativeApp) Object.assign(savedState, { files: state.files, folders: state.folders });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(savedState));
}

function t(key) {
  return translations[language][key] || translations.en[key] || key;
}

function applyTheme() {
  document.documentElement.dataset.theme = activeTheme;
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === activeTheme));
  });
}

function openSidebarPanel(panel, { focusSearch = false } = {}) {
  activePanel = panel;
  document.getElementById("sidebar").hidden = false;
  document.querySelectorAll(".activity-button[data-panel]").forEach((button) => {
    button.classList.toggle("active", button.dataset.panel === panel);
  });
  for (const name of ["explorer", "search", "extensions", "assistant", "settings"]) {
    document.getElementById(`${name}-panel`).hidden = name !== panel;
  }
  if (panel === "search") {
    renderSearchResults(document.getElementById("search-input").value);
    if (focusSearch) document.getElementById("search-input").focus();
  }
}

function renderSearchResults(query) {
  const results = document.getElementById("search-results");
  results.replaceChildren();
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) {
    results.textContent = t("searchPromptHint");
    return;
  }

  const matches = [];
  for (const [filePath, contents] of Object.entries(state.files)) {
    const pathMatches = filePath.toLocaleLowerCase().includes(normalizedQuery);
    const lines = String(contents).split(/\r?\n/);
    const lineNumber = lines.findIndex((line) => line.toLocaleLowerCase().includes(normalizedQuery));
    if (pathMatches || lineNumber >= 0) matches.push({ filePath, lineNumber, excerpt: lineNumber >= 0 ? lines[lineNumber].trim() : "" });
  }
  if (!matches.length) {
    results.textContent = t("noResults");
    return;
  }

  for (const match of matches.slice(0, 100)) {
    const result = document.createElement("button");
    result.type = "button";
    result.className = "search-result";
    result.setAttribute("role", "option");
    const path = document.createElement("span");
    path.className = "search-result-path";
    path.textContent = match.filePath;
    result.append(path);
    if (match.lineNumber >= 0) {
      const excerpt = document.createElement("span");
      excerpt.className = "search-result-excerpt";
      excerpt.textContent = `${match.lineNumber + 1}: ${match.excerpt}`;
      result.append(excerpt);
    }
    result.addEventListener("click", async () => {
    await openFile(match.filePath);
    if (match.lineNumber >= 0) editor.revealLine(match.lineNumber + 1);
    });
    results.append(result);
  }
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
    button.setAttribute("aria-label", t(button.dataset.i18nTitle));
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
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
    const key = ({ explorer: "explorer", search: "panelSearch", extensions: "panelExtensions", assistant: "aiTitle", settings: "panelSettings" })[button.dataset.panel] || "panelSettings";
    button.title = t(key);
    if (button.dataset.panel) button.setAttribute("aria-label", t(key));
    else button.setAttribute("aria-label", t("panelSettings"));
  });
  document.querySelectorAll("[data-terminal-tab]").forEach((button) => {
    const key = ({ terminal: "terminalTab", output: "outputTab", problems: "problemsTab" })[button.dataset.terminalTab];
    button.textContent = t(key);
  });
  document.getElementById("terminal-input").placeholder = t("terminalCommand");
  document.getElementById("search-input").placeholder = t("searchPlaceholder");
  document.getElementById("settings-language-toggle").textContent = language === "ru" ? "Русский" : "English";
  document.getElementById("settings-project-name").textContent = projectName;
  document.getElementById("settings-open-project").title = t("openProject");
  document.querySelector(".theme-options").setAttribute("aria-label", t("themeSetting"));
  document.getElementById("ai-select-model").title = t("aiChooseModel");
  document.getElementById("ai-input").placeholder = t("aiInputPlaceholder");
  applyTheme();
  if (activePanel === "search") renderSearchResults(document.getElementById("search-input").value);
  document.getElementById("terminal-clear").title = t("terminalClear");
  document.getElementById("terminal-stop").title = t("terminalStop");
  document.getElementById("terminal-close").title = t("terminalClose");
  document.getElementById("debug-file").title = t("debugStart");
  document.getElementById("debug-file").setAttribute("aria-label", t("debugStart"));
  document.querySelectorAll("[data-debug-action]").forEach((button) => {
    const key = ({ continue: "debugContinue", stepOver: "debugStepOver", stepInto: "debugStepInto", stepOut: "debugStepOut" })[button.dataset.debugAction];
    button.title = t(key);
    button.setAttribute("aria-label", t(key));
  });
  renderTree();
  renderView();
}

function activeFile() {
  return state.activeFile && Object.hasOwn(state.files, state.activeFile) ? state.activeFile : undefined;
}

function appendAiMessage(role, text = "") {
  const message = document.createElement("article");
  message.className = "ai-message";
  message.dataset.role = role;
  const label = document.createElement("span");
  label.className = "ai-message-label";
  label.textContent = role === "user" ? t("aiUser") : role === "tool" ? t("aiTool") : t("aiAgent");
  const content = document.createElement("div");
  content.className = "ai-message-content";
  content.textContent = text;
  message.append(label, content);
  const messages = document.getElementById("ai-messages");
  messages.append(message);
  messages.scrollTop = messages.scrollHeight;
  return { message, content };
}

function updateAiControls() {
  const input = document.getElementById("ai-input");
  document.getElementById("ai-send").disabled = !aiModelReady || aiBusy || !input.value.trim();
  document.getElementById("ai-stop").hidden = !aiBusy;
}

function handleAiEvent(event) {
  if (event.type === "loading") {
    aiModelReady = false;
    document.getElementById("ai-model-status").textContent = t("aiLoading");
    document.querySelector(".ai-status-dot").dataset.ready = "false";
    updateAiControls();
  } else if (event.type === "loaded") {
    aiModelReady = true;
    document.getElementById("ai-model-status").textContent = event.modelName || t("aiModelLoaded");
    document.querySelector(".ai-status-dot").dataset.ready = "true";
    updateAiControls();
  } else if (event.type === "load-error") {
    aiModelReady = false;
    document.getElementById("ai-model-status").textContent = t("aiNoModel");
    document.querySelector(".ai-status-dot").dataset.ready = "false";
    updateAiControls();
  } else if (event.type === "response-start") {
    aiBusy = true;
    aiResponseMessage = appendAiMessage("assistant");
    aiResponseContent = aiResponseMessage.content;
    updateAiControls();
  } else if (event.type === "text") {
    if (!aiResponseContent) {
      aiResponseMessage = appendAiMessage("assistant");
      aiResponseContent = aiResponseMessage.content;
    }
    aiResponseContent.textContent += event.text;
    document.getElementById("ai-messages").scrollTop = document.getElementById("ai-messages").scrollHeight;
  } else if (event.type === "tool" && event.status === "running") {
    appendAiMessage("tool", `${event.name}…`);
  } else if (event.type === "proposal") {
    renderAiProposal({ ...event, type: event.proposalType });
  } else if (event.type === "response-end") {
    if ((!aiResponseContent || !aiResponseContent.textContent) && event.response) {
      if (aiResponseContent) aiResponseContent.textContent = event.response;
      else appendAiMessage("assistant", event.response);
    }
    aiBusy = false;
    aiResponseContent = undefined;
    aiResponseMessage = undefined;
    updateAiControls();
  } else if (event.type === "response-error") {
    if (event.message && event.message !== "This operation was aborted") {
      appendAiMessage("tool", `${t("aiAgentError")} ${event.message}`);
    } else {
      appendAiMessage("tool", t("aiCancelled"));
    }
    aiErrorReported = true;
    aiBusy = false;
    aiResponseContent = undefined;
    aiResponseMessage = undefined;
    updateAiControls();
  }
}

function renderAiProposal(proposal) {
  const kindLabel = proposal.type === "file" ? proposal.filePath : proposal.kind;
  const { message } = appendAiMessage("assistant", `${t("aiProposal")}: ${kindLabel}\n${proposal.summary}`);
  const card = document.createElement("div");
  card.className = "ai-proposal";
  const preview = document.createElement("pre");
  preview.className = "ai-proposal-preview";
  const previewText = proposal.type === "file"
    ? `${proposal.contents}${proposal.truncated ? `\n\n${t("aiProposalTruncated")}` : ""}`
    : JSON.stringify(proposal.data, null, 2);
  preview.textContent = previewText.slice(0, 12000);
  const actions = document.createElement("div");
  actions.className = "ai-proposal-actions";
  const reject = document.createElement("button");
  reject.type = "button";
  reject.className = "sidebar-action";
  reject.textContent = t("aiReject");
  reject.addEventListener("click", () => rejectAiProposal(proposal.proposalId));
  const apply = document.createElement("button");
  apply.type = "button";
  apply.className = "sidebar-action ai-approve";
  apply.textContent = t("aiApply");
  apply.addEventListener("click", () => applyAiProposal(proposal, apply, reject));
  actions.append(reject, apply);
  card.append(preview, actions);
  message.append(card);
  aiProposalElements.set(proposal.proposalId, message);
  document.getElementById("ai-messages").scrollTop = document.getElementById("ai-messages").scrollHeight;
}

async function applyAiProposal(proposal, applyButton, rejectButton) {
  applyButton.disabled = true;
  rejectButton.disabled = true;
  try {
    if (proposal.type === "file") {
      if (activeFile() === proposal.filePath && !document.getElementById("unsaved-indicator").hidden) {
        throw new Error(language === "ru" ? "Сначала сохраните или отмените несохранённые изменения в редакторе." : "Save or discard the editor's unsaved changes first.");
      }
      const result = await window.snowfall.applyAiChange(proposal.proposalId);
      state.files[result.filePath] = result.contents;
      const segments = result.filePath.split("/");
      state.folders = [...new Set([...state.folders, ...segments.slice(0, -1).map((_, index) => segments.slice(0, index + 1).join("/"))])];
      if (activeFile() === result.filePath) await openFile(result.filePath);
      else renderTree();
      persist();
    } else {
      const normalized = normalizeAiWorkspaceProposal(proposal.kind, proposal.data);
      if (proposal.kind === "model") validateAiModelOperations(normalized.operations);
      await window.snowfall.resolveAiWorkspaceChange(proposal.proposalId);
      applyAiWorkspaceChange(proposal.kind, normalized);
    }
    aiProposalElements.get(proposal.proposalId)?.remove();
    aiProposalElements.delete(proposal.proposalId);
    appendAiMessage("tool", t("aiChanged"));
  } catch (error) {
    appendAiMessage("tool", `${t("aiAgentError")} ${error.message}`);
    applyButton.disabled = false;
    rejectButton.disabled = false;
  }
}

async function rejectAiProposal(proposalId) {
  try {
    await window.snowfall.rejectAiChange(proposalId);
    aiProposalElements.get(proposalId)?.remove();
    aiProposalElements.delete(proposalId);
  } catch (error) {
    appendAiMessage("tool", `${t("aiAgentError")} ${error.message}`);
  }
}

function applyAiWorkspaceChange(kind, change) {
  if (kind === "diagram") {
    const previousNodes = new Map(state.diagramNodes.map((node) => [node.id, node]));
    state.diagramNodes = change.nodes.map((node) => {
      const previousAttachment = previousNodes.get(node.id)?.attachment;
      return !node.attachment && previousAttachment?.type === "image" ? { ...node, attachment: previousAttachment } : node;
    });
    state.diagramLinks = change.links;
    persist();
    if (activeView === "diagram") renderView();
  } else if (kind === "drafting") {
    state.drafting = change;
    persist();
    if (activeView === "draw" && drawingMode === "draft") renderView();
  } else if (kind === "sketch") {
    drawingStrokes = change.strokes;
    state.drawing = null;
    persist();
    if (activeView === "draw" && drawingMode === "sketch") renderView();
  } else if (kind === "model") {
    applyAiModelOperations(change.operations);
    if (activeView === "3d") renderView();
    appendAiMessage("tool", language === "ru" ? "3D-сцена изменена в памяти. Сохраните модель через «Сохранить 3D-модель»." : "The 3D scene changed in memory. Save it with “Save 3D model”.");
  }
}

function applyAiModelOperations(operations) {
  validateAiModelOperations(operations);
  if (!modelRoot) {
    modelRoot = new THREE.Group();
    if (scene3d) scene3d.add(modelRoot);
  }
  const objects = new Map();
  modelRoot.traverse((object) => objects.set(object.uuid, object));
  for (const operation of operations) {
    if (operation.op === "add") {
      const mesh = createPrimitiveMesh(operation.type, operation.name || `${operation.type}-${modelRoot.children.length + 1}`, operation.color || "#d4b84a");
      mesh.position.fromArray(operation.position || [0, 0.6, 0]);
      mesh.rotation.fromArray(operation.rotation || [0, 0, 0]);
      mesh.scale.fromArray(operation.scale || [1, 1, 1]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      modelRoot.add(mesh);
      continue;
    }
    const object = objects.get(operation.id);
    if (operation.op === "remove") {
      if (selected3d === object) {
        deleteSelected3d();
        continue;
      }
      object.traverse((child) => {
        if (!child.isMesh) return;
        child.geometry.dispose();
        if (Array.isArray(child.material)) child.material.forEach((material) => material.dispose());
        else child.material.dispose();
      });
      object.parent?.remove(object);
      continue;
    }
    if (operation.name) object.name = operation.name;
    if (operation.position) object.position.fromArray(operation.position);
    if (operation.rotation) object.rotation.fromArray(operation.rotation);
    if (operation.scale) object.scale.fromArray(operation.scale);
    if (operation.color) {
      object.traverse((child) => {
        if (!child.isMesh) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => material.color?.set(operation.color));
      });
    }
  }
  update3dInspector(document.querySelector(".model-inspector"));
}

function validateAiModelOperations(operations) {
  const objects = new Set();
  modelRoot?.traverse((object) => objects.add(object.uuid));
  for (const operation of operations) {
    if (operation.op !== "add" && !objects.has(operation.id)) {
      throw new Error(`3D object ${operation.id} no longer exists.`);
    }
  }
}

function getAiWorkspaceSnapshot() {
  const snapshot = { activeView };
  const filePath = activeFile();
  if (filePath) snapshot.activeFile = { path: filePath, contents: editor.value.slice(0, 32000) };
  snapshot.diagram = {
    nodes: state.diagramNodes.slice(0, 50).map((node) => ({
      id: node.id,
      title: node.title,
      x: node.x,
      y: node.y,
      attachment: node.attachment?.type === "image" ? { type: "image", name: node.attachment.name } : node.attachment
    })),
    links: state.diagramLinks.slice(0, 200),
    truncated: state.diagramNodes.length > 50 || state.diagramLinks.length > 200
  };
  snapshot.drafting = { ...state.drafting, entities: state.drafting.entities.slice(0, 150), truncated: state.drafting.entities.length > 150 };
  let sketchPoints = 1000;
  snapshot.sketch = {
    strokes: drawingStrokes.slice(-40).map((stroke) => {
      const points = sketchPoints ? stroke.slice(-sketchPoints) : [];
      sketchPoints -= points.length;
      return points;
    }).filter((stroke) => stroke.length)
  };
  if (modelRoot) {
    const objects = [];
    modelRoot.traverse((object) => {
      if (!object.isMesh || objects.length >= 50) return;
      const material = Array.isArray(object.material) ? object.material[0] : object.material;
      objects.push({
        id: object.uuid,
        name: object.name,
        geometry: object.geometry.type,
        position: object.position.toArray(),
        rotation: object.rotation.toArray().slice(0, 3),
        scale: object.scale.toArray(),
        color: material?.color ? `#${material.color.getHexString()}` : undefined
      });
    });
    snapshot.model = { objects, truncated: objects.length >= 50 };
  } else snapshot.model = { objects: [] };
  return snapshot;
}

async function chooseAiModel() {
  if (!nativeApp) {
    appendAiMessage("tool", language === "ru" ? "Локальные GGUF-модели доступны в настольном приложении Electron." : "Local GGUF models are available in the Electron desktop app.");
    return;
  }
  const button = document.getElementById("ai-select-model");
  button.disabled = true;
  try {
    const result = await window.snowfall.selectAiModel();
    if (result.canceled) return;
    aiModelReady = true;
    document.getElementById("ai-model-status").textContent = result.modelName || t("aiModelLoaded");
    document.querySelector(".ai-status-dot").dataset.ready = "true";
    appendAiMessage("tool", t("aiModelHelp"));
  } catch (error) {
    appendAiMessage("tool", `${t("aiModelError")} ${error.message}`);
  } finally {
    button.disabled = false;
    updateAiControls();
  }
}

async function submitAiPrompt(event) {
  event.preventDefault();
  const input = document.getElementById("ai-input");
  const message = input.value.trim();
  if (!message || !aiModelReady || aiBusy) return;
  appendAiMessage("user", message);
  input.value = "";
  aiErrorReported = false;
  updateAiControls();
  try {
    await window.snowfall.promptAi(message, getAiWorkspaceSnapshot());
  } catch (error) {
    if (!aiErrorReported) appendAiMessage("tool", `${t("aiAgentError")} ${error.message}`);
    aiBusy = false;
    aiResponseContent = undefined;
    aiResponseMessage = undefined;
    updateAiControls();
  }
}

async function loadNativeProject(project) {
  if (!project) return;
  projectName = project.name;
  activeAsset = undefined;
  state.diagramNodes = [];
  state.diagramLinks = [];
  state.files = Object.fromEntries(project.files.map((filePath) => [filePath, ""]));
  state.folders = [...new Set([...(project.folders || []), ...project.files.flatMap((filePath) => {
    const segments = filePath.split("/");
    return segments.slice(0, -1).map((_, index) => segments.slice(0, index + 1).join("/"));
  })])];
  document.getElementById("window-project-name").textContent = project.name;
  document.getElementById("project-folder-name").textContent = project.name.toUpperCase();
  document.getElementById("settings-project-name").textContent = project.name;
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
  if (activePanel === "search") renderSearchResults(document.getElementById("search-input").value);
}

function showFileContextMenu(filePath, kind, event) {
  event.preventDefault();
  document.querySelector(".file-context-menu")?.remove();
  const menu = document.createElement("div");
  menu.className = "file-context-menu";
  menu.setAttribute("role", "menu");
  const actions = [
    { action: "open", label: t("contextOpen"), hidden: kind === "folder" },
    { action: "rename", label: t("contextRename") },
    { action: "copy", label: t("contextCopyPath") },
    { action: "reveal", label: t("contextReveal") },
    { action: "delete", label: t("contextDelete"), danger: true }
  ];
  for (const item of actions) {
    if (item.hidden) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.dataset.danger = String(Boolean(item.danger));
    button.setAttribute("role", "menuitem");
    button.addEventListener("click", async () => {
      menu.remove();
      await handleFileContextAction(item.action, filePath, kind);
    });
    menu.append(button);
  }
  document.body.append(menu);
  menu.style.left = `${Math.max(4, Math.min(event.clientX, window.innerWidth - menu.offsetWidth - 4))}px`;
  menu.style.top = `${Math.max(4, Math.min(event.clientY, window.innerHeight - menu.offsetHeight - 4))}px`;
  menu.addEventListener("pointerdown", (pointerEvent) => pointerEvent.stopPropagation());
  menu.querySelector("button")?.focus();
}

async function handleFileContextAction(action, filePath, kind) {
  if (action === "open") return openFile(filePath);
  if (action === "copy") {
    try {
      await navigator.clipboard.writeText(filePath);
      notify(t("saved"), "success");
    } catch (error) {
      notify(`${t("clipboardError")} ${error.message}`, "error");
    }
    return;
  }
  if (action === "reveal") {
    if (!nativeApp) return;
    try {
      await window.snowfall.revealPath(filePath);
    } catch (error) {
      notify(`${t("fileReadError")} ${error.message}`, "error");
    }
    return;
  }
  if (action === "rename") {
    const entered = await askText(t("renamePrompt"), filePath, t("contextRename"));
    if (!entered) return;
    const nextPath = normalizeProjectPath(entered);
    if (!nextPath) return notify(t("invalidPath"), "warning");
    if (nextPath === filePath) return;
    if (Object.hasOwn(state.files, nextPath) || state.folders.includes(nextPath)) return notify(t("fileExists"), "warning");
    if (kind === "file" && state.activeFile === filePath && !await confirmUnsavedChanges()) return;
    try {
      if (nativeApp) await window.snowfall.renameEntry(filePath, nextPath);
      const matches = (entry) => kind === "folder" ? entry === filePath || entry.startsWith(`${filePath}/`) : entry === filePath;
      const replacePath = (entry) => entry === filePath ? nextPath : `${nextPath}${entry.slice(filePath.length)}`;
      const nextFiles = {};
      for (const [entry, contents] of Object.entries(state.files)) nextFiles[matches(entry) ? replacePath(entry) : entry] = contents;
      state.files = nextFiles;
      state.folders = [...new Set(state.folders.map((entry) => matches(entry) ? replacePath(entry) : entry))];
      if (state.activeFile && matches(state.activeFile)) state.activeFile = replacePath(state.activeFile);
      if (activeAsset?.name && matches(activeAsset.name)) activeAsset.name = replacePath(activeAsset.name);
      if (state.activeFile) {
        const name = state.activeFile;
        const filename = name.split("/").at(-1);
        document.getElementById("active-tab-name").textContent = filename;
        document.getElementById("pane-file-name").textContent = filename;
        document.getElementById("breadcrumb-name").textContent = filename;
        document.querySelector(".breadcrumb > span:first-child").textContent = name.includes("/") ? name.slice(0, name.lastIndexOf("/")) : projectName;
        document.getElementById("code-editor").dataset.loadedFile = name;
      }
      persist();
      renderTree();
    } catch (error) {
      notify(`${t("fileCreateError")} ${error.message}`, "error");
    }
    return;
  }
  if (action === "delete") {
    if (!await askConfirm(t("deleteConfirm"))) return;
    if (kind === "file" && state.activeFile === filePath && !await confirmUnsavedChanges()) return;
    try {
      if (nativeApp) await window.snowfall.deleteEntry(filePath);
      const matches = (entry) => kind === "folder" ? entry === filePath || entry.startsWith(`${filePath}/`) : entry === filePath;
      state.files = Object.fromEntries(Object.entries(state.files).filter(([entry]) => !matches(entry)));
      state.folders = state.folders.filter((entry) => !matches(entry));
      if (state.activeFile && matches(state.activeFile)) {
        state.activeFile = undefined;
        document.getElementById("code-editor").value = "";
        delete document.getElementById("code-editor").dataset.loadedFile;
        setActiveTab("");
      }
      if (activeAsset?.name && matches(activeAsset.name)) {
        activeAsset = undefined;
        activeView = "code";
      }
      persist();
      renderTree();
      renderView();
    } catch (error) {
      notify(`${t("fileCreateError")} ${error.message}`, "error");
    }
  }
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
  if (name.startsWith("drawings/") && name.endsWith(".snowfall.json")) {
    if (state.activeFile && !await confirmUnsavedChanges()) return;
    try {
      const contents = nativeApp ? await window.snowfall.readFile(name) : state.files[name];
      state.drafting = normalizeDrawingDocument(JSON.parse(contents));
      state.activeFile = undefined;
      activeAsset = { name, type: "drafting" };
      drawingMode = "draft";
      setActiveTab(name);
      activeView = "draw";
      persist();
      renderView();
      renderTree();
    } catch (error) {
      notify(`${t("draftInvalid")} ${error.message}`, "error");
    }
    return;
  }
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
      const diagram = parseDiagram(contents);
      state.diagramNodes = diagram.nodes;
      state.diagramLinks = diagram.links;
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
  editor.setLanguage(name);
  editor.value = state.files[name];
  editor.setBreakpoints(state.breakpoints[name] || []);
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
  return ({
    c: "C", cc: "C++", cpp: "C++", css: "CSS", h: "C", hpp: "C++",
    html: "HTML", htm: "HTML", js: "JavaScript", jsx: "JavaScript (JSX)",
    json: "JSON", md: "Markdown", markdown: "Markdown", mjs: "JavaScript",
    py: "Python", ts: "TypeScript", tsx: "TypeScript (JSX)", svg: "SVG"
  })[extension] || "Plain Text";
}

function parseDiagram(contents) {
  const document = JSON.parse(contents);
  if (![1, 2].includes(document?.version) || !Array.isArray(document.nodes)) throw new Error(t("invalidDiagram"));
  const nodes = document.nodes.map((node) => {
    if (typeof node?.id !== "string" || typeof node.title !== "string" || !Number.isFinite(node.x) || !Number.isFinite(node.y)) {
      throw new Error(t("invalidDiagram"));
    }
    const attachment = node.attachment;
    if (attachment && !(
      attachment.type === "link" && typeof attachment.url === "string" && /^https?:\/\//i.test(attachment.url) ||
      attachment.type === "image" && typeof attachment.dataUrl === "string" && attachment.dataUrl.startsWith("data:image/")
    )) throw new Error(t("invalidDiagram"));
    return {
      id: node.id,
      title: node.title,
      x: Math.max(0, Math.min(90, node.x)),
      y: Math.max(0, Math.min(90, node.y)),
      ...(attachment ? { attachment } : {})
    };
  });
  const nodeIds = new Set(nodes.map((node) => node.id));
  const links = (document.links || []).map((link) => {
    if (typeof link?.id !== "string" || !nodeIds.has(link.from) || !nodeIds.has(link.to) || link.from === link.to) {
      throw new Error(t("invalidDiagram"));
    }
    return { id: link.id, from: link.from, to: link.to };
  });
  return { nodes, links };
}

function updateLineNumbers() {
  const lineNumbers = document.getElementById("line-numbers");
  if (!lineNumbers) return;
  const count = editor.value.split("\n").length;
  lineNumbers.textContent = Array.from({ length: count }, (_, i) => i + 1).join("\n");
}

function toggleBreakpoint(lineNumber) {
  const file = activeFile();
  if (!file) return;
  const lines = new Set(state.breakpoints[file] || []);
  if (lines.has(lineNumber)) lines.delete(lineNumber);
  else lines.add(lineNumber);
  state.breakpoints[file] = [...lines].sort((a, b) => a - b);
  editor.setBreakpoints(state.breakpoints[file]);
  persist();
  if (nativeApp && debugProcessId) window.snowfall.toggleBreakpoint(lineNumber).catch((error) => appendTerminalText(`${error.message}\n`, "error"));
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
  try {
    await saveActiveWithoutNotification();
    const result = nativeApp
      ? await window.snowfall.compileFile(name)
      : { output: `${validateSource(name, editor.value)} check passed.` };
    appendOutput(result.output || (extension === "json" ? t("jsonCheckOk") : t("compileOk")), "success");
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
  try {
    await saveActiveWithoutNotification();
  } catch (error) {
    appendOutput(`${t("fileSaveError")} ${error.message}`, "error");
    return;
  }
  if (nativeApp) {
    const extension = extensionOf(name);
    if (!["js", "mjs", "ts", "tsx", "py", "c", "cc", "cpp", "cxx"].includes(extension)) {
      appendOutput(t("unsupportedRun"), "warning");
      return;
    }
    openTerminal();
    appendTerminalText(`$ ${t("runAction")}: ${name}\n`, "command");
    try {
      const { id, output = "" } = await window.snowfall.runFile(name);
      if (output) appendTerminalText(`${output}\n`);
      if (trackProcess(id)) {
        activeProcessId = id;
        appendOutput(t("running"));
      }
    } catch (error) {
      appendTerminalText(`${error.message}\n`, "error");
      appendOutput(`${t("compileError")} ${error.message}`, "error");
    }
    return;
  }
  if (extensionOf(name) !== "js") {
    appendOutput(t("runtimeUnavailable"), "warning");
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

let activeDropdown;

function closeDropdownMenu() {
  if (!activeDropdown) return;
  activeDropdown.anchor.setAttribute("aria-expanded", "false");
  activeDropdown.menu.remove();
  activeDropdown = undefined;
}

function showDropdownMenu(anchor, title, actions) {
  if (activeDropdown?.anchor === anchor) {
    closeDropdownMenu();
    return;
  }
  closeDropdownMenu();
  const menu = document.createElement("div");
  menu.className = "dropdown-menu";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", title);
  for (const action of actions) {
    if (action.separator) {
      const separator = document.createElement("div");
      separator.className = "dropdown-separator";
      separator.setAttribute("role", "separator");
      menu.append(separator);
      continue;
    }
    const item = document.createElement("button");
    item.type = "button";
    item.className = "dropdown-menu-item";
    item.setAttribute("role", "menuitem");
    item.textContent = action.label;
    item.addEventListener("click", async () => {
      closeDropdownMenu();
      await action.run();
    });
    menu.append(item);
  }
  document.body.append(menu);
  const rect = anchor.getBoundingClientRect();
  menu.style.left = `${Math.max(4, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 4))}px`;
  menu.style.top = `${Math.min(rect.bottom + 5, window.innerHeight - menu.offsetHeight - 4)}px`;
  anchor.setAttribute("aria-expanded", "true");
  activeDropdown = { anchor, menu };
  menu.addEventListener("keydown", (event) => {
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    const index = items.indexOf(document.activeElement);
    if (event.key === "Escape") {
      closeDropdownMenu();
      anchor.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items.at(-1)?.focus();
    }
  });
  menu.querySelector('[role="menuitem"]')?.focus();
}

function showFileMenu(anchor) {
  showDropdownMenu(anchor, t("menuFile"), [
    { label: t("saveAction"), run: saveFile },
    { label: t("createFile"), run: newFile },
    { label: t("menuImport"), run: () => document.getElementById("import-file").click() },
    { label: t("openProject"), run: openProject },
    { label: t("menuClose"), run: closeActiveFile }
  ]);
}

function showEditMenu(anchor) {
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
  showDropdownMenu(anchor, t("menuEdit"), [
    { label: t("undoAction"), run: () => { editor.focus(); editor.undo(); } },
    { label: t("redoAction"), run: () => { editor.focus(); editor.redo(); } },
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

function showSelectionMenu(anchor) {
  const editor = document.getElementById("code-editor");
  showDropdownMenu(anchor, t("menuSelection"), [
    { label: t("selectAllAction"), run: () => { editor.focus(); editor.select(); } },
    { label: t("selectLineAction"), run: () => {
      const start = editor.value.lastIndexOf("\n", editor.selectionStart - 1) + 1;
      const end = editor.value.indexOf("\n", editor.selectionStart);
      editor.focus();
      editor.setSelectionRange(start, end === -1 ? editor.value.length : end);
    } }
  ]);
}

function showViewMenu(anchor) {
  showDropdownMenu(anchor, t("menuView"), [
    ["code", "viewCode"], ["3d", "view3d"], ["draw", "viewDraw"], ["diagram", "viewDiagram"], ["math", "viewMath"]
  ].map(([view, key]) => ({
    label: t(key),
    run: () => {
      activeView = view;
      renderView();
    }
  })));
}

function showGoMenu(anchor) {
  showDropdownMenu(anchor, t("menuGo"), [
    { label: t("goToLineAction"), run: goToLine },
    { label: t("panelSearch"), run: openSearch }
  ]);
}

function showRunMenu(anchor) {
  showDropdownMenu(anchor, t("menuRun"), [
    { label: t("checkAction"), run: compileJavaScript },
    { label: t("runAction"), run: runJavaScript },
    { label: t("debugStart"), run: startDebugging }
  ]);
}

function showTerminalMenu(anchor) {
  showDropdownMenu(anchor, t("menuTerminal"), [
    { label: t("terminalTab"), run: openTerminal },
    { label: t("outputTitle"), run: showOutput },
    { label: t("terminalClose"), run: () => { document.getElementById("terminal-panel").hidden = true; } }
  ]);
}

function showHelpMenu(anchor) {
  showDropdownMenu(anchor, t("menuHelp"), [
    { label: t("aboutAction"), run: showHelp }
  ]);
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

function openTerminal() {
  const panel = document.getElementById("terminal-panel");
  panel.hidden = false;
  setTerminalTab("terminal");
  document.getElementById("terminal-input").focus();
}

function appendTerminalText(text, kind = "") {
  const output = document.getElementById("terminal-output");
  const item = document.createElement("div");
  item.className = "terminal-stream";
  if (kind) item.dataset.kind = kind;
  item.textContent = text;
  output.append(item);
  while (output.childElementCount > 500) output.firstElementChild.remove();
  output.scrollTop = output.scrollHeight;
}

function setTerminalTab(tabName) {
  document.querySelectorAll("[data-terminal-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.terminalTab === tabName);
  });
  const input = document.getElementById("terminal-form");
  const output = document.getElementById("terminal-output");
  input.hidden = tabName !== "terminal";
  output.replaceChildren();
  if (tabName === "terminal") return;
  const entries = tabName === "problems"
    ? outputHistory.filter(({ kind }) => kind === "error" || kind === "warning")
    : outputHistory;
  if (!entries.length) {
    appendTerminalText(t("noOutput"));
    return;
  }
  entries.forEach(({ text, kind }) => appendTerminalText(text, kind));
}

function onProcessEvent(message) {
  if (message.stream === "exit") {
    if (!processIds.delete(message.id)) completedProcessIds.add(message.id);
    if (activeProcessId === message.id) activeProcessId = undefined;
    if (debugProcessId === message.id) {
      debugProcessId = undefined;
      document.getElementById("debug-controls").hidden = true;
    }
    if (message.code !== 0) appendTerminalText(`${t("processExit")} ${message.code ?? message.signal}\n`, "error");
    return;
  }
  appendTerminalText(message.data || "", message.stream === "stderr" || message.stream === "error" ? "stderr" : "");
}

function onDebugEvent(message) {
  if (message.type === "paused") {
    document.getElementById("debug-controls").hidden = false;
    editor.revealLine(message.line);
    appendTerminalText(`${t("debugPaused")}: ${message.file}:${message.line} · ${message.functionName}\n`, "warning");
    if (message.variables.length) {
      appendTerminalText(`${t("variables")}:\n${message.variables.map((item) => `  ${item.name} = ${item.value}`).join("\n")}\n`);
    }
  } else if (message.type === "started") {
    document.getElementById("debug-controls").hidden = false;
    appendTerminalText(`${t("debugStarted")}\n`, "success");
  } else if (message.type === "terminated" || message.type === "disconnected") {
    document.getElementById("debug-controls").hidden = true;
    if (message.type === "terminated") appendTerminalText(`${t("processExit")} ${message.code ?? message.signal}\n`);
  } else if (message.type === "error") {
    appendTerminalText(`${message.message}\n`, "error");
  }
}

async function submitTerminalCommand(command) {
  if (!command.trim()) return;
  terminalHistory.push(command);
  terminalHistoryIndex = terminalHistory.length;
  appendTerminalText(`$ ${command}\n`, "command");
  const input = document.getElementById("terminal-input");
  input.value = "";
  try {
    if (!nativeApp) throw new Error(t("runtimeUnavailable"));
    const result = await window.snowfall.runTerminal(command);
    if (result.output) appendTerminalText(result.output);
    if (result.cwd) {
      document.querySelector(".terminal-prompt").title = result.cwd;
    }
    if (result.id) {
      if (trackProcess(result.id)) activeProcessId = result.id;
    }
  } catch (error) {
    appendTerminalText(`${error.message}\n`, "error");
  }
}

function stopProcesses() {
  if (!nativeApp) return;
  for (const id of processIds) window.snowfall.stopProcess(id);
}

async function startDebugging() {
  if (!nativeApp) return notify(t("runtimeUnavailable"), "warning");
  const file = activeFile();
  if (!file) return notify(t("emptyEditor"), "warning");
  if (!["js", "mjs"].includes(extensionOf(file))) return notify(t("debugUnsupported"), "warning");
  try {
    await saveActiveWithoutNotification();
    openTerminal();
    appendTerminalText(`$ ${t("debugStart")}: ${file}\n`, "command");
    const { id } = await window.snowfall.startDebugger(file, state.breakpoints[file] || []);
    if (trackProcess(id)) {
      debugProcessId = id;
      activeProcessId = id;
    }
  } catch (error) {
    appendTerminalText(`${error.message}\n`, "error");
    notify(error.message, "error");
  }
}

async function runDebuggerAction(action) {
  try {
    await window.snowfall.debugCommand(action);
  } catch (error) {
    appendTerminalText(`${error.message}\n`, "error");
  }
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

function openSearch() {
  openSidebarPanel("search", { focusSearch: true });
}

function showExtensions() {
  openSidebarPanel("extensions");
}

function showSettings() {
  openSidebarPanel("settings");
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
  if (activeAsset?.type === "drafting") {
    renderDrawing(panel);
    return;
  }
  const image = document.createElement("img");
  image.className = "asset-preview";
  image.alt = "";
  image.draggable = false;
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(activeAsset.contents)}`;
  panel.append(image);
}

function render3d(panel) {
  const toolbar = document.createElement("div");
  toolbar.className = "model-toolbar";
  toolbar.append(
    makeIconButton(t("addCube"), "◧", () => addPrimitive("cube")),
    makeIconButton(t("addSphere"), "●", () => addPrimitive("sphere")),
    makeIconButton(t("addPyramid"), "△", () => addPrimitive("pyramid")),
    makeIconButton(t("modelDuplicate"), "⧉", duplicateSelected3d),
    makeIconButton(t("modelDelete"), "⌫", deleteSelected3d),
    makeIconButton(t("modelMove"), "↔", () => setTransformMode("translate")),
    makeIconButton(t("modelRotate"), "⟳", () => setTransformMode("rotate")),
    makeIconButton(t("modelScale"), "↗", () => setTransformMode("scale")),
    makeIconButton(t("importModelTitle"), "↥", () => document.getElementById("import-model").click()),
    makeIconButton(t("saveModelTitle"), "↓", saveModel)
  );
  const inspector = document.createElement("aside");
  inspector.className = "model-inspector";
  inspector.innerHTML = `<h2>${t("modelProperties")}</h2><label>${t("modelObject")}<input class="model-object-name" type="text" maxlength="60"></label><label>${t("modelColor")}<input class="model-object-color" type="color" value="#b7b7b1"></label><div class="model-vector-fields">${["x", "y", "z"].map((axis) => `<label>${axis.toUpperCase()}<input type="number" step="0.1" data-model-axis="${axis}"></label>`).join("")}</div><div class="model-vector-fields model-scale-fields">${["x", "y", "z"].map((axis) => `<label>${t("modelScale")} ${axis.toUpperCase()}<input type="number" min="0.05" step="0.1" data-model-scale="${axis}"></label>`).join("")}</div><p class="model-inspector-hint">${t("modelHint")}</p>`;
  const stage = document.createElement("div");
  stage.className = "scene-stage webgl-stage";
  const canvas = document.createElement("canvas");
  canvas.className = "workspace-canvas";
  canvas.setAttribute("aria-label", t("modelCanvasTitle"));
  canvas.tabIndex = 0;
  stage.append(canvas, inspector);
  panel.append(toolbar, stage);
  initialize3d(canvas);
  update3dInspector(inspector);
  inspector.querySelector(".model-object-name").addEventListener("change", (event) => {
    if (selected3d) selected3d.name = event.currentTarget.value.trim() || selected3d.name;
  });
  inspector.querySelector(".model-object-color").addEventListener("input", (event) => {
    if (!selected3d) return;
    selected3d.traverse((object) => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.color?.set(event.currentTarget.value));
    });
  });
  inspector.querySelectorAll("[data-model-axis]").forEach((input) => input.addEventListener("change", () => {
    if (selected3d) selected3d.position[input.dataset.modelAxis] = Number(input.value) || 0;
  }));
  inspector.querySelectorAll("[data-model-scale]").forEach((input) => input.addEventListener("change", () => {
    if (selected3d) selected3d.scale[input.dataset.modelScale] = Math.max(0.05, Number(input.value) || 1);
  }));
  canvas.addEventListener("pointerdown", (event) => {
    canvas._snowfallPointerStart = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointerup", (event) => {
    const start = canvas._snowfallPointerStart;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4 || transformControls3d?.dragging) return;
    select3dObject(event, canvas, inspector);
  });
  canvas.addEventListener("keydown", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
      event.preventDefault();
      duplicateSelected3d();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      deleteSelected3d();
    } else if (["g", "r", "s"].includes(event.key.toLowerCase())) {
      setTransformMode(({ g: "translate", r: "rotate", s: "scale" })[event.key.toLowerCase()]);
    }
  });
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
    if (!modelRoot) modelRoot = new THREE.Group();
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
  transformControls3d = new TransformControls(camera3d, canvas);
  transformControls3d.setMode("translate");
  if (selected3d) transformControls3d.attach(selected3d);
  transformControls3d.addEventListener("dragging-changed", (event) => {
    if (controls3d) controls3d.enabled = !event.value;
  });
  scene3d.add(transformControls3d.getHelper());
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
    selectionHelper3d?.update();
    renderer3d.render(scene3d, camera3d);
  });
}

function dispose3d() {
  if (!renderer3d) return;
  renderer3d.setAnimationLoop(null);
  controls3d?.dispose();
  if (transformControls3d) {
    scene3d?.remove(transformControls3d.getHelper());
    transformControls3d.dispose();
  }
  selectionHelper3d?.geometry.dispose();
  selectionHelper3d?.material.dispose();
  selectionHelper3d = undefined;
  renderer3d.domElement._snowfallResizeObserver?.disconnect();
  renderer3d.dispose();
  renderer3d = undefined;
  camera3d = undefined;
  controls3d = undefined;
  transformControls3d = undefined;
}

function createPrimitiveMesh(type, name, color = "#b7b7b1") {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.08 });
  let geometry;
  if (type === "sphere") geometry = new THREE.SphereGeometry(0.7, 48, 32);
  else if (type === "pyramid") geometry = new THREE.ConeGeometry(0.8, 1.35, 4, 1);
  else if (type === "cube") geometry = new THREE.BoxGeometry(1.2, 1.2, 1.2);
  else geometry = new THREE.BoxGeometry(1.2, 1.2, 1.2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addPrimitive(type) {
  if (!modelRoot) modelRoot = new THREE.Group();
  const index = modelRoot.children.length;
  const mesh = createPrimitiveMesh(type, `${type}-${index + 1}`);
  mesh.position.set((index % 4) * 1.7 - 2.55, type === "sphere" ? 0.72 : 0.62, Math.floor(index / 4) * 1.7 - 0.85);
  if (type === "pyramid") mesh.rotation.y = Math.PI / 4;
  modelRoot.add(mesh);
  selected3d = mesh;
  if (transformControls3d) transformControls3d.attach(mesh);
  update3dInspector(document.querySelector(".model-inspector"));
}

function update3dInspector(inspector) {
  if (!inspector) return;
  const active = Boolean(selected3d);
  inspector.classList.toggle("has-selection", active);
  const name = inspector.querySelector(".model-object-name");
  name.value = selected3d?.name || "";
  name.disabled = !active;
  const color = inspector.querySelector(".model-object-color");
  color.disabled = !active;
  if (selected3d) {
    let material;
    selected3d.traverse((object) => {
      if (object.isMesh && !material) material = Array.isArray(object.material) ? object.material[0] : object.material;
    });
    if (material?.color) color.value = `#${material.color.getHexString()}`;
  }
  inspector.querySelectorAll("[data-model-axis]").forEach((input) => {
    input.disabled = !active;
    input.value = selected3d ? selected3d.position[input.dataset.modelAxis].toFixed(2) : "";
  });
  inspector.querySelectorAll("[data-model-scale]").forEach((input) => {
    input.disabled = !active;
    input.value = selected3d ? selected3d.scale[input.dataset.modelScale].toFixed(2) : "";
  });
}

function setTransformMode(mode) {
  if (!transformControls3d) return;
  transformControls3d.setMode(mode);
  if (selected3d) transformControls3d.attach(selected3d);
}

function select3dObject(event, canvas, inspector) {
  if (!camera3d || !modelRoot || !transformControls3d) return;
  const bounds = canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1
  );
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(pointer, camera3d);
  const [hit] = raycaster.intersectObjects(modelRoot.children, true);
  selected3d = hit?.object?.isMesh ? hit.object : undefined;
  transformControls3d.detach();
  selectionHelper3d?.geometry.dispose();
  selectionHelper3d?.material.dispose();
  if (selectionHelper3d) scene3d.remove(selectionHelper3d);
  selectionHelper3d = undefined;
  if (selected3d) {
    transformControls3d.attach(selected3d);
    selectionHelper3d = new THREE.BoxHelper(selected3d, "#70706c");
    scene3d.add(selectionHelper3d);
  }
  update3dInspector(inspector);
}

function duplicateSelected3d() {
  if (!selected3d || !modelRoot) return;
  const duplicate = selected3d.clone(true);
  duplicate.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry = object.geometry.clone();
    object.material = Array.isArray(object.material)
      ? object.material.map((material) => material.clone())
      : object.material.clone();
  });
  duplicate.position.x += 1.25;
  duplicate.name = `${selected3d.name}-copy`;
  (selected3d.parent || modelRoot).add(duplicate);
  selected3d = duplicate;
  transformControls3d?.attach(duplicate);
  update3dInspector(document.querySelector(".model-inspector"));
}

function deleteSelected3d() {
  if (!selected3d) return;
  transformControls3d?.detach();
  selectionHelper3d?.geometry.dispose();
  selectionHelper3d?.material.dispose();
  if (selectionHelper3d) scene3d?.remove(selectionHelper3d);
  selectionHelper3d = undefined;
  selected3d.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
    else object.material.dispose();
  });
  selected3d.parent?.remove(selected3d);
  selected3d = undefined;
  update3dInspector(document.querySelector(".model-inspector"));
}

function clearModelRoot() {
  if (!modelRoot) return;
  if (selected3d) transformControls3d?.detach();
  selected3d = undefined;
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
  const modeBar = document.createElement("div");
  modeBar.className = "drawing-mode-bar";
  const host = document.createElement("div");
  host.className = "drawing-mode-host";
  for (const [mode, label] of [["draft", "draftGOSTMode"], ["sketch", "draftSketchMode"]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `drawing-mode-tab${drawingMode === mode ? " active" : ""}`;
    button.textContent = t(label);
    button.setAttribute("aria-pressed", String(drawingMode === mode));
    button.addEventListener("click", () => {
      drawingMode = mode;
      renderView();
    });
    modeBar.append(button);
  }
  panel.append(modeBar, host);
  if (drawingMode === "draft") {
    createDraftingWorkspace(host, {
      document: state.drafting || createDrawingDocument(),
      translate: t,
      onChange: (drafting) => {
        state.drafting = drafting;
        persist();
      },
      onEditTitleBlock: editDraftTitleBlock,
      onExport: exportDraftingFile
    });
    return;
  }
  renderSketch(host);
}

function renderSketch(panel) {
  const toolbar = document.createElement("div");
  toolbar.className = "workspace-tools";
  const canvas = document.createElement("canvas");
  canvas.className = "workspace-canvas sketch-canvas";
  canvas.width = 1200;
  canvas.height = 600;
  canvas.setAttribute("aria-label", t("drawCanvasTitle"));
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
  panel.append(toolbar, canvas);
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

function editDraftTitleBlock(current, save) {
  const fields = [
    ["designation", "draftDesignation"],
    ["title", "draftTitle"],
    ["organization", "draftOrganization"],
    ["developer", "draftDeveloper"],
    ["checker", "draftChecker"],
    ["controller", "draftController"],
    ["approver", "draftApprover"],
    ["date", "draftDate"],
    ["sheet", "draftSheet"],
    ["sheets", "draftSheets"]
  ];
  const form = document.createElement("div");
  form.className = "draft-title-fields";
  const inputs = {};
  for (const [key, labelKey] of fields) {
    const label = document.createElement("label");
    label.textContent = t(labelKey);
    const input = document.createElement("input");
    input.className = "dialog-input";
    input.value = current[key] || "";
    input.maxLength = key === "title" ? 120 : 60;
    label.append(input);
    form.append(label);
    inputs[key] = input;
  }
  showDialog(t("draftTitleBlockEditor"), form, [{
    label: t("saveAction"),
    run: () => save(Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value.trim()])))
  }]);
  inputs.title.focus();
}

async function exportDraftingFile(kind, contents) {
  if (kind === "text") {
    return askText(t("draftTextPrompt"), "", t("saveAction"));
  }
  if (!["svg", "dxf", "save"].includes(kind)) return;
  const enteredName = await askText(t("draftNamePrompt"), `drawing-${Date.now()}`, t("saveAction"));
  if (!enteredName) return;
  const filename = normalizeProjectPath(enteredName);
  if (!filename || filename.includes("/") || /[<>:"|?*]/.test(filename)) {
    notify(t("invalidPath"), "warning");
    return;
  }
  const extension = kind === "dxf" ? "dxf" : "svg";
  const filePath = `drawings/${filename}.${extension}`;
  if (nativeApp) {
    const sourcePath = `drawings/${filename}.snowfall.json`;
    const paths = kind === "save" ? [filePath, sourcePath] : [filePath];
    if (paths.some((path) => Object.hasOwn(state.files, path)) && !await askConfirm(t("replaceFile"))) return;
    try {
      await window.snowfall.saveFile(filePath, contents);
      state.files[filePath] = contents;
      if (kind === "save") {
        const source = JSON.stringify(state.drafting, null, 2);
        await window.snowfall.saveFile(sourcePath, source);
        state.files[sourcePath] = source;
      }
      state.folders = [...new Set([...state.folders, "drawings"])];
      persist();
      renderTree();
      notify(kind === "save" ? t("draftSaved") : t("draftExported"), "success");
    } catch (error) {
      notify(`${t("drawingSaveError")} ${error.message}`, "error");
    }
    return;
  }
  downloadFile(`${filename}.${extension}`, new Blob([contents], { type: extension === "dxf" ? "application/dxf" : "image/svg+xml" }));
  if (kind === "save") {
    downloadFile(`${filename}.snowfall.json`, new Blob([JSON.stringify(state.drafting, null, 2)], { type: "application/json" }));
  }
  notify(t("draftExported"), "success");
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
    const newNode = {
      id: `${Date.now()}-${index}`,
      title: name,
      x: 8 + (index % 3) * 29,
      y: 12 + Math.floor(index / 3) * 24
    };
    state.diagramNodes.push(newNode);
    selectedDiagramNodeId = newNode.id;
    persist();
    renderView();
  });
  const clear = makeIconButton(t("clearCanvas"), "⌫", async () => {
    if (!state.diagramNodes.length || !await askConfirm(t("clearDiagramConfirm"))) return;
    state.diagramNodes = [];
    state.diagramLinks = [];
    selectedDiagramNodeId = undefined;
    persist();
    renderView();
  });
  const connect = makeIconButton(t("diagramConnect"), "↗", () => {
    diagramLinkMode = true;
    diagramLinkStart = undefined;
    notify(t("diagramConnectStart"));
  });
  toolbar.append(
    addNode,
    connect,
    makeIconButton(t("diagramImage"), "▧", attachDiagramImage),
    makeIconButton(t("diagramLink"), "↗", attachDiagramLink),
    makeIconButton(t("diagramRemoveAttachment"), "×", removeDiagramAttachment),
    makeIconButton(t("saveDiagram"), "↓", saveDiagram),
    clear
  );
  const connections = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  connections.classList.add("diagram-connections");
  connections.setAttribute("viewBox", "0 0 100 100");
  connections.setAttribute("preserveAspectRatio", "none");
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = `<marker id="diagram-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#777"/></marker>`;
  connections.append(defs);
  for (const link of state.diagramLinks) {
    const from = state.diagramNodes.find((node) => node.id === link.from);
    const to = state.diagramNodes.find((node) => node.id === link.to);
    if (!from || !to) continue;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.classList.add("diagram-connection");
    line.dataset.linkId = link.id;
    line.setAttribute("x1", String(from.x + 5));
    line.setAttribute("y1", String(from.y + 5));
    line.setAttribute("x2", String(to.x + 5));
    line.setAttribute("y2", String(to.y + 5));
    line.setAttribute("marker-end", "url(#diagram-arrow)");
    line.setAttribute("stroke", "#777");
    line.setAttribute("stroke-width", "0.35");
    line.addEventListener("contextmenu", async (event) => {
      event.preventDefault();
      if (!await askConfirm(t("deleteNode"))) return;
      state.diagramLinks = state.diagramLinks.filter((entry) => entry.id !== link.id);
      persist();
      renderView();
    });
    connections.append(line);
  }
  board.append(connections);
  state.diagramNodes.forEach((data) => board.append(makeNode(data)));
  panel.append(toolbar, board);
}

function getSelectedDiagramNode() {
  return state.diagramNodes.find((node) => node.id === selectedDiagramNodeId);
}

function attachDiagramImage() {
  const node = getSelectedDiagramNode();
  if (!node) return notify(t("diagramSelectNode"), "warning");
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/png,image/jpeg,image/gif,image/webp,image/svg+xml";
  input.addEventListener("change", () => {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 1024 * 1024) return notify(t("diagramImageTooLarge"), "warning");
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string" || !reader.result.startsWith("data:image/")) return;
      node.attachment = { type: "image", name: file.name, dataUrl: reader.result };
      persist();
      renderView();
    });
    reader.addEventListener("error", () => notify(t("fileReadError"), "error"));
    reader.readAsDataURL(file);
  });
  input.click();
}

async function attachDiagramLink() {
  const node = getSelectedDiagramNode();
  if (!node) return notify(t("diagramSelectNode"), "warning");
  const value = await askText(t("diagramLink"), node.attachment?.type === "link" ? node.attachment.url : "https://", t("saveAction"));
  if (!value) return;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error(t("diagramInvalidLink"));
    node.attachment = { type: "link", url: url.href };
    persist();
    renderView();
  } catch (error) {
    notify(error.message || t("diagramInvalidLink"), "error");
  }
}

function removeDiagramAttachment() {
  const node = getSelectedDiagramNode();
  if (!node) return notify(t("diagramSelectNode"), "warning");
  if (!node.attachment) return;
  delete node.attachment;
  persist();
  renderView();
}

function makeNode(data) {
  const node = document.createElement("button");
  node.className = "diagram-node";
  node.type = "button";
  node.title = data.title;
  node.setAttribute("aria-label", `${t("editNode")}: ${data.title}`);
  node.classList.toggle("selected", selectedDiagramNodeId === data.id);
  const label = document.createElement("span");
  label.className = "diagram-node-label";
  label.textContent = data.title;
  node.append(label);
  if (data.attachment?.type === "image") {
    const image = document.createElement("img");
    image.className = "diagram-node-attachment";
    image.src = data.attachment.dataUrl;
    image.alt = data.attachment.name || t("diagramImage");
    node.append(image);
  } else if (data.attachment?.type === "link") {
    const linkLabel = document.createElement("span");
    linkLabel.className = "diagram-node-attachment";
    linkLabel.textContent = data.attachment.url;
    linkLabel.title = data.attachment.url;
    linkLabel.addEventListener("click", async (event) => {
      event.stopPropagation();
      try {
        if (nativeApp) await window.snowfall.openExternal(data.attachment.url);
        else window.open(data.attachment.url, "_blank", "noopener,noreferrer");
      } catch (error) {
        notify(`${t("diagramInvalidLink")} ${error.message}`, "error");
      }
    });
    node.append(linkLabel);
  }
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
    selectedDiagramNodeId = data.id;
    if (diagramLinkMode) {
      if (!diagramLinkStart) {
        diagramLinkStart = data.id;
        notify(t("diagramConnectFinish"));
        return;
      }
      if (diagramLinkStart === data.id) return;
      const alreadyConnected = state.diagramLinks.some((link) => link.from === diagramLinkStart && link.to === data.id);
      if (!alreadyConnected) {
        state.diagramLinks.push({ id: `link-${Date.now()}-${state.diagramLinks.length}`, from: diagramLinkStart, to: data.id });
      }
      diagramLinkMode = false;
      diagramLinkStart = undefined;
      persist();
      renderView();
      return;
    }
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
          state.diagramLinks = state.diagramLinks.filter((link) => link.from !== data.id && link.to !== data.id);
          if (selectedDiagramNodeId === data.id) selectedDiagramNodeId = undefined;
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
  const contents = JSON.stringify({ version: 2, nodes: state.diagramNodes, links: state.diagramLinks }, null, 2);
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

document.getElementById("code-editor").addEventListener("input", () => {
  document.getElementById("unsaved-indicator").hidden = false;
  const textBeforeCursor = editor.value.slice(0, editor.selectionStart);
  const line = textBeforeCursor.split("\n");
  document.getElementById("cursor-position").textContent = language === "ru" ? `Строка ${line.length}, столбец ${line.at(-1).length + 1}` : `Ln ${line.length}, Col ${line.at(-1).length + 1}`;
});
document.getElementById("code-editor").addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); saveFile(); }
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); runJavaScript(); }
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "j") {
    event.preventDefault();
    openTerminal();
  }
  if (event.key === "F5") {
    event.preventDefault();
    runJavaScript();
  }
  if (event.key === "F6") {
    event.preventDefault();
    stopProcesses();
  }
  if (event.key === "F9") {
    event.preventDefault();
    const position = editor.editorView.state.selection.main.head;
    toggleBreakpoint(editor.editorView.state.doc.lineAt(position).number);
  }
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
document.getElementById("file-tree").addEventListener("contextmenu", (event) => {
  const file = event.target.closest("[data-file]");
  const folder = event.target.closest("[data-directory]");
  if (file) showFileContextMenu(file.dataset.file, "file", event);
  else if (folder) showFileContextMenu(folder.dataset.directory, "folder", event);
});
document.addEventListener("pointerdown", (event) => {
  if (!event.target.closest(".file-context-menu")) document.querySelector(".file-context-menu")?.remove();
  if (activeDropdown && !activeDropdown.menu.contains(event.target) &&
      event.target !== activeDropdown.anchor && !event.target.closest(".menu-bar [data-menu]")) closeDropdownMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    document.querySelector(".file-context-menu")?.remove();
    closeDropdownMenu();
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
document.getElementById("settings-language-toggle").addEventListener("click", toggleLanguage);
document.getElementById("settings-open-project").addEventListener("click", openProject);
document.getElementById("search-input").addEventListener("input", (event) => renderSearchResults(event.currentTarget.value));
document.querySelectorAll("[data-theme-choice]").forEach((button) => {
  button.addEventListener("click", () => {
    activeTheme = button.dataset.themeChoice;
    state.theme = activeTheme;
    applyTheme();
    persist();
  });
});
document.querySelectorAll(".view-tab").forEach((tab) => tab.addEventListener("click", () => {
  activeView = tab.dataset.view;
  renderView();
}));
document.querySelectorAll(".activity-button[data-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    const sidebar = document.getElementById("sidebar");
    if (activePanel === button.dataset.panel && !sidebar.hidden) {
      sidebar.hidden = true;
      button.classList.remove("active");
      return;
    }
    openSidebarPanel(button.dataset.panel, { focusSearch: button.dataset.panel === "search" });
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
      go: showGoMenu,
      run: showRunMenu,
      terminal: showTerminalMenu,
      help: showHelpMenu
    };
    actions[button.dataset.menu]?.(button);
  });
});
document.getElementById("terminal-form").addEventListener("submit", (event) => {
  event.preventDefault();
  submitTerminalCommand(document.getElementById("terminal-input").value);
});
document.getElementById("terminal-input").addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    terminalHistoryIndex = Math.max(0, terminalHistoryIndex - 1);
    event.currentTarget.value = terminalHistory[terminalHistoryIndex] || "";
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    terminalHistoryIndex = Math.min(terminalHistory.length, terminalHistoryIndex + 1);
    event.currentTarget.value = terminalHistory[terminalHistoryIndex] || "";
  }
});
document.getElementById("terminal-clear").addEventListener("click", () => {
  document.getElementById("terminal-output").replaceChildren();
});
document.getElementById("terminal-stop").addEventListener("click", stopProcesses);
document.getElementById("terminal-close").addEventListener("click", () => {
  document.getElementById("terminal-panel").hidden = true;
});
document.getElementById("ai-select-model").addEventListener("click", chooseAiModel);
document.getElementById("ai-chat-form").addEventListener("submit", submitAiPrompt);
document.getElementById("ai-input").addEventListener("input", updateAiControls);
document.getElementById("ai-input").addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    document.getElementById("ai-chat-form").requestSubmit();
  }
});
document.getElementById("ai-stop").addEventListener("click", async () => {
  try {
    await window.snowfall.stopAi();
  } catch (error) {
    appendAiMessage("tool", `${t("aiAgentError")} ${error.message}`);
  }
});
document.getElementById("debug-file").addEventListener("click", startDebugging);
document.querySelectorAll("[data-debug-action]").forEach((button) => {
  button.addEventListener("click", () => runDebuggerAction(button.dataset.debugAction));
});
document.querySelectorAll("[data-terminal-tab]").forEach((button) => {
  button.addEventListener("click", () => setTerminalTab(button.dataset.terminalTab));
});
if (nativeApp) {
  window.snowfall.onProcessEvent(onProcessEvent);
  window.snowfall.onDebugEvent(onDebugEvent);
  window.snowfall.onAiEvent(handleAiEvent);
}
appendAiMessage("tool", t("aiWelcome"));
updateAiControls();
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

if (!nativeApp) {
  state.activeFile = state.activeFile || "src/main.js";
  openFile(activeFile());
}
applyLanguage();
if (nativeApp) {
  window.snowfall.getProject()
    .then(loadNativeProject)
    .catch((error) => notify(`${t("projectOpenError")} ${error.message}`));
}
