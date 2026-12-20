import { randomUUID } from "node:crypto";
import { and, count, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments, plans, publishers, subscriptions, users } from "@/db/schema";
import { addInterval, paymentOutcome, periodEnd, prorate } from "./billing-utils";
import { subscriptionIsActive } from "./permissions";
import { rateLimit } from "./ratelimit";
import { audit } from "./audit";

const PAYSTACK = "https://api.paystack.co";
const auth = () => ({ Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" });
const SETTLED = ["active", "cancelled", "past_due", "expired"];
const MIN_CHARGE = Number(process.env.MIN_PLAN_CHANGE_CHARGE_MINOR ?? 5000); // CONFIG VALUE: smaller plan-change charges are waived
const RECONCILE_AFTER_MS = 10 * 60 * 1000, ABANDON_AFTER_MS = 24 * 60 * 60 * 1000;

/** Messages that are safe and useful to show to the creator. */
export class BillingError extends Error {}

/** Latest non-pending subscription. Nulls last so a pending checkout never hides a paid plan. */
export async function getLatestSubscription(publisherId) {
  const [s] = await db.select().from(subscriptions)
    .where(and(eq(subscriptions.publisherId, publisherId), inArray(subscriptions.status, SETTLED)))
    .orderBy(sql`${subscriptions.currentPeriodEnd} desc nulls last`).limit(1);
  return s || null;
}

export async function startCheckout(user, publisher, planId) {
  if (!user || !publisher || publisher.ownerUserId !== user.id || publisher.kind !== "independent") throw new Error("forbidden");
  if (!(await rateLimit(`checkout:${user.id}`, 10, 3600)).ok) throw new BillingError("Too many attempts. Please try again later.");
  const [plan] = await db.select().from(plans).where(and(eq(plans.id, planId), eq(plans.active, true))).limit(1);
  if (!plan) throw new BillingError("That plan is not available.");
  const current = await getLatestSubscription(publisher.id);
  if (current && subscriptionIsActive(current)) {
    if (current.planId !== plan.id) throw new BillingError("You already have an active plan. Use Change plan to switch.");
    if (current.status === "active" && plan.providerPlanCode) throw new BillingError("Your subscription already renews automatically, so there is nothing to renew.");
  }
  const reference = `fl_${randomUUID()}`;
  const [row] = await db.insert(subscriptions).values({ publisherId: publisher.id, planId: plan.id, status: "pending", providerRef: reference, expectedAmountMinor: plan.amountMinor }).returning({ id: subscriptions.id });
  const url = await initializeTransaction({ user, publisher, plan, reference, amount: plan.amountMinor, withPlan: !!plan.providerPlanCode, extra: {} });
  if (!url) { await db.update(subscriptions).set({ status: "abandoned", updatedAt: new Date() }).where(eq(subscriptions.id, row.id)); throw new BillingError("Could not start checkout. Please try again."); }
  return url;
}

async function initializeTransaction({ user, publisher, plan, reference, amount, withPlan, extra }) {
  const body = { email: user.email, amount, currency: plan.currency, reference, metadata: { publisherId: publisher.id, planId: plan.id, ...extra },
    ...(withPlan && { plan: plan.providerPlanCode }),
    ...(process.env.NEXT_PUBLIC_SITE_URL && { callback_url: `${process.env.NEXT_PUBLIC_SITE_URL}/creator/billing` }) };
  const res = await fetch(`${PAYSTACK}/transaction/initialize`, { method: "POST", headers: auth(), body: JSON.stringify(body) });
  const json = await res.json().catch(() => null);
  return res.ok && json?.status ? json.data.authorization_url : null;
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

  const [pending] = await db.select({ s: subscriptions, plan: plans }).from(subscriptions).innerJoin(plans, eq(subscriptions.planId, plans.id)).where(eq(subscriptions.providerRef, d.reference)).limit(1);
  const found = pending || (d.plan?.plan_code && d.customer?.email ? await findSubscriptionForCustomer(d.customer.email, d.plan.plan_code, [...SETTLED, "replaced"]) : null);
  if (!found) { console.error("no subscription for charge", d.reference); return; }
  const { s, plan } = found;
  const expected = pending ? (s.expectedAmountMinor ?? plan.amountMinor) : plan.amountMinor;
  if (v.amount !== expected || v.currency !== plan.currency) { console.error("amount or currency mismatch", d.reference); return; }

  const inserted = await db.insert(payments).values({ subscriptionId: s.id, publisherId: s.publisherId, reference: d.reference, amountMinor: v.amount, currency: v.currency, feesMinor: typeof v.fees === "number" ? v.fees : null, status: "success", paidAt: new Date(v.paid_at || Date.now()) })
    .onConflictDoNothing({ target: payments.reference }).returning({ id: payments.id });
  if (inserted.length === 0) return; // already processed, retries are safe

  // A recurring charge for a plan the creator already switched away from: record it, grant nothing, flag it for a manual refund.
  if (!pending && s.status === "replaced") {
    await audit({ action: "payment.after_plan_change", targetType: "subscription", targetId: s.id, details: { reference: d.reference, amountMinor: v.amount, note: "Refund in Paystack" } });
    return;
  }

  const now = new Date();
  let start, end, value, replaceId = null;
  if (s.changeFromId) { // paid plan change: new period starts now, extra days carry any surplus credit
    start = now; value = s.changeValueMinor ?? plan.amountMinor;
    end = new Date(addInterval(now, plan.interval, 1).getTime() + (s.changeExtraDays ?? 0) * 86400000);
    replaceId = s.changeFromId;
  } else {
    let base = now;
    if (pending) { // an early renewal of the same plan extends from the end of the current period instead of overlapping it
      const prev = await getLatestSubscription(s.publisherId);
      if (prev && prev.id !== s.id && prev.planId === s.planId && subscriptionIsActive(prev, now)) { base = new Date(prev.currentPeriodEnd); replaceId = prev.id; }
    } else if (s.currentPeriodEnd && new Date(s.currentPeriodEnd) > now) base = new Date(s.currentPeriodEnd);
    start = base; value = plan.amountMinor; end = periodEnd(base, plan.interval);
  }
  await db.update(subscriptions).set({ status: "active", startedAt: s.startedAt || now, periodStart: start, periodValueMinor: value, currentPeriodEnd: end, cancelledAt: null, updatedAt: now }).where(eq(subscriptions.id, s.id));
  if (replaceId) await replaceSubscription(replaceId, s.id);
  await audit({ action: s.changeFromId ? "subscription.plan_changed" : "subscription.activated", targetType: "subscription", targetId: s.id, details: { reference: d.reference, amountMinor: v.amount, source: d.source || "paystack_webhook" } });
}

/** Marks the old subscription replaced and stops its Paystack renewals so the creator is never charged twice. */
async function replaceSubscription(oldId, newId) {
  const [old] = await db.select({ s: subscriptions, plan: plans }).from(subscriptions).innerJoin(plans, eq(subscriptions.planId, plans.id)).where(eq(subscriptions.id, oldId)).limit(1);
  if (!old || old.s.id === newId) return;
  await db.update(subscriptions).set({ status: "replaced", updatedAt: new Date() }).where(eq(subscriptions.id, oldId));
  if (!old.plan.providerPlanCode) return;
  const ok = old.s.providerSubCode && old.s.providerEmailToken
    ? (await fetch(`${PAYSTACK}/subscription/disable`, { method: "POST", headers: auth(), body: JSON.stringify({ code: old.s.providerSubCode, token: old.s.providerEmailToken }) }).catch(() => null))?.ok
    : false;
  if (!ok) await audit({ action: "plan_change.disable_failed", targetType: "subscription", targetId: oldId, details: { note: "Cancel the old Paystack subscription manually" } });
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

/** What a plan change would cost right now. Throws BillingError with a message the creator can read. */
export async function quoteChange(publisher, newPlanId) {
  const now = new Date();
  const sub = await getLatestSubscription(publisher.id);
  if (!sub || !subscriptionIsActive(sub, now)) throw new BillingError("Plan changes are available while you have an active subscription. Choose Subscribe instead.");
  const [currentPlan] = await db.select().from(plans).where(eq(plans.id, sub.planId)).limit(1);
  const [newPlan] = await db.select().from(plans).where(and(eq(plans.id, String(newPlanId)), eq(plans.active, true))).limit(1);
  if (!newPlan) throw new BillingError("That plan is not available.");
  if (newPlan.id === currentPlan.id) throw new BillingError("You are already on this plan.");
  if (currentPlan.providerPlanCode && sub.status === "active" && !(sub.providerSubCode && sub.providerEmailToken)) throw new BillingError("Your current plan renews automatically through Paystack and cannot be switched from here yet. Please contact support.");
  const quote = prorate({ sub, currentPlan, newPlan, now, minChargeMinor: MIN_CHARGE });
  if (quote.error) throw new BillingError(quote.error);
  return { sub, currentPlan, newPlan, quote };
}

/** Starts a plan change. Returns { url } to pay the difference at Paystack, or { done: true } when the credit covers it. */
export async function startPlanChange(user, publisher, newPlanId) {
  if (!user || !publisher || publisher.ownerUserId !== user.id || publisher.kind !== "independent") throw new Error("forbidden");
  if (!(await rateLimit(`change:${user.id}`, 10, 3600)).ok) throw new BillingError("Too many attempts. Please try again later.");
  const { sub, newPlan, quote } = await quoteChange(publisher, newPlanId);
  const now = new Date();
  if (quote.chargeMinor === 0) {
    const [row] = await db.insert(subscriptions).values({ publisherId: publisher.id, planId: newPlan.id, status: "active", startedAt: now, periodStart: now, periodValueMinor: quote.newPeriodValueMinor, currentPeriodEnd: quote.newPeriodEnd, expectedAmountMinor: 0, changeFromId: sub.id }).returning({ id: subscriptions.id });
    await replaceSubscription(sub.id, row.id);
    await audit({ actorId: user.id, action: "subscription.plan_changed", targetType: "subscription", targetId: row.id, details: { creditMinor: quote.creditMinor, extraDays: quote.extraDays, waived: quote.waived, noCharge: true } });
    return { done: true };
  }
  await db.update(subscriptions).set({ status: "abandoned", updatedAt: now }).where(and(eq(subscriptions.publisherId, publisher.id), eq(subscriptions.status, "pending"), sql`${subscriptions.changeFromId} is not null`));
  const reference = `fl_${randomUUID()}`;
  const [row] = await db.insert(subscriptions).values({ publisherId: publisher.id, planId: newPlan.id, status: "pending", providerRef: reference, expectedAmountMinor: quote.chargeMinor, changeFromId: sub.id, changeExtraDays: 0, changeValueMinor: quote.newPeriodValueMinor }).returning({ id: subscriptions.id });
  const url = await initializeTransaction({ user, publisher, plan: newPlan, reference, amount: quote.chargeMinor, withPlan: false, extra: { planChange: true } });
  if (!url) { await db.update(subscriptions).set({ status: "abandoned", updatedAt: new Date() }).where(eq(subscriptions.id, row.id)); throw new BillingError("Could not start checkout. Please try again."); }
  return { url };
}

/**
 * Cleans up checkouts left pending. Each one is checked with Paystack first: a payment that really went through is activated,
 * and only checkouts older than 24 hours that were not paid are marked abandoned.
 */
export async function reconcilePending({ publisherId, limit = 50 } = {}) {
  const rows = await db.select().from(subscriptions).where(and(eq(subscriptions.status, "pending"), lt(subscriptions.createdAt, new Date(Date.now() - RECONCILE_AFTER_MS)), publisherId ? eq(subscriptions.publisherId, publisherId) : undefined)).limit(limit);
  const out = { checked: rows.length, activated: 0, abandoned: 0 };
  for (const s of rows) {
    const old = new Date(s.createdAt) < new Date(Date.now() - ABANDON_AFTER_MS);
    const abandon = async () => { await db.update(subscriptions).set({ status: "abandoned", updatedAt: new Date() }).where(and(eq(subscriptions.id, s.id), eq(subscriptions.status, "pending"))); out.abandoned++; };
    if (!s.providerRef) { await abandon(); continue; }
    try {
      const res = await fetch(`${PAYSTACK}/transaction/verify/${encodeURIComponent(s.providerRef)}`, { headers: auth() });
      const v = (await res.json().catch(() => null))?.data;
      if (v?.status === "success") { await onChargeSuccess({ reference: s.providerRef, amount: v.amount, currency: v.currency, customer: v.customer, source: "reconciliation" }); out.activated++; }
      else if (old && (res.ok || res.status === 404)) await abandon();
    } catch (e) { console.error("reconcile failed for", s.id, e.message); }
  }
  return out;
}
