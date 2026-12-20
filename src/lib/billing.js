import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments, plans, publishers, subscriptions, users } from "@/db/schema";
import { chargeMatchesPlan, paymentOutcome, periodEnd } from "./billing-utils";
import { subscriptionIsActive } from "./permissions";
import { rateLimit } from "./ratelimit";
import { audit } from "./audit";

const PAYSTACK = "https://api.paystack.co";
const auth = () => ({ Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" });
const SETTLED = ["active", "cancelled", "past_due", "expired"];

/** Latest non-pending subscription. Nulls last so a pending checkout never hides a paid plan. */
export async function getLatestSubscription(publisherId) {
  const [s] = await db.select().from(subscriptions)
    .where(and(eq(subscriptions.publisherId, publisherId), inArray(subscriptions.status, SETTLED)))
    .orderBy(sql`${subscriptions.currentPeriodEnd} desc nulls last`).limit(1);
  return s || null;
}

export async function startCheckout(user, publisher, planId) {
  if (!user || !publisher || publisher.ownerUserId !== user.id || publisher.kind !== "independent") throw new Error("forbidden");
  if (!(await rateLimit(`checkout:${user.id}`, 10, 3600)).ok) throw new Error("Too many attempts.");
  const [plan] = await db.select().from(plans).where(and(eq(plans.id, planId), eq(plans.active, true))).limit(1);
  if (!plan) throw new Error("That plan is not available.");
  const reference = `fl_${randomUUID()}`;
  await db.insert(subscriptions).values({ publisherId: publisher.id, planId: plan.id, status: "pending", providerRef: reference });
  const body = { email: user.email, amount: plan.amountMinor, currency: plan.currency, reference, metadata: { publisherId: publisher.id, planId: plan.id },
    ...(plan.providerPlanCode && { plan: plan.providerPlanCode }),
    ...(process.env.NEXT_PUBLIC_SITE_URL && { callback_url: `${process.env.NEXT_PUBLIC_SITE_URL}/creator/billing` }) };
  const res = await fetch(`${PAYSTACK}/transaction/initialize`, { method: "POST", headers: auth(), body: JSON.stringify(body) });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.status) throw new Error("Could not start checkout.");
  return json.data.authorization_url;
}

async function findSubscriptionForCustomer(email, planCode, statuses = SETTLED) {
  const rows = await db.select({ s: subscriptions, plan: plans }).from(users)
    .innerJoin(publishers, eq(publishers.ownerUserId, users.id)).innerJoin(subscriptions, eq(subscriptions.publisherId, publishers.id))
    .innerJoin(plans, eq(subscriptions.planId, plans.id))
    .where(and(eq(users.email, String(email).toLowerCase()), eq(plans.providerPlanCode, planCode), inArray(subscriptions.status, statuses)))
    .orderBy(desc(subscriptions.createdAt)).limit(1);
  return rows[0] || null;
}

async function onChargeSuccess(d) {
  // Never trust the webhook body alone: confirm the transaction with Paystack.
  const res = await fetch(`${PAYSTACK}/transaction/verify/${encodeURIComponent(d.reference)}`, { headers: auth() });
  const v = (await res.json().catch(() => null))?.data;
  if (!res.ok || v?.status !== "success" || v.amount !== d.amount) { console.error("paystack verify mismatch", d.reference); return; }

  let found;
  const [pending] = await db.select({ s: subscriptions, plan: plans }).from(subscriptions).innerJoin(plans, eq(subscriptions.planId, plans.id)).where(eq(subscriptions.providerRef, d.reference)).limit(1);
  found = pending || (d.plan?.plan_code && d.customer?.email ? await findSubscriptionForCustomer(d.customer.email, d.plan.plan_code) : null);
  if (!found) { console.error("no subscription for charge", d.reference); return; }
  const { s, plan } = found;
  if (!chargeMatchesPlan(v, plan)) { console.error("amount or currency mismatch", d.reference); return; }

  const inserted = await db.insert(payments).values({ subscriptionId: s.id, publisherId: s.publisherId, reference: d.reference, amountMinor: v.amount, currency: v.currency, feesMinor: typeof v.fees === "number" ? v.fees : null, status: "success", paidAt: new Date(v.paid_at || Date.now()) })
    .onConflictDoNothing({ target: payments.reference }).returning({ id: payments.id });
  if (inserted.length === 0) return; // already processed, webhook retries are safe

  const now = new Date();
  const base = s.currentPeriodEnd && new Date(s.currentPeriodEnd) > now ? new Date(s.currentPeriodEnd) : now;
  await db.update(subscriptions).set({ status: "active", startedAt: s.startedAt || now, currentPeriodEnd: periodEnd(base, plan.interval), cancelledAt: null, updatedAt: now }).where(eq(subscriptions.id, s.id));
  await audit({ action: "subscription.activated", targetType: "subscription", targetId: s.id, details: { reference: d.reference, amountMinor: v.amount, source: d.source || "paystack_webhook" } });
}

async function setCustomerStatus(d, status) {
  const code = d.plan?.plan_code, email = d.customer?.email;
  if (!code || !email) return;
  const found = await findSubscriptionForCustomer(email, code);
  if (!found) return;
  await db.update(subscriptions).set({ status, cancelledAt: status === "cancelled" ? new Date() : null, updatedAt: new Date() }).where(eq(subscriptions.id, found.s.id));
  await audit({ action: `subscription.${status}`, targetType: "subscription", targetId: found.s.id, details: { source: "paystack_webhook" } });
}

/** Paystack sends the codes needed to cancel a recurring subscription. */
async function storeSubscriptionCodes(d) {
  const code = d.plan?.plan_code, email = d.customer?.email;
  if (!code || !email || !d.subscription_code) return;
  const found = await findSubscriptionForCustomer(email, code, [...SETTLED, "pending"]);
  if (!found) return;
  await db.update(subscriptions).set({ providerSubCode: d.subscription_code, providerEmailToken: d.email_token || null, updatedAt: new Date() }).where(eq(subscriptions.id, found.s.id));
}

/** A refund is recorded, but access is not revoked automatically. An admin decides. */
async function onRefund(d) {
  const ref = d.transaction_reference;
  if (!ref) return;
  const r = await db.update(payments).set({ status: "refunded" }).where(eq(payments.reference, ref)).returning({ id: payments.id });
  if (r.length) await audit({ action: "payment.refunded", targetType: "payment", targetId: r[0].id, details: { reference: ref, source: "paystack_webhook" } });
}

/**
 * Called when the creator returns from Paystack. Confirms the reference with Paystack's server-side API (never trusting the
 * browser), then activates through the same checks as the webhook. This is what makes local testing work, since webhooks cannot reach localhost.
 */
export async function confirmReference(publisher, reference) {
  const ref = String(reference || "");
  const [mine] = await db.select({ id: subscriptions.id }).from(subscriptions).where(and(eq(subscriptions.providerRef, ref), eq(subscriptions.publisherId, publisher.id))).limit(1);
  if (!mine) return paymentOutcome("unknown");
  const res = await fetch(`${PAYSTACK}/transaction/verify/${encodeURIComponent(ref)}`, { headers: auth() });
  const v = (await res.json().catch(() => null))?.data;
  if (!res.ok || !v) return paymentOutcome("unknown");
  if (v.status === "success") await onChargeSuccess({ reference: ref, amount: v.amount, currency: v.currency, customer: v.customer, source: "return_verification" });
  return paymentOutcome(v.status);
}

/** Stops future renewals. Paid access continues until the end of the current period. */
export async function cancelRenewal(user, publisher) {
  if (!user || !publisher || publisher.ownerUserId !== user.id) throw new Error("forbidden");
  const sub = await getLatestSubscription(publisher.id);
  if (!sub || sub.status !== "active" || !subscriptionIsActive(sub)) return { error: "There is no active subscription to cancel." };
  const [plan] = await db.select().from(plans).where(eq(plans.id, sub.planId)).limit(1);
  if (plan?.providerPlanCode) {
    if (!sub.providerSubCode || !sub.providerEmailToken) return { error: "This subscription renews automatically through Paystack and could not be cancelled from here. Please contact support so we can stop it." };
    const res = await fetch(`${PAYSTACK}/subscription/disable`, { method: "POST", headers: auth(), body: JSON.stringify({ code: sub.providerSubCode, token: sub.providerEmailToken }) });
    if (!res.ok) return { error: "Paystack could not cancel the renewal. Please try again, or contact support." };
  }
  await db.update(subscriptions).set({ status: "cancelled", cancelledAt: new Date(), updatedAt: new Date() }).where(eq(subscriptions.id, sub.id));
  await audit({ actorId: user.id, action: "subscription.renewal_cancelled", targetType: "subscription", targetId: sub.id });
  return { ok: true };
}

/** Only called after the webhook signature has been verified. */
export async function handlePaystackEvent(evt) {
  const d = evt?.data;
  if (!d) return;
  if (evt.event === "charge.success") return onChargeSuccess(d);
  if (evt.event === "subscription.disable" || evt.event === "subscription.not_renew") return setCustomerStatus(d, "cancelled");
  if (evt.event === "subscription.create") return storeSubscriptionCodes(d);
  if (evt.event === "refund.processed") return onRefund(d);
  if (evt.event === "invoice.payment_failed") return setCustomerStatus(d, "past_due");
}
