import assert from "node:assert/strict";
import test from "node:test";
import { createQuality, feathersVisible, ribbonVisible } from "../js/quality.js";

test("mobile keeps aurora, reflection and bloom", () => {
  const q = createQuality(true);
  assert.equal(q.aurora, true);
  assert.equal(q.reflection, true);
  assert.equal(q.bloom, true);
});

test("desktop keeps aurora, reflection and bloom", () => {
  const q = createQuality(false);
  assert.equal(q.aurora, true);
  assert.equal(q.reflection, true);
  assert.equal(q.bloom, true);
});

test("mobile uses cheaper sky and reflection targets without dropping them", () => {
  const q = createQuality(true);
  assert.equal(q.skyDiv, 2);
  assert.equal(q.reflectDiv, 5);
  assert.equal(q.bloomDiv, 4);
  assert.ok(q.auroraCurtains >= 2);
});

test("idle feathers and ribbon can be skipped", () => {
  assert.equal(feathersVisible({ burst: 0, gather: 0 }), false);
  assert.equal(feathersVisible({ burst: 0.4, gather: 0 }), true);
  assert.equal(feathersVisible({ burst: 0, gather: 1 }), false);
  assert.equal(ribbonVisible({ ribbon: 0 }), false);
  assert.equal(ribbonVisible({ ribbon: 0.2 }), true);
});
