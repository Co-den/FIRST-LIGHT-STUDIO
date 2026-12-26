import test from "node:test";
import assert from "node:assert/strict";
import { isSnowSeason, flakeCount, snowAllowedPath } from "../src/lib/snow-utils.js";

const at = (y, m, d) => new Date(y, m - 1, d);
test("auto season runs from 1 December to 6 January", () => {
  for (const [m, d] of [[12, 1], [12, 25], [12, 31], [1, 1], [1, 6]]) assert.equal(isSnowSeason(at(2026, m, d)), true, `${m}/${d}`);
  for (const [m, d] of [[11, 30], [1, 7], [6, 15]]) assert.equal(isSnowSeason(at(2026, m, d)), false, `${m}/${d}`);
});
test("on and off override the calendar", () => { assert.equal(isSnowSeason(at(2026, 6, 15), "on"), true); assert.equal(isSnowSeason(at(2026, 12, 25), "off"), false); });
test("flake counts scale with the screen and are halved on weak devices", () => {
  assert.equal(flakeCount(390, 8), 30); assert.equal(flakeCount(1600, 8), 100); assert.equal(flakeCount(4000, 8), 110); assert.equal(flakeCount(1600, 2), 50);
});
test("snow stays off the reader, dashboards and account forms", () => {
  for (const p of ["/", "/comics", "/comics/the-shepherd", "/about", "/creators/ada", "/legal/privacy"]) assert.equal(snowAllowedPath(p), true, p);
  for (const p of ["/comics/the-shepherd/3", "/comics/the-shepherd/3/", "/admin", "/admin/reviews/x", "/creator/billing", "/login", "/register", "/verify"]) assert.equal(snowAllowedPath(p), false, p);
});
