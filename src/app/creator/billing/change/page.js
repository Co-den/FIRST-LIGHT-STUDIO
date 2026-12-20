import Link from "next/link";
import { redirect } from "next/navigation";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { series } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { getOwnPublisher } from "@/lib/creators";
import { BillingError, quoteChange, startPlanChange } from "@/lib/billing";
import { usedBytes } from "@/lib/quota";
import { primaryBtn } from "@/lib/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Change plan", robots: { index: false } };
const money = (m, c) => new Intl.NumberFormat("en-NG", { style: "currency", currency: c }).format(m / 100);
const day = (d) => new Date(d).toLocaleDateString("en-NG", { dateStyle: "medium" });

export default async function ChangePlan({ searchParams }) {
  const sp = await searchParams;
  const planId = String(sp.plan || "");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const publisher = await getOwnPublisher(user.id);
  if (!publisher) redirect("/creator");

  let q = null, problem = sp.error || null;
  try { q = await quoteChange(publisher, planId); } catch (e) { problem = problem || (e instanceof BillingError ? e.message : "This change could not be prepared."); if (!(e instanceof BillingError)) console.error(e); }

  async function confirm() {
    "use server";
    const u = await getCurrentUser();
    let r;
    try { r = await startPlanChange(u, await getOwnPublisher(u.id), planId); }
    catch (e) { redirect(`/creator/billing/change?plan=${encodeURIComponent(planId)}&error=${encodeURIComponent(e instanceof BillingError ? e.message : "Something went wrong. Please try again.")}`); }
    redirect(r.url || "/creator/billing?changed=1");
  }

  let warnings = [];
  if (q) {
    const used = await usedBytes(publisher.id);
    const [{ n }] = await db.select({ n: count() }).from(series).where(eq(series.publisherId, publisher.id));
    if (q.newPlan.storageQuotaMb != null && used > q.newPlan.storageQuotaMb * 1048576) warnings.push(`You are using ${(used / 1048576).toFixed(1)} MB, more than this plan's ${q.newPlan.storageQuotaMb} MB. Nothing is deleted, but uploads are blocked until you are under the limit.`);
    if (q.newPlan.maxSeries != null && n > q.newPlan.maxSeries) warnings.push(`You have ${n} series and this plan allows ${q.newPlan.maxSeries}. Nothing is deleted, but you cannot create new series until you are within the limit.`);
  }
  const rows = q && [
    ["Current plan", `${q.currentPlan.name}, paid until ${day(q.sub.currentPeriodEnd)}`],
    ["Credit for unused time", money(q.quote.creditMinor, q.quote.currency)],
    ["New plan price", `${money(q.newPlan.amountMinor, q.quote.currency)} for ${q.newPlan.name}`],
    ["Due now", q.quote.chargeMinor === 0 ? `No charge${q.quote.waived ? " (small difference waived)" : ""}` : money(q.quote.chargeMinor, q.quote.currency)],
    ...(q.quote.extraDays > 0 ? [["Extra time from leftover credit", `${q.quote.extraDays} days`]] : []),
    ["New plan runs until", day(q.quote.newPeriodEnd)],
  ];
  return (
    <section className="mx-auto max-w-2xl px-5 pb-24 pt-32">
      <Link href="/creator/billing" className="text-sm text-sun">Back to billing</Link>
      <h1 className="mt-2 text-4xl">Change plan</h1>
      {problem && <p role="alert" className="mt-4 rounded-lg border border-red-300/50 p-3 text-red-300">{problem}</p>}
      {q && (
        <>
          <dl className="mt-6 divide-y divide-line rounded-2xl bg-midnight px-5">{rows.map(([k, v]) => <div key={k} className="grid gap-1 py-3 sm:grid-cols-[1fr_1.3fr]"><dt className="font-bold">{k}</dt><dd className="text-mist">{v}</dd></div>)}</dl>
          {warnings.map((w) => <p key={w} role="note" className="mt-4 rounded-lg border border-sun/50 p-3 text-sm">{w}</p>)}
          <ul className="mt-6 grid list-disc gap-2 pl-6 text-sm text-mist marker:text-sun">
            <li>The new plan starts immediately. The unused time on your current plan is credited toward it.</li>
            <li>Plan changes never produce a cash refund. If your credit is bigger than the price, the leftover becomes extra days.</li>
            <li>After the change, the new period is a one-time payment and automatic renewal is off. Renew from the billing page when it ends.</li>
            <li>Your comics, drafts and statistics are never deleted by a plan change.</li>
          </ul>
          <form action={confirm} className="mt-8"><button className={primaryBtn}>{q.quote.chargeMinor === 0 ? "Confirm change" : `Pay ${money(q.quote.chargeMinor, q.quote.currency)} and change`}</button></form>
        </>
      )}
    </section>
  );
}
