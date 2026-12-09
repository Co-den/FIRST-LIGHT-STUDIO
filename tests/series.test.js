import test from "node:test";
import assert from "node:assert/strict";
import { cleanSeriesInput } from "../src/lib/series-utils.js";
import { validateContact } from "../src/lib/contact-utils.js";

const base = {
  title: "The Shepherd",
  synopsis: "A boy and a flock.",
  description: "",
  status: "ongoing",
  mode: "vertical",
  genres: ["Bible stories"],
  ageRating: "all",
  scripture: "1 Samuel 17, Psalm 23",
  tags: "David, courage",
};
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
  assert.ok(
    cleanSeriesInput({
      ...base,
      genres: ["Fantasy", "Drama", "Kids", "Mystery", "Romance"],
    }).error,
  );
  assert.ok(
    cleanSeriesInput({
      ...base,
      scripture: Array.from({ length: 9 }, (_, i) => `Ref ${i}`).join(","),
    }).error,
  );
  assert.ok(cleanSeriesInput({ ...base, tags: "x".repeat(25) }).error);
  assert.ok(cleanSeriesInput({ ...base, title: "A" }).error);
});
const msg = {
  name: "Ada",
  email: "ada@example.com",
  type: "Publishing",
  subject: "Hello",
  message: "I would like to talk.",
};
test("contact form accepts a complete message", () =>
  assert.ok(validateContact(msg).value));
test("contact form rejects bad email, type and short message", () => {
  const e = validateContact({
    ...msg,
    email: "nope",
    type: "Spam",
    message: "hi",
  }).errors;
  assert.ok(e.email && e.type && e.message);
});
