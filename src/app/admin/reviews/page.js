import Link from "next/link";
import { getQueue } from "@/lib/reviews";
import { requireAdmin } from "@/lib/guards";
import { REVIEW_STATUS } from "@/lib/review-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Review queue", robots: { index: false } };

export default async function Reviews({ searchParams }) {
  await requireAdmin();
  const { done } = await searchParams;
  const rows = await getQueue();
  return (
    <section className="mx-auto max-w-4xl px-5 pb-24 pt-32">
      <Link href="/admin" className="text-sm text-sun">Back to admin</Link>
      <h1 className="mt-2 text-4xl">Review queue</h1>
      <p className="mt-2 text-sm text-mist">Chapters from independent creators wait here until approved. Oldest first.</p>
      {done && <p role="status" className="mt-4 text-sun">Decision recorded and the creator was emailed.</p>}
      {rows.length === 0 ? <p className="mt-8 text-mist">Nothing is waiting for review.</p> : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {rows.map(({ c, s, p, review }) => (
            <li key={c.id}>
              <Link href={`/admin/reviews/${c.id}`} className="flex flex-wrap items-center justify-between gap-2 py-4 hover:text-sun">
                <span><span className="font-bold">{s.title}</span>, chapter {c.number}: {c.title}<span className="block text-sm text-mist">by {p.displayName}</span></span>
                <span className="text-sm text-mist">{review ? `Round ${review.round} · ${REVIEW_STATUS[review.status]} · ${new Date(review.submittedAt).toLocaleDateString("en-NG")}` : "Submitted"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
