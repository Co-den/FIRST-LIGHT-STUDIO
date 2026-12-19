import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { chapterPages, chapterReviews, chapters, publishers, series } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { canManagePublisherContent } from "@/lib/permissions";
import ChapterEditor from "@/components/ChapterEditor";
import ChapterMetaForm from "@/components/ChapterMetaForm";
import AppealBox from "@/components/AppealBox";
import { appealsForChapter, submitAppeal } from "@/lib/appeals";
import { PublishError } from "@/lib/publishing";
import { canAppeal } from "@/lib/review-utils";
import { getCurrentUser as currentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { saveChapter, removeChapter } from "@/app/manage-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Chapter", robots: { index: false } };

export default async function CreatorChapter({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [row] = await db.select({ c: chapters, s: series, p: publishers }).from(chapters)
    .innerJoin(series, eq(chapters.seriesId, series.id)).innerJoin(publishers, eq(series.publisherId, publishers.id)).where(eq(chapters.id, id)).limit(1);
  if (!row || !canManagePublisherContent(user, row.p)) notFound();
  const [review] = await db.select().from(chapterReviews).where(eq(chapterReviews.chapterId, id)).orderBy(desc(chapterReviews.round)).limit(1);
  const appealList = await appealsForChapter(id);
  const appeal = review ? appealList.find((a) => a.reviewId === review.id) : null;
  async function appealAction(fd) {
    "use server";
    let err = null;
    try { await submitAppeal(await currentUser(), id, fd.get("message")); } catch (e) { err = e instanceof PublishError ? e.message : "Something went wrong."; if (!(e instanceof PublishError)) console.error(e); }
    revalidatePath(`/creator/chapters/${id}`);
    redirect(err ? `/creator/chapters/${id}?appeal_error=${encodeURIComponent(err)}` : `/creator/chapters/${id}?appealed=1`);
  }
  const pages = await db.select().from(chapterPages).where(eq(chapterPages.chapterId, id)).orderBy(asc(chapterPages.position));
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-36">
      <Link href={`/creator/series/${row.s.id}`} className="text-sm text-sun">Back to {row.s.title}</Link>
      <h1 className="mt-2 font-display text-5xl">Ch. {row.c.number}: {row.c.title}</h1>
      <ChapterMetaForm chapter={row.c} sp={sp} action={saveChapter.bind(null, id, `/creator/chapters/${id}`)} deleteAction={removeChapter.bind(null, id, `/creator/chapters/${id}`, `/creator/series/${row.s.id}`)} />
      <AppealBox eligible={!!review && canAppeal(row.c.status, review.status)} appeal={appeal} action={appealAction} sp={sp} />
      <ChapterEditor chapterId={id} publisherId={row.p.id} initialStatus={row.c.status} mode="review" review={review ? { status: review.status, note: review.note, round: review.round } : null}
        initialPages={pages.map((p) => ({ url: p.url, storageKey: p.storageKey, width: p.width, height: p.height, bytes: p.bytes }))} />
    </section>
  );
}
