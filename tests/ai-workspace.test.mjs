import test from "node:test";
import assert from "node:assert/strict";
import { createDrawingDocument } from "../drafting.mjs";
import { normalizeAiWorkspaceProposal } from "../ai-workspace.mjs";

test("validates diagram nodes and keeps links inside the proposed graph", () => {
  const diagram = normalizeAiWorkspaceProposal("diagram", {
    nodes: [
      { id: "a", title: "Input", x: 10, y: 20 },
      { id: "b", title: "Output", x: 70, y: 20 }
    ],
    links: [{ id: "link-1", from: "a", to: "b" }]
  });
  assert.equal(diagram.nodes.length, 2);
  assert.equal(diagram.links[0].to, "b");
  assert.throws(() => normalizeAiWorkspaceProposal("diagram", {
    nodes: [{ id: "a", title: "Input", x: 10, y: 20 }],
    links: [{ id: "link-1", from: "a", to: "missing" }]
  }), /existing nodes/);
});

test("limits drawing proposals to normalized, finite drafting geometry", () => {
  const drawing = createDrawingDocument();
  drawing.entities = [{ id: "line-1", type: "line", layer: "object", x1: 10, y1: 10, x2: 90, y2: 90 }];
  assert.equal(normalizeAiWorkspaceProposal("drafting", drawing).entities.length, 1);
  drawing.entities[0].x1 = 1e9;
  assert.throws(() => normalizeAiWorkspaceProposal("drafting", drawing), /between/);
});

test("accepts bounded sketch points and rejects coordinates outside the canvas", () => {
  const sketch = normalizeAiWorkspaceProposal("sketch", {
    strokes: [[{ x: 0, y: 0 }, { x: 1200, y: 600 }]]
  });
  assert.equal(sketch.strokes[0].length, 2);
  assert.throws(() => normalizeAiWorkspaceProposal("sketch", {
    strokes: [[{ x: 1201, y: 10 }]]
  }), /between/);
});

test("restricts model proposals to safe geometry and bounded transforms", () => {
  const model = normalizeAiWorkspaceProposal("model", {
    operations: [
      { op: "add", type: "cube", name: "Base", position: [0, 0, 0], color: "#d4b84a" },
      { op: "update", id: "mesh-1", scale: [1, 2, 1] },
      { op: "remove", id: "mesh-2" }
    ]
  });
  assert.equal(model.operations.length, 3);
  assert.throws(() => normalizeAiWorkspaceProposal("model", {
    operations: [{ op: "add", type: "script", name: "unexpected" }]
  }), /cubes, spheres, or pyramids/);
  assert.throws(() => normalizeAiWorkspaceProposal("model", {
    operations: [{ op: "update", id: "mesh-1", scale: [1, 0, 1] }]
  }), /between/);
});

test("rejects unsupported workspace proposal types", () => {
  assert.throws(() => normalizeAiWorkspaceProposal("terminal", {}), /Unsupported workspace proposal/);
});
