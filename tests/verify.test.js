import test from "node:test";
import assert from "node:assert/strict";
import { generateCode, hashCode, safeEqual, MAX_ATTEMPTS } from "../src/lib/verify-utils.js";

test("codes are six digits", () => { for (let i = 0; i < 200; i++) assert.match(generateCode(), /^\d{6}$/); });
test("the stored hash is not the code and differs per user and secret", () => {
  const h = hashCode("u1", "123456", "s");
  assert.notEqual(h, "123456");
  assert.notEqual(h, hashCode("u2", "123456", "s"));
  assert.notEqual(h, hashCode("u1", "123456", "other"));
  assert.equal(h, hashCode("u1", "123456", "s"));
});
test("comparison accepts equal hashes only", () => { assert.equal(safeEqual("abc", "abc"), true); assert.equal(safeEqual("abc", "abd"), false); assert.equal(safeEqual("abc", "abcd"), false); });
test("attempts are capped", () => assert.equal(MAX_ATTEMPTS, 5));
