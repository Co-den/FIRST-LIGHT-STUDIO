import test from "node:test";
import assert from "node:assert/strict";
import { cleanSeriesInput } from "../src/lib/series-utils.js";
import { validateContact } from "../src/lib/contact-utils.js";

const base = { title: "The Shepherd", synopsis: "A boy and a flock.", description: "", status: "ongoing", mode: "vertical", genres: ["Bible stories"], ageRating: "all", aiStatus: "none", warnings: [], aiUse: [], aiNote: "", scripture: "1 Samuel 17, Psalm 23", tags: "David, courage" };
test("valid series input is normalised", () => {
  const v = cleanSeriesInput(base).value;
  assert.deepEqual(v.scriptureRefs, ["1 Samuel 17", "Psalm 23"]);
  assert.deepEqual(v.tags, ["david", "courage"]);
});
test("unknown genre, status or age label are refused", () => {
  assert.ok(cleanSeriesInput({ ...base, genres: ["Horror"] }).error);
  assert.ok(cleanSeriesInput({ ...base, status: "removed" }).error);
  assert.ok(cleanSeriesInput({ ...base, ageRating: "18" }).error);
});
test("limits on genres, scripture, tags and title are enforced", () => {
  assert.ok(cleanSeriesInput({ ...base, genres: ["Fantasy", "Drama", "Kids", "Mystery", "Romance"] }).error);
  assert.ok(cleanSeriesInput({ ...base, scripture: Array.from({ length: 9 }, (_, i) => `Ref ${i}`).join(",") }).error);
  assert.ok(cleanSeriesInput({ ...base, tags: "x".repeat(25) }).error);
  assert.ok(cleanSeriesInput({ ...base, title: "A" }).error);
});
const msg = { name: "Ada", email: "ada@example.com", type: "Publishing", subject: "Hello", message: "I would like to talk." };
test("contact form accepts a complete message", () => assert.ok(validateContact(msg).value));
test("contact form rejects bad email, type and short message", () => {
  const e = validateContact({ ...msg, email: "nope", type: "Spam", message: "hi" }).errors;
  assert.ok(e.email && e.type && e.message);
});

test("content warnings must come from the list", () => { assert.ok(cleanSeriesInput({ ...base, warnings: ["Gore"] }).error); assert.deepEqual(cleanSeriesInput({ ...base, warnings: ["Bullying"] }).value.contentWarnings, ["Bullying"]); });
test("AI declaration: undeclared is allowed to save, used needs at least one category, none clears details", () => {
  assert.ok(cleanSeriesInput({ ...base, aiStatus: "undeclared" }).value);
  assert.ok(cleanSeriesInput({ ...base, aiStatus: "used", aiUse: [] }).error);
  assert.ok(cleanSeriesInput({ ...base, aiStatus: "used", aiUse: ["Hair"] }).error);
  assert.deepEqual(cleanSeriesInput({ ...base, aiStatus: "used", aiUse: ["Artwork and backgrounds"], aiNote: "Backgrounds only" }).value.aiUse, ["Artwork and backgrounds"]);
  assert.equal(cleanSeriesInput({ ...base, aiStatus: "none", aiUse: ["Artwork and backgrounds"], aiNote: "x" }).value.aiNote, "");
  assert.ok(cleanSeriesInput({ ...base, aiStatus: "bogus" }).error);
});
