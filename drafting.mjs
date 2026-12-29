const FORMAT_DIMENSIONS = Object.freeze({
  A0: [841, 1189],
  A1: [594, 841],
  A2: [420, 594],
  A3: [297, 420],
  A4: [210, 297]
});

const LAYER_DEFINITIONS = Object.freeze([
  { id: "object", name: "Контур", color: "#171717", width: 0.5, dash: "" },
  { id: "thin", name: "Тонкие линии", color: "#171717", width: 0.25, dash: "" },
  { id: "center", name: "Осевые", color: "#555", width: 0.25, dash: "10 2 2 2" },
  { id: "hidden", name: "Невидимый контур", color: "#555", width: 0.25, dash: "5 2" },
  { id: "dimension", name: "Размеры", color: "#171717", width: 0.25, dash: "" },
  { id: "construction", name: "Построения", color: "#999", width: 0.18, dash: "2 2" }
]);

const TOOLS = [
  ["select", "↖"],
  ["line", "╱"],
  ["polyline", "⌁"],
  ["rectangle", "▱"],
  ["circle", "◯"],
  ["arc", "⌒"],
  ["dimension", "↔"],
  ["centerline", "┄"],
  ["text", "T"],
  ["erase", "⌫"]
];

const SCALE_OPTIONS = [1, 2, 2.5, 4, 5, 10, 20, 25, 50, 100];
const GRID_MM = 5;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeXml(value) {
  return String(value ?? "").replace(/[<>&'"]/g, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    "\"": "&quot;"
  })[character]);
}

function layerFor(document, id) {
  return document.layers.find((layer) => layer.id === id) || document.layers[0];
}

export function createDrawingDocument() {
  return {
    version: 1,
    format: "A4",
    orientation: "portrait",
    scale: 1,
    titleBlock: {
      designation: "CS.000.000",
      title: "Наименование детали",
      organization: "Comrade Snowfall",
      developer: "",
      checker: "",
      controller: "",
      approver: "",
      date: new Date().toISOString().slice(0, 10),
      sheet: "1",
      sheets: "1"
    },
    layers: LAYER_DEFINITIONS.map((layer) => ({ ...layer, visible: true })),
    entities: []
  };
}

export function sheetDimensions(document) {
  const [shortSide, longSide] = FORMAT_DIMENSIONS[document.format] || FORMAT_DIMENSIONS.A4;
  return document.orientation === "landscape" && document.format !== "A4"
    ? [longSide, shortSide]
    : [shortSide, longSide];
}

export function normalizeDrawingDocument(input) {
  if (!input || input.version !== 1 || !Array.isArray(input.entities)) {
    throw new Error("Unsupported or damaged Snowfall drawing.");
  }
  const document = createDrawingDocument();
  document.format = FORMAT_DIMENSIONS[input.format] ? input.format : "A4";
  document.orientation = input.orientation === "landscape" && document.format !== "A4" ? "landscape" : "portrait";
  document.scale = SCALE_OPTIONS.includes(input.scale) ? input.scale : 1;
  document.titleBlock = { ...document.titleBlock, ...(input.titleBlock || {}) };
  const layerVisibility = new Map((input.layers || []).map((layer) => [layer.id, layer.visible !== false]));
  document.layers = LAYER_DEFINITIONS.map((layer) => ({ ...layer, visible: layerVisibility.get(layer.id) ?? true }));
  document.entities = input.entities.map((entity) => {
    if (!entity || typeof entity.id !== "string" || typeof entity.type !== "string") {
      throw new Error("The drawing contains an invalid entity.");
    }
    if (!["line", "centerline", "rectangle", "circle", "arc", "polyline", "dimension", "text"].includes(entity.type)) {
      throw new Error("The drawing contains an unsupported entity.");
    }
    const numericKeys = ["x", "y", "x1", "y1", "x2", "y2", "r", "startAngle", "endAngle", "offset"];
    for (const key of numericKeys) {
      if (entity[key] !== undefined && !Number.isFinite(entity[key])) {
        throw new Error("The drawing contains a non-finite coordinate.");
      }
    }
    if (entity.type === "text" && typeof entity.text !== "string") {
      throw new Error("The drawing contains invalid text.");
    }
    if (entity.type === "polyline" && (!Array.isArray(entity.points) || entity.points.length < 2 ||
        entity.points.some((point) => !Number.isFinite(point?.x) || !Number.isFinite(point?.y)))) {
      throw new Error("The drawing contains an invalid polyline.");
    }
    if (["line", "centerline", "rectangle", "dimension"].includes(entity.type) &&
        !["x1", "y1", "x2", "y2"].every((key) => Number.isFinite(entity[key]))) {
      throw new Error("The drawing contains incomplete coordinates.");
    }
    if (["circle", "arc"].includes(entity.type) &&
        (!Number.isFinite(entity.x) || !Number.isFinite(entity.y) || !(entity.r > 0))) {
      throw new Error("The drawing contains an invalid radius.");
    }
    if (entity.type === "arc" && (!Number.isFinite(entity.startAngle) || !Number.isFinite(entity.endAngle))) {
      throw new Error("The drawing contains invalid arc angles.");
    }
    return { ...entity };
  });
  return document;
}

function entitySvg(entity, document) {
  const layer = layerFor(document, entity.layer);
  const common = `fill="none" stroke="${escapeXml(layer.color)}" stroke-width="${layer.width}"${layer.dash ? ` stroke-dasharray="${layer.dash}"` : ""}`;
  if (entity.type === "line" || entity.type === "centerline") {
    return `<line x1="${entity.x1}" y1="${entity.y1}" x2="${entity.x2}" y2="${entity.y2}" ${common}/>`;
  }
  if (entity.type === "rectangle") {
    const x = Math.min(entity.x1, entity.x2);
    const y = Math.min(entity.y1, entity.y2);
    return `<rect x="${x}" y="${y}" width="${Math.abs(entity.x2 - entity.x1)}" height="${Math.abs(entity.y2 - entity.y1)}" ${common}/>`;
  }
  if (entity.type === "circle") {
    return `<circle cx="${entity.x}" cy="${entity.y}" r="${entity.r}" ${common}/>`;
  }
  if (entity.type === "arc") {
    const startX = entity.x + entity.r * Math.cos(entity.startAngle);
    const startY = entity.y + entity.r * Math.sin(entity.startAngle);
    const endX = entity.x + entity.r * Math.cos(entity.endAngle);
    const endY = entity.y + entity.r * Math.sin(entity.endAngle);
    const sweep = (entity.endAngle - entity.startAngle + Math.PI * 2) % (Math.PI * 2);
    const largeArc = sweep > Math.PI ? 1 : 0;
    return `<path d="M ${startX} ${startY} A ${entity.r} ${entity.r} 0 ${largeArc} 1 ${endX} ${endY}" ${common}/>`;
  }
  if (entity.type === "polyline") {
    return `<polyline points="${entity.points.map((point) => `${point.x},${point.y}`).join(" ")}" ${common}/>`;
  }
  if (entity.type === "dimension") {
    const dx = entity.x2 - entity.x1;
    const dy = entity.y2 - entity.y1;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const offset = entity.offset || 10;
    const x1 = entity.x1 + nx * offset;
    const y1 = entity.y1 + ny * offset;
    const x2 = entity.x2 + nx * offset;
    const y2 = entity.y2 + ny * offset;
    const extension = 2;
    const textX = (x1 + x2) / 2;
    const textY = (y1 + y2) / 2 - 1.5;
    const value = (length * document.scale).toFixed(1).replace(/\.0$/, "");
    const rotation = Math.atan2(dy, dx) * 180 / Math.PI;
    const normalizedRotation = rotation > 90 || rotation < -90 ? rotation + 180 : rotation;
    return `<g ${common}>
      <line x1="${entity.x1 - nx * extension}" y1="${entity.y1 - ny * extension}" x2="${x1 + nx * extension}" y2="${y1 + ny * extension}"/>
      <line x1="${entity.x2 - nx * extension}" y1="${entity.y2 - ny * extension}" x2="${x2 + nx * extension}" y2="${y2 + ny * extension}"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>
      <path fill="#171717" d="M ${x1} ${y1} l ${dx / length * 3.2 + nx * 0.9} ${dy / length * 3.2 + ny * 0.9} l ${-nx * 1.8} ${-ny * 1.8} Z M ${x2} ${y2} l ${-dx / length * 3.2 + nx * 0.9} ${-dy / length * 3.2 + ny * 0.9} l ${-nx * 1.8} ${-ny * 1.8} Z"/>
      <text x="${textX}" y="${textY}" fill="#171717" stroke="none" font-family="GOST type A, GOST type B, Arial, sans-serif" font-size="5" text-anchor="middle" transform="rotate(${normalizedRotation} ${textX} ${textY})">${value}</text>
    </g>`;
  }
  if (entity.type === "text") {
    return `<text x="${entity.x}" y="${entity.y}" fill="${escapeXml(layer.color)}" stroke="none" font-family="GOST type A, GOST type B, Arial, sans-serif" font-size="${entity.size || 5}">${escapeXml(entity.text)}</text>`;
  }
  return "";
}

function titleBlockSvg(document, width, height) {
  const blockWidth = 185;
  const x = width - 5 - blockWidth;
  const y = height - 55;
  const field = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#171717" stroke-width="0.25"/>`;
  const title = document.titleBlock;
  const lines = [
    field(x, y, x + blockWidth, y),
    field(x, y + 10, x + blockWidth, y + 10),
    field(x, y + 20, x + blockWidth, y + 20),
    field(x, y + 31, x + blockWidth, y + 31),
    field(x, y + 42, x + blockWidth, y + 42),
    field(x, y + 55, x + blockWidth, y + 55),
    field(x, y, x, y + 55),
    field(x + blockWidth, y, x + blockWidth, y + 55)
  ];
  const columns = [x, x + blockWidth * 0.12, x + blockWidth * 0.51, x + blockWidth * 0.69, x + blockWidth * 0.84, x + blockWidth];
  for (const column of columns.slice(1, -1)) lines.push(field(column, y, column, y + 42));
  lines.push(field(x + blockWidth * 0.69, y + 42, x + blockWidth * 0.69, y + 55));
  lines.push(field(x + blockWidth * 0.84, y + 42, x + blockWidth * 0.84, y + 55));
  const text = (tx, ty, value, size = 3.2, anchor = "start") =>
    `<text x="${tx}" y="${ty}" fill="#171717" font-family="GOST type A, GOST type B, Arial, sans-serif" font-size="${size}" text-anchor="${anchor}">${escapeXml(value)}</text>`;
  const labels = [
    text(x + 2, y + 3.5, "Изм."),
    text(columns[1] + 2, y + 3.5, "Лист"),
    text(columns[2] + 2, y + 3.5, "№ докум."),
    text(columns[3] + 2, y + 3.5, "Подп."),
    text(columns[4] + 2, y + 3.5, "Дата"),
    text(x + 2, y + 14, title.designation, 5),
    text(x + 2, y + 24, title.title, 5),
    text(x + 2, y + 35, `Разраб. ${title.developer}    Пров. ${title.checker}`, 3.6),
    text(x + 2, y + 39, `Т. контр. ${title.controller}    Утв. ${title.approver}`, 3.6),
    text(x + 2, y + 46, title.organization, 4),
    text(columns[1] + 2, y + 46, `Масштаб 1:${document.scale}`, 3.5),
    text(columns[2] + 2, y + 46, `Лист ${title.sheet} из ${title.sheets}`, 3.5),
    text((columns[3] + columns[5]) / 2, y + 46, "Лит.", 3.5, "middle"),
    text(columns[4] + 2, y + 51, title.date, 3.5),
    text(width - 7, y + 53, `${title.sheet} / ${title.sheets}`, 3.2, "end")
  ];
  return `<g class="title-block">${lines.join("")}${labels.join("")}</g>`;
}

export function drawingToSvg(input, { includeSheet = true } = {}) {
  const document = normalizeDrawingDocument(input);
  const [width, height] = sheetDimensions(document);
  const border = `<rect x="5" y="5" width="${width - 10}" height="${height - 10}" fill="none" stroke="#171717" stroke-width="0.5"/>`;
  const innerBorder = `<rect x="20" y="5" width="${width - 25}" height="${height - 10}" fill="none" stroke="#171717" stroke-width="0.5"/>`;
  const entities = document.entities
    .filter((entity) => layerFor(document, entity.layer).visible)
    .map((entity) => entitySvg(entity, document))
    .join("\n");
  const sheet = includeSheet ? `${border}${innerBorder}${titleBlockSvg(document, width, height)}` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="white"/>${sheet}${entities}</svg>`;
}

export function drawingToDxf(input) {
  const document = normalizeDrawingDocument(input);
  const layers = [{ id: "sheet", visible: true, dash: "" }, ...document.layers];
  const [sheetWidth, sheetHeight] = sheetDimensions(document);
  const pairs = [];
  const add = (...values) => pairs.push(...values.map(String));
  const dxfText = (value) => String(value ?? "").replace(/[\r\n]+/g, " ");
  const line = (entity, layer) => {
    add(0, "LINE", 8, layer.id, 10, entity.x1, 20, -entity.y1, 30, 0, 11, entity.x2, 21, -entity.y2, 31, 0);
  };
  add(0, "SECTION", 2, "HEADER", 9, "$INSUNITS", 70, 4, 0, "ENDSEC");
  add(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER", 70, layers.length);
  for (const layer of layers) add(0, "LAYER", 2, layer.id, 70, layer.visible ? 0 : 1, 62, layer.id === "center" ? 8 : 7, 6, layer.dash ? "DASHED" : "CONTINUOUS");
  add(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");
  const sheetLayer = layers[0];
  const addSheetLine = (x1, y1, x2, y2) => line({ x1, y1, x2, y2 }, sheetLayer);
  addSheetLine(5, 5, sheetWidth - 5, 5);
  addSheetLine(sheetWidth - 5, 5, sheetWidth - 5, sheetHeight - 5);
  addSheetLine(sheetWidth - 5, sheetHeight - 5, 5, sheetHeight - 5);
  addSheetLine(5, sheetHeight - 5, 5, 5);
  addSheetLine(20, 5, 20, sheetHeight - 5);
  const titleX = sheetWidth - 190;
  const titleY = sheetHeight - 55;
  for (const offset of [0, 10, 20, 31, 42, 55]) addSheetLine(titleX, titleY + offset, sheetWidth - 5, titleY + offset);
  addSheetLine(titleX, titleY, titleX, titleY + 55);
  addSheetLine(sheetWidth - 5, titleY, sheetWidth - 5, titleY + 55);
  for (const [offset, value] of [
    [14, document.titleBlock.designation],
    [24, document.titleBlock.title],
    [35, `Разраб. ${document.titleBlock.developer}    Пров. ${document.titleBlock.checker}`],
    [39, `Т. контр. ${document.titleBlock.controller}    Утв. ${document.titleBlock.approver}`],
    [46, document.titleBlock.organization],
    [51, document.titleBlock.date]
  ]) {
    add(0, "TEXT", 8, "sheet", 10, titleX + 2, 20, -(titleY + offset), 30, 0, 40, 3.5, 1, dxfText(value));
  }
  for (const entity of document.entities) {
    const layer = layerFor(document, entity.layer);
    if (!layer.visible) continue;
    if (entity.type === "line" || entity.type === "centerline") line(entity, layer);
    else if (entity.type === "rectangle") {
      const points = [
        [entity.x1, entity.y1], [entity.x2, entity.y1],
        [entity.x2, entity.y2], [entity.x1, entity.y2]
      ];
      for (let index = 0; index < 4; index += 1) {
        const [x1, y1] = points[index];
        const [x2, y2] = points[(index + 1) % 4];
        line({ x1, y1, x2, y2 }, layer);
      }
    } else if (entity.type === "circle") {
      add(0, "CIRCLE", 8, layer.id, 10, entity.x, 20, -entity.y, 30, 0, 40, entity.r);
    } else if (entity.type === "arc") {
      add(0, "ARC", 8, layer.id, 10, entity.x, 20, -entity.y, 30, 0, 40, entity.r,
        50, -entity.endAngle * 180 / Math.PI, 51, -entity.startAngle * 180 / Math.PI);
    } else if (entity.type === "polyline" && entity.points.length > 1) {
      for (let index = 1; index < entity.points.length; index += 1) {
        line({ x1: entity.points[index - 1].x, y1: entity.points[index - 1].y, x2: entity.points[index].x, y2: entity.points[index].y }, layer);
      }
    } else if (entity.type === "text") {
      add(0, "TEXT", 8, layer.id, 10, entity.x, 20, -entity.y, 30, 0, 40, entity.size || 5, 1, dxfText(entity.text));
    } else if (entity.type === "dimension") {
      const dx = entity.x2 - entity.x1;
      const dy = entity.y2 - entity.y1;
      const length = Math.hypot(dx, dy) || 1;
      const nx = -dy / length;
      const ny = dx / length;
      const offset = entity.offset || 10;
      const x1 = entity.x1 + nx * offset;
      const y1 = entity.y1 + ny * offset;
      const x2 = entity.x2 + nx * offset;
      const y2 = entity.y2 + ny * offset;
      line({ x1: entity.x1 - nx * 2, y1: entity.y1 - ny * 2, x2: x1 + nx * 2, y2: y1 + ny * 2 }, layer);
      line({ x1: entity.x2 - nx * 2, y1: entity.y2 - ny * 2, x2: x2 + nx * 2, y2: y2 + ny * 2 }, layer);
      line({ x1, y1, x2, y2 }, layer);
      const arrowLength = 3;
      const arrowWidth = 0.8;
      line({ x1, y1, x2: x1 + dx / length * arrowLength + nx * arrowWidth, y2: y1 + dy / length * arrowLength + ny * arrowWidth }, layer);
      line({ x1, y1, x2: x1 + dx / length * arrowLength - nx * arrowWidth, y2: y1 + dy / length * arrowLength - ny * arrowWidth }, layer);
      line({ x1: x2, y1: y2, x2: x2 - dx / length * arrowLength + nx * arrowWidth, y2: y2 - dy / length * arrowLength + ny * arrowWidth }, layer);
      line({ x1: x2, y1: y2, x2: x2 - dx / length * arrowLength - nx * arrowWidth, y2: y2 - dy / length * arrowLength - ny * arrowWidth }, layer);
      const dimensionLength = length * document.scale;
      add(0, "TEXT", 8, layer.id, 10, (x1 + x2) / 2, 20, -(y1 + y2) / 2, 30, 0, 40, 5, 1, dimensionLength.toFixed(1).replace(/\.0$/, ""));
    }
  }
  add(0, "ENDSEC", 0, "EOF");
  return `${pairs.join("\n")}\n`;
}

function distance(first, second) {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

function roundedPoint(point, enabled) {
  if (!enabled) return point;
  return { x: Math.round(point.x / GRID_MM) * GRID_MM, y: Math.round(point.y / GRID_MM) * GRID_MM };
}

function makeButton(label, text, className = "draft-tool") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.title = label;
  button.setAttribute("aria-label", label);
  button.textContent = text;
  return button;
}

export function createDraftingWorkspace(container, {
  document: sourceDocument,
  translate = (key) => key,
  onChange = () => {},
  onEditTitleBlock = () => {},
  onExport = () => {}
} = {}) {
  const dom = container.ownerDocument;
  let document = normalizeDrawingDocument(sourceDocument || createDrawingDocument());
  let tool = "select";
  let selectedId;
  let startPoint;
  let arcPoints = [];
  let polylinePoints = [];
  let undoStack = [];
  let redoStack = [];
  let spacePan = false;
  let panStart;
  const hiddenLayers = new Set(document.layers.filter((layer) => !layer.visible).map((layer) => layer.id));

  const root = dom.createElement("div");
  root.className = "drafting-workspace";
  const toolbar = dom.createElement("div");
  toolbar.className = "drafting-toolbar";
  const toolGroup = dom.createElement("div");
  toolGroup.className = "drafting-tool-group";
  const sheetGroup = dom.createElement("div");
  sheetGroup.className = "drafting-sheet-group";
  const viewport = dom.createElement("div");
  viewport.className = "drafting-viewport";
  viewport.tabIndex = 0;
  const paper = dom.createElement("div");
  paper.className = "drafting-paper";
  const status = dom.createElement("div");
  status.className = "drafting-status";
  root.append(toolbar, viewport, status);
  viewport.append(paper);
  container.append(root);

  const toolButtons = new Map();
  for (const [id, glyph] of TOOLS) {
    const button = makeButton(translate(`draftTool_${id}`), glyph);
    button.addEventListener("click", () => setTool(id));
    toolButtons.set(id, button);
    toolGroup.append(button);
  }
  const undoButton = makeButton(translate("draftUndo"), "↶");
  undoButton.addEventListener("click", undo);
  const redoButton = makeButton(translate("draftRedo"), "↷");
  redoButton.addEventListener("click", redo);
  const deleteButton = makeButton(translate("draftDelete"), "⌫");
  deleteButton.addEventListener("click", deleteSelected);
  const layerVisibilityButton = makeButton(translate("draftToggleLayer"), "◉");
  layerVisibilityButton.addEventListener("click", () => {
    const layerId = layerSelect.value;
    if (hiddenLayers.has(layerId)) hiddenLayers.delete(layerId);
    else hiddenLayers.add(layerId);
    commit({
      ...document,
      layers: document.layers.map((layer) => ({ ...layer, visible: !hiddenLayers.has(layer.id) }))
    });
  });
  const gridLabel = dom.createElement("label");
  gridLabel.className = "drafting-toggle";
  const gridInput = dom.createElement("input");
  gridInput.type = "checkbox";
  gridInput.checked = true;
  gridLabel.append(gridInput, dom.createTextNode(translate("draftSnap")));
  const orthoLabel = dom.createElement("label");
  orthoLabel.className = "drafting-toggle";
  const orthoInput = dom.createElement("input");
  orthoInput.type = "checkbox";
  orthoLabel.append(orthoInput, dom.createTextNode(translate("draftOrtho")));
  const layerSelect = dom.createElement("select");
  layerSelect.className = "drafting-select";
  layerSelect.setAttribute("aria-label", translate("draftLayer"));
  for (const layer of document.layers) {
    const option = dom.createElement("option");
    option.value = layer.id;
    option.textContent = translate(`draftLayer_${layer.id}`);
    layerSelect.append(option);
  }
  layerSelect.value = "object";
  const formatSelect = dom.createElement("select");
  formatSelect.className = "drafting-select";
  formatSelect.setAttribute("aria-label", translate("draftFormat"));
  for (const format of Object.keys(FORMAT_DIMENSIONS)) {
    const option = dom.createElement("option");
    option.value = format;
    option.textContent = format;
    formatSelect.append(option);
  }
  formatSelect.value = document.format;
  const orientationSelect = dom.createElement("select");
  orientationSelect.className = "drafting-select";
  orientationSelect.setAttribute("aria-label", translate("draftOrientation"));
  for (const [value, key] of [["portrait", "draftPortrait"], ["landscape", "draftLandscape"]]) {
    const option = dom.createElement("option");
    option.value = value;
    option.textContent = translate(key);
    orientationSelect.append(option);
  }
  orientationSelect.value = document.orientation;
  const scaleSelect = dom.createElement("select");
  scaleSelect.className = "drafting-select";
  scaleSelect.setAttribute("aria-label", translate("draftScale"));
  for (const scale of SCALE_OPTIONS) {
    const option = dom.createElement("option");
    option.value = String(scale);
    option.textContent = `1:${scale}`;
    scaleSelect.append(option);
  }
  scaleSelect.value = String(document.scale);
  const zoomOut = makeButton(translate("draftZoomOut"), "−");
  const zoomIn = makeButton(translate("draftZoomIn"), "+");
  const fitButton = makeButton(translate("draftFit"), "⤢");
  const titleButton = makeButton(translate("draftTitleBlock"), "▦");
  const exportSvg = makeButton(translate("draftExportSvg"), "SVG");
  const exportDxf = makeButton(translate("draftExportDxf"), "DXF");
  const saveButton = makeButton(translate("draftSave"), "↓");
  toolbar.append(toolGroup, undoButton, redoButton, deleteButton, gridLabel, orthoLabel, layerSelect, layerVisibilityButton, sheetGroup, formatSelect, orientationSelect, scaleSelect, zoomOut, zoomIn, fitButton, titleButton, exportSvg, exportDxf, saveButton);

  let zoom = 1;
  const renderSheet = () => {
    formatSelect.value = document.format;
    orientationSelect.value = document.orientation;
    scaleSelect.value = String(document.scale);
    hiddenLayers.clear();
    document.layers.filter((layer) => !layer.visible).forEach((layer) => hiddenLayers.add(layer.id));
    const [width, height] = sheetDimensions(document);
    paper.style.width = `${width * zoom}mm`;
    paper.style.height = `${height * zoom}mm`;
    const gridId = `draft-grid-${Math.random().toString(36).slice(2)}`;
    const renderedEntities = document.entities.map((entity) => {
      const markup = entitySvg(entity, document);
      const layer = layerFor(document, entity.layer);
      return `<g data-entity="${escapeXml(entity.id)}" class="${entity.id === selectedId ? "draft-selected" : ""}" opacity="${layer.visible ? 1 : 0}">${markup}</g>`;
    }).join("");
    const [widthMm, heightMm] = sheetDimensions(document);
    paper.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="drafting-svg" viewBox="0 0 ${widthMm} ${heightMm}" width="${widthMm}mm" height="${heightMm}mm">
      <defs><pattern id="${gridId}" width="${GRID_MM}" height="${GRID_MM}" patternUnits="userSpaceOnUse"><path d="M ${GRID_MM} 0 H 0 V ${GRID_MM}" fill="none" stroke="#d7d7d7" stroke-width="0.12"/></pattern></defs>
      <rect width="${widthMm}" height="${heightMm}" fill="#fff"/>
      <rect class="draft-grid" width="${widthMm}" height="${heightMm}" fill="url(#${gridId})" pointer-events="none"/>
      <rect x="5" y="5" width="${widthMm - 10}" height="${heightMm - 10}" fill="none" stroke="#171717" stroke-width="0.5" pointer-events="none"/>
      <rect x="20" y="5" width="${widthMm - 25}" height="${heightMm - 10}" fill="none" stroke="#171717" stroke-width="0.5" pointer-events="none"/>
      ${titleBlockSvg(document, widthMm, heightMm)}
      <g class="draft-entities">${renderedEntities}</g>
      <g class="draft-preview"></g>
    </svg>`;
    status.textContent = `${width} × ${height} мм · 1:${document.scale} · ${translate(`draftTool_${tool}`)}`;
  };

  const commit = (nextDocument) => {
    undoStack.push(JSON.stringify(document));
    if (undoStack.length > 100) undoStack.shift();
    redoStack = [];
    document = normalizeDrawingDocument(nextDocument);
    renderSheet();
    onChange(clone(document));
  };

  function setTool(nextTool) {
    tool = nextTool;
    startPoint = undefined;
    arcPoints = [];
    polylinePoints = [];
    toolButtons.forEach((button, id) => button.classList.toggle("selected", id === tool));
    renderSheet();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(document));
    document = normalizeDrawingDocument(JSON.parse(undoStack.pop()));
    renderSheet();
    onChange(clone(document));
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(document));
    document = normalizeDrawingDocument(JSON.parse(redoStack.pop()));
    renderSheet();
    onChange(clone(document));
  }

  function deleteSelected() {
    if (!selectedId) return;
    commit({ ...document, entities: document.entities.filter((entity) => entity.id !== selectedId) });
    selectedId = undefined;
  }

  function setPoint(event) {
    const svg = paper.querySelector(".drafting-svg");
    const matrix = svg.getScreenCTM();
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const coordinates = point.matrixTransform(matrix.inverse());
    const [width, height] = sheetDimensions(document);
    return roundedPoint({ x: Math.max(0, Math.min(width, coordinates.x)), y: Math.max(0, Math.min(height, coordinates.y)) }, gridInput.checked);
  }

  function constrainPoint(first, second) {
    if (!orthoInput.checked) return second;
    return Math.abs(second.x - first.x) >= Math.abs(second.y - first.y)
      ? { ...second, y: first.y }
      : { ...second, x: first.x };
  }

  const makeEntity = (type, fields, layer = layerSelect.value) => ({
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    layer,
    ...fields
  });

  const showPreview = (first, second) => {
    const preview = paper.querySelector(".draft-preview");
    preview.replaceChildren();
    if (!first || !second) return;
    const entity = tool === "rectangle"
      ? makeEntity("rectangle", { x1: first.x, y1: first.y, x2: second.x, y2: second.y }, "object")
      : tool === "circle"
        ? makeEntity("circle", { x: first.x, y: first.y, r: distance(first, second) }, "object")
        : makeEntity(tool === "centerline" ? "centerline" : "line", { x1: first.x, y1: first.y, x2: second.x, y2: second.y });
    preview.innerHTML = entitySvg(entity, document);
    preview.style.opacity = "0.65";
  };

  const addEntity = (entity) => {
    selectedId = entity.id;
    commit({ ...document, entities: [...document.entities, entity] });
  };

  const finishPolyline = () => {
    if (polylinePoints.length > 1) addEntity(makeEntity("polyline", { points: polylinePoints }, layerSelect.value));
    polylinePoints = [];
    renderSheet();
  };

  const handlePointerDown = async (event) => {
    if (event.button !== 0 && !(event.button === 1 || spacePan)) return;
    if (event.button === 1 || spacePan) {
      panStart = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
      paper.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }
    const target = event.target.closest("[data-entity]");
    if (tool === "select" || tool === "erase") {
      if (target) {
        selectedId = target.dataset.entity;
        if (tool === "erase") deleteSelected();
        else renderSheet();
      } else {
        selectedId = undefined;
        renderSheet();
      }
      return;
    }
    const point = setPoint(event);
    if (tool === "polyline") {
      if (!polylinePoints.length || distance(polylinePoints.at(-1), point) >= 0.5) {
        polylinePoints.push(point);
      }
      if (event.detail === 2) {
        finishPolyline();
      } else {
        renderSheet();
      }
      return;
    }
    if (tool === "arc") {
      arcPoints.push(point);
      if (arcPoints.length === 3) {
        const [center, start, end] = arcPoints;
        const entity = makeEntity("arc", {
          x: center.x,
          y: center.y,
          r: distance(center, start),
          startAngle: Math.atan2(start.y - center.y, start.x - center.x),
          endAngle: Math.atan2(end.y - center.y, end.x - center.x)
        }, layerSelect.value);
        addEntity(entity);
        arcPoints = [];
      } else renderSheet();
      return;
    }
    if (tool === "text") {
      const text = await onExport("text", point);
      if (text) addEntity(makeEntity("text", { x: point.x, y: point.y, text, size: 5 }, "thin"));
      return;
    }
    startPoint = point;
    paper.setPointerCapture(event.pointerId);
    renderSheet();
  };

  const handlePointerMove = (event) => {
    if (panStart) {
      viewport.scrollLeft = panStart.left - (event.clientX - panStart.x);
      viewport.scrollTop = panStart.top - (event.clientY - panStart.y);
      return;
    }
    viewport.focus();
    const point = setPoint(event);
    if (startPoint && tool !== "dimension") showPreview(startPoint, constrainPoint(startPoint, point));
    if (tool === "polyline" && polylinePoints.length) showPreview(polylinePoints.at(-1), point);
    status.textContent = `${point.x.toFixed(1)} , ${point.y.toFixed(1)} мм · 1:${document.scale} · ${translate(`draftTool_${tool}`)}`;
  };

  const handlePointerUp = (event) => {
    if (panStart) {
      panStart = undefined;
      return;
    }
    if (!startPoint) return;
    const end = constrainPoint(startPoint, setPoint(event));
    const start = startPoint;
    startPoint = undefined;
    if (distance(start, end) < 0.5) {
      renderSheet();
      return;
    }
    if (tool === "line") addEntity(makeEntity("line", { x1: start.x, y1: start.y, x2: end.x, y2: end.y }));
    else if (tool === "centerline") addEntity(makeEntity("centerline", { x1: start.x, y1: start.y, x2: end.x, y2: end.y }, "center"));
    else if (tool === "rectangle") addEntity(makeEntity("rectangle", { x1: start.x, y1: start.y, x2: end.x, y2: end.y }, "object"));
    else if (tool === "circle") addEntity(makeEntity("circle", { x: start.x, y: start.y, r: distance(start, end) }, "object"));
    else if (tool === "dimension") addEntity(makeEntity("dimension", { x1: start.x, y1: start.y, x2: end.x, y2: end.y, offset: 10 }, "dimension"));
    else if (tool === "arc") {
      arcPoints = [start, end];
      renderSheet();
    }
  };

  paper.addEventListener("pointerdown", handlePointerDown);
  paper.addEventListener("pointermove", handlePointerMove);
  paper.addEventListener("pointerup", handlePointerUp);
  paper.addEventListener("pointercancel", () => {
    startPoint = undefined;
    panStart = undefined;
    renderSheet();
  });
  paper.addEventListener("dblclick", (event) => {
    if (tool === "polyline") {
      event.preventDefault();
      finishPolyline();
    }
  });
  viewport.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
      spacePan = true;
      event.preventDefault();
    } else if (event.key === "Escape") {
      startPoint = undefined;
      arcPoints = [];
      polylinePoints = [];
      renderSheet();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      deleteSelected();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      event.shiftKey ? redo() : undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
      event.preventDefault();
      redo();
    }
  });
  viewport.addEventListener("keyup", (event) => {
    if (event.code === "Space") spacePan = false;
  });
  window.addEventListener("keyup", (event) => {
    if (event.code === "Space") spacePan = false;
  });
  formatSelect.addEventListener("change", () => {
    const format = formatSelect.value;
    commit({ ...document, format, orientation: format === "A4" ? "portrait" : document.orientation });
  });
  orientationSelect.addEventListener("change", () => {
    commit({ ...document, orientation: document.format === "A4" ? "portrait" : orientationSelect.value });
  });
  scaleSelect.addEventListener("change", () => {
    commit({ ...document, scale: Number(scaleSelect.value) });
  });
  gridInput.addEventListener("change", () => {
    const grid = paper.querySelector(".draft-grid");
    if (grid) grid.style.display = gridInput.checked ? "" : "none";
  });
  undoButton.title = translate("draftUndo");
  redoButton.title = translate("draftRedo");
  deleteButton.title = translate("draftDelete");
  zoomIn.addEventListener("click", () => { zoom = Math.min(3, zoom * 1.2); renderSheet(); });
  zoomOut.addEventListener("click", () => { zoom = Math.max(0.3, zoom / 1.2); renderSheet(); });
  fitButton.addEventListener("click", () => {
    const [width, height] = sheetDimensions(document);
    const availableWidth = Math.max(100, viewport.clientWidth - 48);
    const availableHeight = Math.max(100, viewport.clientHeight - 48);
    zoom = Math.min(availableWidth / (width * 3.7795), availableHeight / (height * 3.7795));
    paper.style.width = `${width * zoom * 3.7795}px`;
    paper.style.height = `${height * zoom * 3.7795}px`;
    renderSheet();
  });
  titleButton.addEventListener("click", () => onEditTitleBlock(clone(document.titleBlock), (titleBlock) => {
    commit({ ...document, titleBlock: { ...document.titleBlock, ...titleBlock } });
  }));
  exportSvg.addEventListener("click", () => onExport("svg", drawingToSvg(document)));
  exportDxf.addEventListener("click", () => onExport("dxf", drawingToDxf(document)));
  saveButton.addEventListener("click", () => onExport("save", drawingToSvg(document)));
  layerSelect.addEventListener("change", () => viewport.focus());
  renderSheet();
  toolButtons.get("select").classList.add("selected");
  fitButton.click();

  return {
    getDocument: () => clone(document),
    setDocument(nextDocument) {
      document = normalizeDrawingDocument(nextDocument);
      selectedId = undefined;
      undoStack = [];
      redoStack = [];
      renderSheet();
      onChange(clone(document));
    },
    fit: () => fitButton.click()
  };
}
