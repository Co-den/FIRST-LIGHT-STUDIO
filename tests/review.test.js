import test from "node:test";
import assert from "node:assert/strict";
import { validateDecision, canSubmit, canEditPages, lockedReason, RESULT } from "../src/lib/review-utils.js";
import { canDirectPublish } from "../src/lib/permissions.js";

const all = { completeness: true, rights: true, editorial: true };
test("plain approval needs all three checks but no note", () => {
  assert.ok(validateDecision({ decision: "approve", note: "", checks: all }).value);
  assert.match(validateDecision({ decision: "approve", note: "", checks: { ...all, rights: false } }).error, /three review checks/);
});
test("every other decision needs an explanatory note", () => {
  for (const d of ["approve_minor", "revision_required", "hold", "reject"]) assert.match(validateDecision({ decision: d, note: "short", checks: all }).error, /note/);
  assert.ok(validateDecision({ decision: "revision_required", note: "The lettering is hard to read on mobile.", checks: {} }).value);
});
test("minor-revision approval still needs all checks", () => assert.ok(validateDecision({ decision: "approve_minor", note: "Fix the typo on page 3.", checks: { completeness: true } }).error));
test("unknown decisions and over-long notes are refused", () => { assert.ok(validateDecision({ decision: "yes", note: "", checks: all }).error); assert.ok(validateDecision({ decision: "reject", note: "x".repeat(2001), checks: all }).error); });
test("outcomes map decisions to the right chapter state", () => {
  assert.equal(RESULT.approve.chapter, "published"); assert.equal(RESULT.approve_minor.chapter, "published");
  assert.equal(RESULT.revision_required.chapter, "changes_requested"); assert.equal(RESULT.reject.chapter, "rejected"); assert.equal(RESULT.hold.chapter, "in_review");
});
test("only draft, changes-requested and unpublished chapters can be submitted", () => {
  for (const s of ["draft", "changes_requested", "unpublished"]) assert.equal(canSubmit(s), true);
  for (const s of ["in_review", "published", "rejected", "scheduled"]) assert.equal(canSubmit(s), false);
});
test("independent chapters are locked in review, when published and once rejected; official ones never", () => {
  assert.equal(canEditPages("independent", "draft"), true);
  for (const s of ["in_review", "published", "rejected"]) { assert.equal(canEditPages("independent", s), false); assert.ok(lockedReason(s).length > 10); }
  assert.equal(canEditPages("official", "published"), true);
});
test("only the official publisher may publish without review", () => { assert.equal(canDirectPublish({ kind: "official" }), true); assert.equal(canDirectPublish({ kind: "independent" }), false); assert.equal(canDirectPublish(undefined), false); });

import { canAppeal, validateAppeal, validateAppealDecision } from "../src/lib/review-utils.js";
test("only revision-required or rejected decisions can be appealed", () => {
  assert.equal(canAppeal("rejected", "rejected"), true); assert.equal(canAppeal("changes_requested", "revision_required"), true);
  assert.equal(canAppeal("published", "approved"), false); assert.equal(canAppeal("in_review", "pending"), false); assert.equal(canAppeal("rejected", "approved"), false);
});
test("appeals need a real explanation and decisions need a response", () => {
  assert.ok(validateAppeal("too short").error); assert.ok(validateAppeal("x".repeat(2001)).error);
  assert.ok(validateAppeal("I believe the lettering issue was fixed in the latest pages, please re-review.").value);
  assert.ok(validateAppealDecision({ outcome: "uphold", response: "no" }).error); assert.ok(validateAppealDecision({ outcome: "maybe", response: "A long enough response." }).error);
  assert.ok(validateAppealDecision({ outcome: "reopen", response: "We will take another look." }).value);
});
