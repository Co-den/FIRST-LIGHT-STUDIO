// Pure rules for the editorial review workflow (guidelines section 9).
export const DECISIONS = { approve: "Approve", approve_minor: "Approve with minor revisions", revision_required: "Revision required", hold: "Put on hold", reject: "Reject" };
export const REVIEW_STATUS = { pending: "Submitted", on_hold: "On hold", approved: "Approved", approved_minor: "Approved with minor revisions", revision_required: "Revision required", rejected: "Rejected", withdrawn: "Withdrawn" };
export const CHAPTER_STATUS_LABEL = { draft: "Draft", in_review: "In review", changes_requested: "Changes requested", rejected: "Rejected", published: "Published", unpublished: "Unpublished", scheduled: "Scheduled" };
export const RESULT = {
  approve: { review: "approved", chapter: "published" },
  approve_minor: { review: "approved_minor", chapter: "published" },
  revision_required: { review: "revision_required", chapter: "changes_requested" },
  hold: { review: "on_hold", chapter: "in_review" },
  reject: { review: "rejected", chapter: "rejected" },
};

const EDITABLE = ["draft", "changes_requested", "unpublished"];
/** A chapter can be (re)submitted only from these states. Rejected chapters are final. */
export const canSubmit = (status) => EDITABLE.includes(status);
/** Official chapters are not reviewed. Independent chapters are locked while in review or published, and once rejected. */
export const canEditPages = (kind, status) => kind === "official" || EDITABLE.includes(status);
export function lockedReason(status) {
  if (status === "in_review") return "This chapter is in review and cannot be edited. Withdraw the submission first.";
  if (status === "published") return "Unpublish this chapter to edit its pages. It will need review again before going live.";
  if (status === "rejected") return "This chapter was rejected and cannot be edited. See the review note, or create a new chapter.";
  return "This chapter cannot be edited right now.";
}

export function validateDecision({ decision, note, checks }) {
  if (!(decision in DECISIONS)) return { error: "Choose a decision." };
  const n = String(note || "").trim();
  if (n.length > 2000) return { error: "The note must be 2000 characters or fewer." };
  const c = { completeness: !!checks?.completeness, rights: !!checks?.rights, editorial: !!checks?.editorial };
  if ((decision === "approve" || decision === "approve_minor") && !(c.completeness && c.rights && c.editorial)) return { error: "Tick all three review checks before approving." };
  if (decision !== "approve" && n.length < 10) return { error: "Add a note of at least 10 characters explaining the decision to the creator." };
  return { value: { decision, note: n, checks: c } };
}

// Appeals (guidelines 16.3)
export const APPEAL_OUTCOMES = { uphold: "Uphold the decision", reopen: "Reopen for a new review" };
export const APPEAL_STATUS = { open: "Open", upheld: "Decision upheld", reopened: "Reopened for review" };
export const canAppeal = (chapterStatus, reviewStatus) => ["changes_requested", "rejected"].includes(chapterStatus) && ["revision_required", "rejected"].includes(reviewStatus);
export function validateAppeal(message) {
  const m = String(message || "").trim();
  if (m.length < 30) return { error: "Explain why you are appealing and what outcome you are asking for, in at least 30 characters." };
  if (m.length > 2000) return { error: "An appeal must be 2000 characters or fewer." };
  return { value: m };
}
export function validateAppealDecision({ outcome, response }) {
  if (!(outcome in APPEAL_OUTCOMES)) return { error: "Choose an outcome." };
  const r = String(response || "").trim();
  if (r.length < 10) return { error: "Add a response of at least 10 characters for the creator." };
  if (r.length > 2000) return { error: "The response must be 2000 characters or fewer." };
  return { value: { outcome, response: r } };
}
