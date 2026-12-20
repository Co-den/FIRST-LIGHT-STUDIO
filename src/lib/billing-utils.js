import { createHmac, timingSafeEqual } from "node:crypto";

/** Paystack signs the raw request body with your secret key (HMAC SHA-512, hex). */
export function verifyPaystackSignature(rawBody, signature, secret) {
  if (!rawBody || !signature || !secret) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  let given;
  try { given = Buffer.from(String(signature), "hex"); } catch { return false; }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Moves a date by one billing interval. sign = -1 steps back (used for subscriptions saved before period starts were recorded). */
export function addInterval(from, interval, sign = 1) {
  const d = new Date(from);
  if (interval === "annual" || interval === "annually") d.setUTCFullYear(d.getUTCFullYear() + sign);
  else if (interval === "monthly") d.setUTCMonth(d.getUTCMonth() + sign);
  else throw new Error(`Unsupported interval: ${interval}`);
  return d;
}

/** End of the paid period that starts at `from`. */
export const periodEnd = (from, interval) => addInterval(from, interval, 1);

/** A charge may only activate a plan when amount and currency match what we sold. */
export const chargeMatchesPlan = (charge, plan) => !!charge && !!plan && charge.amount === plan.amountMinor && charge.currency === plan.currency;

/** Plain-language result for a Paystack transaction status. */
export function paymentOutcome(status) {
  switch (status) {
    case "success": return { state: "success", message: "Payment confirmed. Your subscription is active." };
    case "failed": return { state: "failed", message: "The payment failed, so no subscription was started. Please try again." };
    case "abandoned": return { state: "abandoned", message: "The checkout was not completed, so you have not been charged." };
    case "ongoing": case "pending": case "processing": case "queued": return { state: "pending", message: "The payment is still processing. Refresh this page in a moment." };
    default: return { state: "unknown", message: "We could not confirm this payment yet. If you were charged, it will appear here once Paystack confirms it." };
  }
}

const DAY = 86400000;

/**
 * Plan-change proration policy.
 * 1. Unused time on the current period is credited at that period's value, pro rata by time.
 * 2. The new plan starts immediately. Amount due = new price minus credit.
 * 3. A charge below the minimum is waived. If the credit covers the price, any surplus becomes extra days at the new plan's daily rate.
 * 4. No cash refunds. Money is never owed back to the creator by a plan change.
 */
export function prorate({ sub, currentPlan, newPlan, now = new Date(), minChargeMinor = 0 }) {
  if (currentPlan.currency !== newPlan.currency) return { error: "These plans use different currencies, so the change cannot be prorated." };
  const end = new Date(sub.currentPeriodEnd);
  const start = sub.periodStart ? new Date(sub.periodStart) : addInterval(end, currentPlan.interval, -1);
  const value = sub.periodValueMinor ?? currentPlan.amountMinor;
  const total = end - start, remaining = Math.max(0, end - now);
  const credit = total > 0 ? Math.floor((value * Math.min(remaining, total)) / total) : 0;
  const price = newPlan.amountMinor;
  let charge = Math.max(price - credit, 0), waived = false;
  if (charge > 0 && charge < minChargeMinor) { charge = 0; waived = true; }
  const baseEnd = addInterval(now, newPlan.interval, 1);
  const surplus = charge === 0 ? Math.max(credit - price, 0) : 0;
  const extraDays = surplus > 0 ? Math.floor(((surplus / price) * (baseEnd - now)) / DAY) : 0;
  return { creditMinor: credit, chargeMinor: charge, waived, extraDays, newPeriodEnd: new Date(baseEnd.getTime() + extraDays * DAY), newPeriodValueMinor: Math.max(price, credit), currency: newPlan.currency };
}
