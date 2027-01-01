import { normalizeDrawingDocument } from "./drafting.mjs";

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function requireString(value, label, maxLength) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new Error(`${label} must be a non-empty string of at most ${maxLength} characters.`);
  }
  return value.trim();
}

function requireFinite(value, label, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label} must be between ${min} and ${max}.`);
  }
  return value;
}

function normalizeDiagram(value) {
  if (!isRecord(value) || !Array.isArray(value.nodes) || !Array.isArray(value.links) ||
      value.nodes.length > 200 || value.links.length > 1000) {
    throw new Error("Diagram proposals need at most 200 nodes and 1,000 links.");
  }
  const ids = new Set();
  const nodes = value.nodes.map((node) => {
    if (!isRecord(node)) throw new Error("Diagram nodes must be objects.");
    const id = requireString(node.id, "Node id", 120);
    if (ids.has(id)) throw new Error(`Duplicate diagram node id: ${id}`);
    ids.add(id);
    const normalized = {
      id,
      title: requireString(node.title, "Node title", 240),
      x: requireFinite(node.x, "Node x", 0, 100),
      y: requireFinite(node.y, "Node y", 0, 100)
    };
    if (node.attachment !== undefined) {
      if (!isRecord(node.attachment) || node.attachment.type !== "link") {
        throw new Error("Only HTTP(S) link attachments can be proposed; existing images are preserved.");
      }
      const url = new URL(requireString(node.attachment.url, "Attachment URL", 2048));
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP(S) links can be attached.");
      normalized.attachment = { type: "link", url: url.href };
    }
    return normalized;
  });
  const linkIds = new Set();
  const links = value.links.map((link) => {
    if (!isRecord(link)) throw new Error("Diagram links must be objects.");
    const id = requireString(link.id, "Link id", 120);
    if (linkIds.has(id)) throw new Error(`Duplicate diagram link id: ${id}`);
    linkIds.add(id);
    const from = requireString(link.from, "Link source", 120);
    const to = requireString(link.to, "Link target", 120);
    if (!ids.has(from) || !ids.has(to)) throw new Error("Diagram links must refer to existing nodes.");
    return { id, from, to };
  });
  return { nodes, links };
}

function normalizeDrafting(value) {
  const normalized = normalizeDrawingDocument(value);
  if (normalized.entities.length > 1000) throw new Error("A drawing proposal can contain at most 1,000 entities.");
  for (const entity of normalized.entities) {
    for (const key of ["x", "y", "x1", "y1", "x2", "y2", "r", "startAngle", "endAngle", "offset"]) {
      if (entity[key] !== undefined) requireFinite(entity[key], `Drawing ${key}`, -100000, 100000);
    }
    if (entity.type === "polyline" && entity.points.length > 10000) {
      throw new Error("A polyline can contain at most 10,000 points.");
    }
    if (entity.type === "text") requireString(entity.text, "Drawing text", 500);
  }
  return normalized;
}

function normalizeSketch(value) {
  if (!isRecord(value) || !Array.isArray(value.strokes) || value.strokes.length > 1000) {
    throw new Error("A sketch proposal can contain at most 1,000 strokes.");
  }
  let pointCount = 0;
  const strokes = value.strokes.map((stroke) => {
    if (!Array.isArray(stroke) || stroke.length < 1) throw new Error("Sketch strokes must contain points.");
    pointCount += stroke.length;
    if (pointCount > 50000) throw new Error("A sketch proposal can contain at most 50,000 points.");
    return stroke.map((point) => {
      if (!isRecord(point)) throw new Error("Sketch points must be objects.");
      return {
        x: requireFinite(point.x, "Sketch x", 0, 1200),
        y: requireFinite(point.y, "Sketch y", 0, 600)
      };
    });
  });
  return { strokes };
}

function normalizeVector(value, label, { scale = false } = {}) {
  if (!Array.isArray(value) || value.length !== 3) throw new Error(`${label} must contain three numbers.`);
  return value.map((component) => requireFinite(component, label, scale ? 0.001 : -10000, scale ? 10000 : 10000));
}

function normalizeModel(value) {
  if (!isRecord(value) || !Array.isArray(value.operations) || value.operations.length > 100) {
    throw new Error("A 3D proposal can contain at most 100 operations.");
  }
  const targets = new Set();
  const operations = value.operations.map((operation) => {
    if (!isRecord(operation) || !["add", "update", "remove"].includes(operation.op)) {
      throw new Error("3D operations must be add, update, or remove.");
    }
    if (operation.op === "add" && !["cube", "sphere", "pyramid"].includes(operation.type)) {
      throw new Error("New 3D objects must be cubes, spheres, or pyramids.");
    }
    if (operation.op !== "add") {
      requireString(operation.id, "3D object id", 80);
      if (targets.has(operation.id)) throw new Error(`A 3D proposal can only target ${operation.id} once.`);
      targets.add(operation.id);
    }
    const normalized = { op: operation.op };
    if (operation.op === "add") normalized.type = operation.type;
    else normalized.id = operation.id;
    if (operation.name !== undefined) normalized.name = requireString(operation.name, "3D object name", 80);
    for (const key of ["position", "rotation", "scale"]) {
      if (operation[key] !== undefined) normalized[key] = normalizeVector(operation[key], `3D ${key}`, { scale: key === "scale" });
    }
    if (operation.color !== undefined) {
      if (typeof operation.color !== "string" || !/^#[\da-f]{6}$/i.test(operation.color)) {
        throw new Error("3D object colors must use #RRGGBB.");
      }
      normalized.color = operation.color;
    }
    if (operation.op === "update" && Object.keys(normalized).length === 2) {
      throw new Error("A 3D update must include at least one property.");
    }
    return normalized;
  });
  return { operations };
}

export function normalizeAiWorkspaceProposal(kind, value) {
  if (kind === "diagram") return normalizeDiagram(value);
  if (kind === "drafting") return normalizeDrafting(value);
  if (kind === "sketch") return normalizeSketch(value);
  if (kind === "model") return normalizeModel(value);
  throw new Error(`Unsupported workspace proposal: ${kind}`);
}
