import { and, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { appeals, chapterReviews, chapters, publishers, series, users } from "@/db/schema";
import { canManagePublisherContent, canModerate } from "./permissions";
import { PublishError, loadChapterContext } from "./publishing";
import { audit } from "./audit";
import { notify } from "./notify";
import { canAppeal, validateAppeal, validateAppealDecision, APPEAL_OUTCOMES } from "./review-utils";

const site = () => process.env.NEXT_PUBLIC_SITE_URL || "";

export async function submitAppeal(user, chapterId, message) {
  const ctx = await loadChapterContext(chapterId);
  if (!ctx || !canManagePublisherContent(user, ctx.publisher) || ctx.publisher.kind !== "independent") throw new PublishError("forbidden");
  const [rev] = await db.select().from(chapterReviews).where(eq(chapterReviews.chapterId, chapterId)).orderBy(desc(chapterReviews.round)).limit(1);
  if (!rev || !canAppeal(ctx.chapter.status, rev.status)) throw new PublishError("invalid", "This decision cannot be appealed.");
  const v = validateAppeal(message);
  if (v.error) throw new PublishError("invalid", v.error);
  const made = await db.insert(appeals).values({ reviewId: rev.id, chapterId, submittedBy: user.id, message: v.value }).onConflictDoNothing().returning({ id: appeals.id });
  if (!made.length) throw new PublishError("invalid", "You have already appealed this decision.");
  await audit({ actorId: user.id, action: "appeal.submitted", targetType: "chapter", targetId: chapterId, details: { round: rev.round } });
  if (process.env.CONTACT_INBOX) await notify(process.env.CONTACT_INBOX, `New appeal: ${ctx.series.title}, chapter ${ctx.chapter.number}`, `${ctx.publisher.displayName} appealed a review decision.\n\n${site()}/admin/reviews/${chapterId}`);
}

/** Where practical, someone other than the original decision-maker reviews the appeal. */
export async function decideAppeal(admin, appealId, input) {
  if (!canModerate(admin)) throw new PublishError("forbidden");
  const [a] = await db.select().from(appeals).where(and(eq(appeals.id, appealId), eq(appeals.status, "open"))).limit(1);
  if (!a) throw new PublishError("invalid", "This appeal is not open.");
  const [rev] = await db.select().from(chapterReviews).where(eq(chapterReviews.id, a.reviewId)).limit(1);
  if (rev?.decidedBy === admin.id) {
    const [{ n }] = await db.select({ n: count() }).from(users).where(and(eq(users.role, "admin"), eq(users.status, "active")));
    if (n > 1) throw new PublishError("invalid", "Another admin should review this appeal, since you made the original decision.");
  }
  const v = validateAppealDecision(input);
  if (v.error) throw new PublishError("invalid", v.error);
  const ctx = await loadChapterContext(a.chapterId);
  const reopen = v.value.outcome === "reopen";
  if (reopen && !["changes_requested", "rejected"].includes(ctx.chapter.status)) throw new PublishError("invalid", "This chapter can no longer be reopened.");
  const claimed = await db.update(appeals).set({ status: reopen ? "reopened" : "upheld", decidedBy: admin.id, decidedAt: new Date(), response: v.value.response }).where(and(eq(appeals.id, a.id), eq(appeals.status, "open"))).returning({ id: appeals.id });
  if (!claimed.length) throw new PublishError("invalid", "This appeal was already decided.");
  if (reopen) {
    await db.update(chapters).set({ status: "in_review", updatedAt: new Date() }).where(eq(chapters.id, a.chapterId));
    await db.insert(chapterReviews).values({ chapterId: a.chapterId, round: (rev?.round ?? 0) + 1, status: "pending", submittedBy: a.submittedBy, note: null });
  }
  await audit({ actorId: admin.id, action: "appeal.decided", targetType: "chapter", targetId: a.chapterId, details: { outcome: v.value.outcome } });
  const [owner] = await db.select().from(users).where(eq(users.id, a.submittedBy)).limit(1);
  await notify(owner.email, `Your appeal for "${ctx.chapter.title}": ${APPEAL_OUTCOMES[v.value.outcome]}`, `${v.value.response}\n\n${reopen ? "Your chapter has been reopened and is back in the review queue.\n\n" : ""}Details: ${site()}/creator/chapters/${a.chapterId}`);
}

export const appealsForChapter = (chapterId) => db.select().from(appeals).where(eq(appeals.chapterId, chapterId)).orderBy(desc(appeals.createdAt));

export async function listOpenAppeals() {
  return db.select({ a: appeals, c: chapters, s: series, p: publishers }).from(appeals).innerJoin(chapters, eq(appeals.chapterId, chapters.id)).innerJoin(series, eq(chapters.seriesId, series.id)).innerJoin(publishers, eq(series.publisherId, publishers.id)).where(eq(appeals.status, "open")).orderBy(appeals.createdAt).limit(200);
}
