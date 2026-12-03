import test from "node:test";
import assert from "node:assert/strict";
import { validateCreatorIntake } from "../src/lib/profile-utils.js";
import { safeNext } from "../src/lib/redirects.js";

const ok = {
  name: "Ada",
  focus: "Adventure webtoons that explore faith and courage.",
  acknowledged: true,
};
test("complete intake is accepted and trimmed", () =>
  assert.deepEqual(validateCreatorIntake({ ...ok, name: "  Ada " }), {
    name: "Ada",
    focus: ok.focus,
  }));
test("intake without acknowledging the guidelines is refused", () =>
  assert.match(
    validateCreatorIntake({ ...ok, acknowledged: false }).error,
    /Faith-Based Publishing Guidelines/,
  ));
test("too short or missing creative focus is refused", () => {
  assert.ok(validateCreatorIntake({ ...ok, focus: "short" }).error);
  assert.ok(validateCreatorIntake({ ...ok, focus: "" }).error);
});
test("bad display names are refused", () => {
  assert.ok(validateCreatorIntake({ ...ok, name: "A" }).error);
  assert.ok(validateCreatorIntake({ ...ok, name: "x".repeat(61) }).error);
});
test("safeNext keeps same-site paths only", () => {
  assert.equal(safeNext("/creator", "/"), "/creator");
  assert.equal(safeNext("//evil.com", "/"), "/");
  assert.equal(safeNext("https://evil.com", "/"), "/");
  assert.equal(safeNext("/\\evil.com", "/"), "/");
  assert.equal(safeNext(undefined, "/admin"), "/admin");
});
