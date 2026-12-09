import test from "node:test";
import assert from "node:assert/strict";
import { parseSender } from "../src/lib/email-utils.js";

test("name and address are split", () =>
  assert.deepEqual(parseSender("FIRST LIGHT STUDIOS <no-reply@example.com>"), {
    name: "FIRST LIGHT STUDIOS",
    email: "no-reply@example.com",
  }));
test("quoted names work", () =>
  assert.deepEqual(parseSender('"First Light" <hi@example.com>'), {
    name: "First Light",
    email: "hi@example.com",
  }));
test("a bare address works", () =>
  assert.deepEqual(parseSender("hi@example.com"), { email: "hi@example.com" }));
test("empty or invalid values return null", () => {
  assert.equal(parseSender(""), null);
  assert.equal(parseSender(undefined), null);
  assert.equal(parseSender("not an address"), null);
});
