import test from "node:test";
import assert from "node:assert/strict";
import {
  createDrawingDocument,
  drawingToDxf,
  drawingToSvg,
  normalizeDrawingDocument,
  sheetDimensions
} from "../drafting.mjs";

test("provides ESKD sheet dimensions and keeps A4 portrait", () => {
  const document = createDrawingDocument();
  assert.deepEqual(sheetDimensions(document), [210, 297]);
  document.format = "A3";
  document.orientation = "landscape";
  assert.deepEqual(sheetDimensions(document), [420, 297]);
  document.format = "A4";
  assert.deepEqual(sheetDimensions(document), [210, 297]);
});

test("normalizes drawing layers and rejects malformed geometry", () => {
  const document = createDrawingDocument();
  document.layers[0].visible = false;
  assert.equal(normalizeDrawingDocument(document).layers[0].visible, false);
  assert.throws(() => normalizeDrawingDocument({
    ...document,
    entities: [{ id: "bad", type: "line", layer: "object", x1: 0, y1: 0 }]
  }), /incomplete coordinates/);
  assert.throws(() => normalizeDrawingDocument({
    ...document,
    entities: [{ id: "bad", type: "script", layer: "object" }]
  }), /unsupported entity/);
});

test("exports physical-size SVG with ESKD border, title block, and entities", () => {
  const document = createDrawingDocument();
  document.entities = [
    { id: "line-1", type: "line", layer: "object", x1: 30, y1: 40, x2: 80, y2: 40 },
    { id: "label-1", type: "text", layer: "thin", x: 30, y: 35, text: "<Деталь>" }
  ];
  const svg = drawingToSvg(document);
  assert.match(svg, /width="210mm" height="297mm"/);
  assert.match(svg, /Наименование детали/);
  assert.match(svg, /&lt;Деталь&gt;/);
  assert.match(svg, /stroke-width="0.5"/);
});

test("exports editable geometry to DXF with layers and millimetre units", () => {
  const document = createDrawingDocument();
  document.entities = [
    { id: "line-1", type: "line", layer: "object", x1: 10, y1: 20, x2: 30, y2: 40 },
    { id: "circle-1", type: "circle", layer: "object", x: 50, y: 60, r: 12 },
    { id: "dimension-1", type: "dimension", layer: "dimension", x1: 10, y1: 20, x2: 30, y2: 20, offset: 10 },
    { id: "text-1", type: "text", layer: "thin", x: 10, y: 10, text: "first\nsecond" }
  ];
  const dxf = drawingToDxf(document);
  assert.match(dxf, /\$INSUNITS\n70\n4/);
  assert.match(dxf, /LINE/);
  assert.match(dxf, /CIRCLE/);
  assert.match(dxf, /dimension/);
  assert.match(dxf, /sheet/);
  assert.match(dxf, /TEXT/);
  assert.match(dxf, /CS\.000\.000/);
  assert.match(dxf, /first second/);
  assert.match(dxf, /EOF/);
});

test("exports dimension arrows and labels in SVG", () => {
  const document = createDrawingDocument();
  document.entities = [
    { id: "dimension-1", type: "dimension", layer: "dimension", x1: 10, y1: 20, x2: 60, y2: 20, offset: 10 }
  ];
  const svg = drawingToSvg(document);
  assert.match(svg, /<path fill="#171717"/);
  assert.match(svg, />50<\/text>/);
});
