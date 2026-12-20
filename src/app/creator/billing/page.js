import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, plans } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { getOwnPublisher } from "@/lib/creators";
import { BillingError, cancelRenewal, confirmReference, getLatestSubscription, reconcilePending, startCheckout } from "@/lib/billing";
import { subscriptionIsActive } from "@/lib/permissions";
import { primaryBtn } from "@/lib/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Billing", robots: { index: false } };
const money = (minor, cur) => new Intl.NumberFormat("en-NG", { style: "currency", currency: cur }).format(minor / 100);

export default async function Billing({ searchParams }) {
  const sp = await searchParams;
  const { error, cancelled, changed } = sp;
  const reference = sp.reference || sp.trxref;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const publisher = await getOwnPublisher(user.id);
  if (!publisher) redirect("/creator");
  let outcome = null;
  if (reference) { try { outcome = await confirmReference(publisher, reference); } catch (e) { console.error("payment confirmation failed", e.message); outcome = { state: "unknown", message: "We could not confirm this payment yet. Please refresh in a moment." }; } }
  try { await reconcilePending({ publisherId: publisher.id }); } catch (e) { console.error("reconcile failed", e.message); }
  const sub = await getLatestSubscription(publisher.id);
  const active = subscriptionIsActive(sub);
  const planList = await db.select().from(plans).where(eq(plans.active, true));
  const history = await db.select().from(payments).where(eq(payments.publisherId, publisher.id)).orderBy(desc(payments.createdAt)).limit(24);

  async function subscribe(fd) {
    "use server";
    const u = await getCurrentUser();
    let url;
    try { url = await startCheckout(u, await getOwnPublisher(u.id), String(fd.get("planId"))); }
    catch (e) { redirect(`/creator/billing?error=${e instanceof BillingError ? encodeURIComponent(e.message) : "1"}`); }
    redirect(url);
  }
  async function cancel(fd) {
    "use server";
    const u = await getCurrentUser();
    const r = fd.get("confirm") === "on" ? await cancelRenewal(u, await getOwnPublisher(u.id)) : { error: "Tick the box to confirm." };
    redirect(r.error ? `/creator/billing?error=${encodeURIComponent(r.error)}` : "/creator/billing?cancelled=1");
  }
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-36">
      <Link href="/creator" className="text-sm text-sun">Back to dashboard</Link>
      <h1 className="mt-2 font-display text-5xl">Billing</h1>
      {outcome && <p role={outcome.state === "success" ? "status" : "alert"} className={`mt-4 rounded-lg border p-3 ${outcome.state === "success" ? "border-sun/50 text-sun" : outcome.state === "pending" ? "border-line" : "border-red-300/50 text-red-300"}`}>{outcome.message}</p>}
      {changed && <p role="status" className="mt-4 rounded-lg border border-sun/50 p-3 text-sun">Your plan has been changed.</p>}
      {cancelled && <p role="status" className="mt-4 rounded-lg border border-sun/50 p-3 text-sun">Renewal cancelled. You keep publishing access until the end of the paid period.</p>}
      {error && <p role="alert" className="mt-4 text-red-300">{error === "1" ? "Could not start checkout. Try again." : error}</p>}
      <p className="mt-6">{active ? <>Status: <strong>active</strong>, paid until {new Date(sub.currentPeriodEnd).toLocaleDateString("en-NG")}{sub.status === "cancelled" ? " (will not renew)" : ""}.</>
        : sub ? <>Status: <strong>{sub.status === "past_due" ? "payment failed" : "expired"}</strong>. Renew to publish again.</> : <>No subscription yet.</>}</p>
      {active && sub.status === "active" && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-mist">Cancel renewal</summary>
          <form action={cancel} className="mt-3 grid gap-3">
            <p className="text-mist">Your subscription will not renew. Publishing stays available until {new Date(sub.currentPeriodEnd).toLocaleDateString("en-NG")}. Your comics and drafts are never deleted.</p>
            <label className="flex gap-3"><input type="checkbox" name="confirm" required /> I want to cancel automatic renewal.</label>
            <button className="justify-self-start rounded-md border border-red-300/60 px-4 py-2 font-bold text-red-300">Cancel renewal</button>
          </form>
        </details>
      )}
      <h2 className="mt-10 font-display text-3xl">Plans</h2>
      {planList.length === 0 ? <p className="mt-3 text-mist">No plans are available yet.</p> : (
        <ul className="mt-3 grid gap-4">{planList.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-midnight p-4">
            <span><strong className="font-head">{p.name}</strong> <span className="text-mist">{money(p.amountMinor, p.currency)} / {p.interval === "annual" ? "year" : "month"}</span>
              {Array.isArray(p.benefits) && p.benefits.length > 0 && <span className="block text-sm text-mist">{p.benefits.join(" · ")}</span>}</span>
            {active && sub.planId !== p.id ? <Link href={`/creator/billing/change?plan=${p.id}`} className="btn">Change to this plan</Link>
              : active && sub.status === "active" && p.providerPlanCode ? <span className="text-sm text-sun">Current plan, renews automatically</span>
              : <form action={subscribe}><input type="hidden" name="planId" value={p.id} /><button className={primaryBtn}>{active ? "Renew early" : "Subscribe"}</button></form>}
          </li>))}</ul>
      )}
      <h2 className="mt-10 font-display text-3xl">Payment history</h2>
      {history.length === 0 ? <p className="mt-3 text-mist">No payments yet.</p> : (
        <ul className="mt-3 divide-y divide-white/10 border-y border-white/10 text-sm">{history.map((h) => <li key={h.id} className="flex justify-between py-3"><span>{new Date(h.paidAt || h.createdAt).toLocaleDateString("en-NG")} · {h.reference}</span><span>{money(h.amountMinor, h.currency)} · {h.status}</span></li>)}</ul>
      )}
    </section>
  );
}
