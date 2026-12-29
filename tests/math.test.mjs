import assert from "node:assert/strict";
import test from "node:test";
import { evaluateExpression } from "../math.mjs";

test("evaluates arithmetic with standard precedence", () => {
  assert.equal(evaluateExpression("2 + 3 * 4"), 14);
  assert.equal(evaluateExpression("(2 + 3) * 4"), 20);
});

test("evaluates constants and functions", () => {
  assert.equal(evaluateExpression("sqrt(144) + sin(pi / 2) * 3"), 15);
  assert.equal(evaluateExpression("log(100) + ln(e)"), 3);
});

test("evaluates powers right-to-left with unary signs below powers", () => {
  assert.equal(evaluateExpression("2 ^ 3 ^ 2"), 512);
  assert.equal(evaluateExpression("-2 ^ 2"), -4);
  assert.equal(evaluateExpression("2 ^ -3"), 0.125);
});

test("rejects malformed, unsupported, and oversized input", () => {
  for (const expression of ["", "1 +", "sqrt 9", "globalThis.alert(1)", "(2 + 3", "1 @ 2", "1".repeat(257)]) {
    assert.throws(() => evaluateExpression(expression), undefined, expression);
  }
});
