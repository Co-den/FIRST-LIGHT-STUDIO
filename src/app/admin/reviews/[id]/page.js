import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/guards";
import { getCurrentUser } from "@/lib/session";
import { PublishError } from "@/lib/publishing";
import { decideReview, getReviewDetail } from "@/lib/reviews";
import { appealsForChapter, decideAppeal } from "@/lib/appeals";
import { AGE_LABELS } from "@/lib/genres";
import { DECISIONS, REVIEW_STATUS, APPEAL_OUTCOMES, APPEAL_STATUS } from "@/lib/review-utils";
import { inputCls, primaryBtn } from "@/lib/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Review chapter", robots: { index: false } };

export default async function ReviewDetail({ params, searchParams }) {
  const { id } = await params;
  const { error } = await searchParams;
  await requireAdmin();
  const d = await getReviewDetail(id);
  if (!d || d.publisher.kind !== "independent") notFound();
  const { chapter: c, series: s, publisher: p } = d;
  const open = c.status === "in_review";
  const appealList = await appealsForChapter(id);
  const openAppeal = appealList.find((a) => a.status === "open");

  async function decide(fd) {
    "use server";
    let err = null;
    try {
      await decideReview(await getCurrentUser(), id, { decision: fd.get("decision"), note: fd.get("note"), checks: { completeness: fd.get("c1") === "on", rights: fd.get("c2") === "on", editorial: fd.get("c3") === "on" } });
    } catch (e) { err = e instanceof PublishError ? e.message : "Something went wrong."; if (!(e instanceof PublishError)) console.error(e); }
    revalidatePath("/", "layout");
    redirect(err ? `/admin/reviews/${id}?error=${encodeURIComponent(err)}` : "/admin/reviews?done=1");
  }
  async function decideAppealAction(fd) {
    "use server";
    let err = null;
    try { await decideAppeal(await getCurrentUser(), String(fd.get("appealId")), { outcome: fd.get("outcome"), response: fd.get("response") }); }
    catch (e) { err = e instanceof PublishError ? e.message : "Something went wrong."; if (!(e instanceof PublishError)) console.error(e); }
    revalidatePath("/", "layout");
    redirect(err ? `/admin/reviews/${id}?error=${encodeURIComponent(err)}` : "/admin/appeals?done=1");
  }
  const box = "rounded-2xl bg-midnight p-5";
  return (
    <section className="mx-auto max-w-4xl px-5 pb-24 pt-32">
      <Link href="/admin/reviews" className="text-sm text-sun">Back to queue</Link>
      <h1 className="mt-2 text-3xl sm:text-4xl">{s.title}, chapter {c.number}: {c.title}</h1>
      <p className="mt-1 text-sm text-mist">Status: <strong className="text-white">{c.status}</strong> · {d.pages.length} pages</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className={box}>
          <h2 className="text-lg">Series</h2>
          <p className="mt-2 text-sm text-mist">{s.synopsis || "No synopsis."}</p>
          <p className="mt-2 text-sm text-mist">{AGE_LABELS[s.ageRating]} · {(s.genres || []).join(", ") || "no genres"}</p>
          {(s.contentWarnings || []).length > 0 && <p className="mt-2 text-sm text-mist">Content warnings: {s.contentWarnings.join(" · ")}</p>}
          <p className="mt-2 text-sm text-mist">Generative AI: {s.aiStatus === "used" ? `${(s.aiUse || []).join(", ")}${s.aiNote ? `. ${s.aiNote}` : ""}` : s.aiStatus === "none" ? "none declared" : "not declared"}</p>
          {(s.scriptureRefs || []).length > 0 && <p className="mt-2 text-sm text-mist">Scripture: {s.scriptureRefs.join(" · ")}</p>}
          {s.description && <p className="mt-2 whitespace-pre-line text-sm text-mist">{s.description}</p>}
        </div>
        <div className={box}>
          <h2 className="text-lg">Creator</h2>
          <p className="mt-2 text-sm text-mist"><strong className="text-white">{p.displayName}</strong> ({d.owner?.email})</p>
          {p.creativeFocus && <p className="mt-2 text-sm text-mist"><strong className="text-white">Creative focus:</strong> {p.creativeFocus}</p>}
          {p.bio && <p className="mt-2 text-sm text-mist">{p.bio}</p>}
        </div>
      </div>

      {d.history.length > 0 && (
        <div className={`${box} mt-4`}>
          <h2 className="text-lg">Review history</h2>
          <ul className="mt-2 grid gap-2 text-sm text-mist">{d.history.map((r) => <li key={r.id}>Round {r.round}: <strong className="text-white">{REVIEW_STATUS[r.status]}</strong>{r.note ? `. ${r.note}` : ""}</li>)}</ul>
        </div>
      )}

      {appealList.length > 0 && (
        <div className={`${box} mt-4`}>
          <h2 className="text-lg">Appeals</h2>
          {appealList.map((a) => (
            <div key={a.id} className="mt-3 text-sm text-mist">
              <p><strong className="text-white">{APPEAL_STATUS[a.status]}.</strong> Creator wrote: {a.message}</p>
              {a.response && <p className="mt-1">Response: {a.response}</p>}
              {a.status === "open" && (
                <form action={decideAppealAction} className="mt-3 grid gap-3">
                  <input type="hidden" name="appealId" value={a.id} />
                  <label className="font-bold">Outcome<select name="outcome" className={inputCls}>{Object.entries(APPEAL_OUTCOMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                  <label className="font-bold">Response to the creator<textarea name="response" rows={3} required minLength={10} maxLength={2000} className={inputCls} /></label>
                  <button className={`${primaryBtn} justify-self-start`}>Record appeal outcome</button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      <h2 className="mt-8 text-2xl">Pages</h2>
      <div className="mt-3 max-h-[70vh] overflow-y-auto rounded-xl bg-black">
        {d.pages.map((pg, i) => <Image key={pg.id} src={pg.url} alt={`Page ${i + 1}`} width={pg.width} height={pg.height} sizes="(max-width: 896px) 100vw, 896px" loading="lazy" className="mx-auto block h-auto w-full max-w-[720px]" />)}
      </div>

      <h2 className="mt-10 text-2xl">Decision</h2>
      {error && <p role="alert" className="mt-3 text-red-300">{error}</p>}
      {!open ? <p className="mt-3 text-mist">This chapter is not waiting for review.</p> : (
        <form action={decide} className={`${box} mt-3 grid gap-4`}>
          <fieldset className="grid gap-2 text-sm">
            <legend className="font-bold">Review checks (all three are required to approve)</legend>
            <label className="flex gap-3"><input type="checkbox" name="c1" /> Completeness: required materials, metadata and declarations are provided.</label>
            <label className="flex gap-3"><input type="checkbox" name="c2" /> Content and rights: consistent with the Christian publishing mission, content restrictions and rights obligations.</label>
            <label className="flex gap-3"><input type="checkbox" name="c3" /> Editorial and technical: readability, artwork, storytelling, continuity and suitability for the audience.</label>
          </fieldset>
          <label className="font-bold">Decision<select name="decision" className={inputCls}>{Object.entries(DECISIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="font-bold">Note to the creator (required for every decision except plain approval)<textarea name="note" rows={4} maxLength={2000} className={inputCls} /></label>
          <p className="text-xs text-mist">Approval publishes the chapter immediately, after re-checking the creator&apos;s subscription. The creator is emailed the decision and your note.</p>
          <button className={`${primaryBtn} justify-self-start`}>Record decision</button>
        </form>
      )}
    </section>
  );
}
