import { and, asc, desc, eq, inArray, max } from "drizzle-orm";
import { db } from "@/db";
import { chapterPages, chapterReviews, chapters, publishers, series, users } from "@/db/schema";
import { canModerate, canPublish, PUBLISH_REASONS, canManagePublisherContent } from "./permissions";
import { getLatestSubscription } from "./billing";
import { hasAcceptedTerms } from "./terms";
import { audit } from "./audit";
import { sendEmail } from "./email";
import { PublishError, loadChapterContext } from "./publishing";
import { DECISIONS, REVIEW_STATUS, RESULT, canSubmit, validateDecision } from "./review-utils";

const site = () => process.env.NEXT_PUBLIC_SITE_URL || "";
async function tryEmail(to, subject, text) {
  try { await sendEmail({ to, subject, text }); } catch (e) { console.error("review email failed:", e.message); }
}

/** Creator submits a chapter. Requires everything publishing used to require; publication itself waits for an admin. */
export async function submitForReview(user, chapterId) {
  const ctx = await loadChapterContext(chapterId);
  if (!ctx || !canManagePublisherContent(user, ctx.publisher)) throw new PublishError("forbidden");
  if (ctx.publisher.kind !== "independent") throw new PublishError("invalid", "Official chapters are published directly.");
  if (ctx.series.status === "removed") throw new PublishError("invalid", "This series has been removed.");
  if (ctx.series.aiStatus === "undeclared") throw new PublishError("invalid", "Declare whether generative AI was used (in Series details) before submitting.");
  const verdict = canPublish(user, ctx.publisher, await getLatestSubscription(ctx.publisher.id), new Date(), { termsAccepted: await hasAcceptedTerms(user.id) });
  if (!verdict.allowed) throw new PublishError(verdict.reason, PUBLISH_REASONS[verdict.reason]);
  if (!canSubmit(ctx.chapter.status)) throw new PublishError("invalid", "This chapter cannot be submitted from its current status.");
  const [anyPage] = await db.select({ id: chapterPages.id }).from(chapterPages).where(eq(chapterPages.chapterId, chapterId)).limit(1);
  if (!anyPage) throw new PublishError("invalid", "Upload at least one page first.");
  const claimed = await db.update(chapters).set({ status: "in_review", updatedAt: new Date() }).where(and(eq(chapters.id, chapterId), inArray(chapters.status, ["draft", "changes_requested", "unpublished"]))).returning({ id: chapters.id });
  if (!claimed.length) throw new PublishError("invalid", "This chapter was already submitted.");
  const [{ r }] = await db.select({ r: max(chapterReviews.round) }).from(chapterReviews).where(eq(chapterReviews.chapterId, chapterId));
  const round = (r ?? 0) + 1;
  await db.insert(chapterReviews).values({ chapterId, round, status: "pending", submittedBy: user.id });
  await audit({ actorId: user.id, action: "chapter.submitted", targetType: "chapter", targetId: chapterId, details: { round } });
  await tryEmail(user.email, `We received "${ctx.chapter.title}"`, `Your chapter "${ctx.chapter.title}" (${ctx.series.title}) was submitted for editorial review.\n\nYou will receive an email with the decision. You can follow its status here: ${site()}/creator/chapters/${chapterId}`);
}

export async function withdrawSubmission(user, chapterId) {
  const ctx = await loadChapterContext(chapterId);
  if (!ctx || !canManagePublisherContent(user, ctx.publisher)) throw new PublishError("forbidden");
  const claimed = await db.update(chapters).set({ status: "draft", updatedAt: new Date() }).where(and(eq(chapters.id, chapterId), eq(chapters.status, "in_review"))).returning({ id: chapters.id });
  if (!claimed.length) throw new PublishError("invalid", "This chapter is not in review.");
  await db.update(chapterReviews).set({ status: "withdrawn", decidedAt: new Date() }).where(and(eq(chapterReviews.chapterId, chapterId), inArray(chapterReviews.status, ["pending", "on_hold"])));
  await audit({ actorId: user.id, action: "chapter.withdrawn", targetType: "chapter", targetId: chapterId });
}

/** Admin decision. Approval re-checks the creator's subscription, so a lapsed plan cannot be bypassed by a slow review. */
export async function decideReview(admin, chapterId, input) {
  if (!canModerate(admin)) throw new PublishError("forbidden");
  const ctx = await loadChapterContext(chapterId);
  if (!ctx || ctx.publisher.kind !== "independent") throw new PublishError("invalid", "Only independent submissions are reviewed.");
  const [rev] = await db.select().from(chapterReviews).where(and(eq(chapterReviews.chapterId, chapterId), inArray(chapterReviews.status, ["pending", "on_hold"]))).orderBy(desc(chapterReviews.round)).limit(1);
  if (!rev || ctx.chapter.status !== "in_review") throw new PublishError("invalid", "No submission is waiting for review.");
  const v = validateDecision(input);
  if (v.error) throw new PublishError("invalid", v.error);
  const { decision, note, checks } = v.value, out = RESULT[decision];
  const [owner] = await db.select().from(users).where(eq(users.id, ctx.publisher.ownerUserId)).limit(1);
  if (out.chapter === "published") {
    const ok = canPublish(owner, ctx.publisher, await getLatestSubscription(ctx.publisher.id), new Date(), { termsAccepted: await hasAcceptedTerms(owner.id) });
    if (!ok.allowed) throw new PublishError("invalid", `The creator cannot publish right now (${PUBLISH_REASONS[ok.reason] || ok.reason}). Put the submission on hold instead.`);
  }
  const claimed = await db.update(chapterReviews).set({ status: out.review, decidedBy: admin.id, decidedAt: new Date(), note: note || null, checks }).where(and(eq(chapterReviews.id, rev.id), inArray(chapterReviews.status, ["pending", "on_hold"]))).returning({ id: chapterReviews.id });
  if (!claimed.length) throw new PublishError("invalid", "This submission was already decided.");
  const now = new Date();
  await db.update(chapters).set({ status: out.chapter, ...(out.chapter === "published" && { publishedAt: now }), updatedAt: now }).where(eq(chapters.id, chapterId));
  if (out.chapter === "published") await db.update(series).set({ status: "ongoing" }).where(and(eq(series.id, ctx.series.id), eq(series.status, "draft")));
  await audit({ actorId: admin.id, action: "review.decided", targetType: "chapter", targetId: chapterId, details: { decision, round: rev.round } });
  await tryEmail(owner.email, `"${ctx.chapter.title}": ${REVIEW_STATUS[out.review]}`, `Decision on your chapter "${ctx.chapter.title}" (${ctx.series.title}): ${DECISIONS[decision]}.\n\n${note ? `Note from the editorial team:\n${note}\n\n` : ""}${out.chapter === "published" ? `It is now live. ` : ""}Details: ${site()}/creator/chapters/${chapterId}`);
}

export async function getQueue() {
  const rows = await db.select({ c: chapters, s: series, p: publishers }).from(chapters).innerJoin(series, eq(chapters.seriesId, series.id)).innerJoin(publishers, eq(series.publisherId, publishers.id)).where(eq(chapters.status, "in_review")).orderBy(asc(chapters.updatedAt)).limit(200);
  const ids = rows.map((r) => r.c.id);
  const revs = ids.length ? await db.select().from(chapterReviews).where(and(inArray(chapterReviews.chapterId, ids), inArray(chapterReviews.status, ["pending", "on_hold"]))) : [];
  return rows.map((r) => ({ ...r, review: revs.find((x) => x.chapterId === r.c.id) }));
}

export async function getReviewDetail(chapterId) {
  const ctx = await loadChapterContext(chapterId);
  if (!ctx) return null;
  const [owner] = await db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, ctx.publisher.ownerUserId)).limit(1);
  const pages = await db.select().from(chapterPages).where(eq(chapterPages.chapterId, chapterId)).orderBy(asc(chapterPages.position));
  const history = await db.select().from(chapterReviews).where(eq(chapterReviews.chapterId, chapterId)).orderBy(desc(chapterReviews.round));
  return { ...ctx, owner, pages, history };
}
