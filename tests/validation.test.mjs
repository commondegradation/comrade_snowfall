import assert from "node:assert/strict";
import test from "node:test";
import { validateSource } from "../validation.mjs";

test("validates JavaScript script syntax", () => {
  assert.equal(validateSource("src/main.js", "const value = 2 ** 3;"), "javascript");
  assert.throws(() => validateSource("src/main.js", "const ="));
});

test("validates ECMAScript module syntax without executing it", () => {
  assert.equal(validateSource("src/main.mjs", "import value from './value.js'; await value();"), "javascript");
  assert.throws(() => validateSource("src/main.mjs", "export {"));
});

test("validates JSON and rejects unsupported extensions", () => {
  assert.equal(validateSource("package.json", "{\"name\":\"snowfall\"}"), "json");
  assert.throws(() => validateSource("package.json", "{"));
  assert.throws(() => validateSource("notes.txt", "hello"));
});
