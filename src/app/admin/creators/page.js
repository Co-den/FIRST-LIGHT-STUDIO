import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { publishers, users } from "@/db/schema";
import { requireAdmin } from "@/lib/guards";
import { getCurrentUser } from "@/lib/session";
import { setCreatorApproval, setUserStatus } from "@/lib/moderation";
import { getLatestSubscription } from "@/lib/billing";
import { subscriptionIsActive } from "@/lib/permissions";
import { finish } from "@/lib/action-result";
import { inputCls } from "@/lib/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Creators", robots: { index: false } };
const PATH = "/admin/creators";

export default async function Creators({ searchParams }) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const rows = await db.select({ u: users, p: publishers }).from(publishers).innerJoin(users, eq(publishers.ownerUserId, users.id)).where(eq(publishers.kind, "independent"))
    .orderBy(sql`case when ${publishers.approvalStatus} = 'pending' then 0 else 1 end`, desc(users.createdAt)).limit(100);
  const subs = await Promise.all(rows.map((r) => getLatestSubscription(r.p.id)));

  async function suspend(fd) {
    "use server";
    const to = String(fd.get("status"));
    await finish(PATH, async () => setUserStatus(await getCurrentUser(), String(fd.get("id")), to), to === "suspended" ? "Account suspended." : "Account reactivated.");
  }
  async function approval(fd) {
    "use server";
    const decision = String(fd.get("decision"));
    await finish(PATH, async () => setCreatorApproval(await getCurrentUser(), String(fd.get("id")), decision, fd.get("note")), decision === "approved" ? "Creator approved and emailed." : "Creator declined and emailed.");
  }
  return (
    <section className="mx-auto max-w-4xl px-5 pb-24 pt-32">
      <Link href="/admin" className="text-sm text-sun">Back to admin</Link>
      <h1 className="mt-2 text-4xl">Creators</h1>
      <p className="mt-2 text-sm text-mist">New accounts wait here. A creator can prepare drafts at once, but cannot submit chapters until approved.</p>
      {ok && <p role="status" className="mt-4 rounded-lg border border-sun/50 p-3 text-sun">{ok}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg border border-red-300/50 p-3 text-red-300">{error}</p>}
      {rows.length === 0 ? <p className="mt-6 text-mist">No creators yet.</p> : (
        <ul className="mt-6 grid gap-4">{rows.map(({ u, p }, i) => (
          <li key={p.id} className="rounded-2xl bg-midnight p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-bold">{p.displayName} <span className={`ml-2 text-xs ${p.approvalStatus === "approved" ? "text-sun" : p.approvalStatus === "declined" ? "text-red-300" : "text-white"}`}>{p.approvalStatus}</span></p>
                <p className="text-sm text-mist">{u.email} · account {u.status} · {p.country || "country not given"} · {subscriptionIsActive(subs[i]) ? `subscribed until ${new Date(subs[i].currentPeriodEnd).toLocaleDateString("en-NG")}` : "no active subscription"}</p>
                {p.portfolioUrl?.startsWith("https://") && <p className="text-sm"><a href={p.portfolioUrl} rel="noopener noreferrer nofollow" className="text-sun underline">Portfolio</a></p>}
              </div>
              <form action={suspend}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="status" value={u.status === "active" ? "suspended" : "active"} />
                <button className={`border px-3 py-1 text-sm ${u.status === "active" ? "border-red-300/60 text-red-300" : "border-white/30"}`}>{u.status === "active" ? "Suspend" : "Reactivate"}</button></form>
            </div>
            {p.creativeFocus && <p className="mt-3 text-sm text-mist"><strong className="text-white">Creative focus:</strong> {p.creativeFocus}</p>}
            {p.bio && <p className="mt-1 text-sm text-mist"><strong className="text-white">Bio:</strong> {p.bio}</p>}
            <form action={approval} className="mt-4 flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={p.id} />
              <label className="text-sm">Decision<select name="decision" defaultValue={p.approvalStatus === "declined" ? "declined" : "approved"} className={`${inputCls} !mt-1`}><option value="approved">Approve</option><option value="declined">Decline</option></select></label>
              <label className="text-sm">Note (required to decline)<input name="note" maxLength={500} defaultValue={p.approvalStatus === "declined" ? p.approvalNote || "" : ""} className={`${inputCls} !mt-1 w-64`} /></label>
              <button className="rounded-md bg-sun px-4 py-2 text-sm font-bold text-white">Save decision</button>
            </form>
          </li>
        ))}</ul>
      )}
    </section>
  );
}
