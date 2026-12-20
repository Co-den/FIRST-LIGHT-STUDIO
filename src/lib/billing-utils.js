import { createHmac, timingSafeEqual } from "node:crypto";

/** Paystack signs the raw request body with your secret key (HMAC SHA-512, hex). */
export function verifyPaystackSignature(rawBody, signature, secret) {
  if (!rawBody || !signature || !secret) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  let given;
  try { given = Buffer.from(String(signature), "hex"); } catch { return false; }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** End of the paid period that starts at `from`. */
export function periodEnd(from, interval) {
  const d = new Date(from);
  if (interval === "annual" || interval === "annually") d.setUTCFullYear(d.getUTCFullYear() + 1);
  else if (interval === "monthly") d.setUTCMonth(d.getUTCMonth() + 1);
  else throw new Error(`Unsupported interval: ${interval}`);
  return d;
}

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
