import Link from "next/link";
import { requireAdmin } from "@/lib/guards";
import { listOpenAppeals } from "@/lib/appeals";

export const dynamic = "force-dynamic";
export const metadata = { title: "Appeals", robots: { index: false } };

export default async function Appeals({ searchParams }) {
  await requireAdmin();
  const { done } = await searchParams;
  const rows = await listOpenAppeals();
  return (
    <section className="mx-auto max-w-4xl px-5 pb-24 pt-32">
      <Link href="/admin" className="text-sm text-sun">Back to admin</Link>
      <h1 className="mt-2 text-4xl">Appeals</h1>
      {done && <p role="status" className="mt-4 text-sun">Outcome recorded and the creator was emailed.</p>}
      {rows.length === 0 ? <p className="mt-8 text-mist">No open appeals.</p> : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {rows.map(({ a, c, s, p }) => (
            <li key={a.id}><Link href={`/admin/reviews/${c.id}`} className="block py-4 hover:text-sun"><span className="font-bold">{s.title}</span>, chapter {c.number}: {c.title}<span className="block text-sm text-mist">by {p.displayName} · {new Date(a.createdAt).toLocaleDateString("en-NG")}</span></Link></li>
          ))}
        </ul>
      )}
    </section>
  );
}
