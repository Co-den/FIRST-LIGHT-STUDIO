import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyPaystackSignature, periodEnd, chargeMatchesPlan } from "../src/lib/billing-utils.js";

const secret = "sk_test_secret", body = '{"event":"charge.success","data":{"reference":"r1"}}';
const sign = (b, s) => createHmac("sha512", s).update(b).digest("hex");

test("valid signature is accepted", () => assert.equal(verifyPaystackSignature(body, sign(body, secret), secret), true));
test("signature from another secret is rejected", () => assert.equal(verifyPaystackSignature(body, sign(body, "other"), secret), false));
test("tampered body is rejected", () => assert.equal(verifyPaystackSignature(body.replace("r1", "r2"), sign(body, secret), secret), false));
test("missing signature, body or secret is rejected", () => {
  assert.equal(verifyPaystackSignature(body, null, secret), false);
  assert.equal(verifyPaystackSignature("", sign(body, secret), secret), false);
  assert.equal(verifyPaystackSignature(body, sign(body, secret), ""), false);
});
test("garbage or short signature is rejected", () => { assert.equal(verifyPaystackSignature(body, "zz", secret), false); assert.equal(verifyPaystackSignature(body, "abcd", secret), false); });
test("monthly and annual period ends", () => {
  assert.equal(periodEnd("2026-11-08T00:00:00Z", "monthly").toISOString(), "2026-12-08T00:00:00.000Z");
  assert.equal(periodEnd("2026-11-08T00:00:00Z", "annual").toISOString(), "2027-11-08T00:00:00.000Z");
});
test("unknown interval throws", () => assert.throws(() => periodEnd(new Date(), "weekly")));
test("charge must match plan amount and currency", () => {
  const plan = { amountMinor: 500000, currency: "NGN" };
  assert.equal(chargeMatchesPlan({ amount: 500000, currency: "NGN" }, plan), true);
  assert.equal(chargeMatchesPlan({ amount: 100, currency: "NGN" }, plan), false);
  assert.equal(chargeMatchesPlan({ amount: 500000, currency: "USD" }, plan), false);
});

import { paymentOutcome } from "../src/lib/billing-utils.js";
test("payment outcomes are explained in plain language", () => {
  assert.equal(paymentOutcome("success").state, "success");
  assert.equal(paymentOutcome("failed").state, "failed");
  assert.match(paymentOutcome("abandoned").message, /not been charged/);
  for (const s of ["ongoing", "pending", "processing", "queued"]) assert.equal(paymentOutcome(s).state, "pending");
  assert.equal(paymentOutcome(undefined).state, "unknown");
});

import { prorate, addInterval } from "../src/lib/billing-utils.js";
const monthly = { id: "m", interval: "monthly", amountMinor: 500000, currency: "NGN" };
const annual = { id: "a", interval: "annual", amountMinor: 5000000, currency: "NGN" };
const iso = (d) => d.toISOString();

test("intervals can step forward and back", () => {
  assert.equal(iso(addInterval("2027-01-01T00:00:00Z", "monthly", -1)), "2026-12-01T00:00:00.000Z");
  assert.equal(iso(addInterval("2026-12-01T00:00:00Z", "annual", 1)), "2027-12-01T00:00:00.000Z");
});
test("monthly to annual mid-period: unused half is credited and the difference is charged", () => {
  const sub = { periodStart: "2026-12-01T00:00:00Z", currentPeriodEnd: "2027-01-01T00:00:00Z", periodValueMinor: 500000 };
  const q = prorate({ sub, currentPlan: monthly, newPlan: annual, now: new Date("2026-12-16T12:00:00Z"), minChargeMinor: 5000 });
  assert.equal(q.creditMinor, 250000); assert.equal(q.chargeMinor, 4750000); assert.equal(q.extraDays, 0);
  assert.equal(iso(q.newPeriodEnd), "2027-12-16T12:00:00.000Z"); assert.equal(q.newPeriodValueMinor, 5000000);
});
test("annual to monthly: credit covers the price, so nothing is charged and the surplus becomes extra days", () => {
  const sub = { periodStart: "2026-01-01T00:00:00Z", currentPeriodEnd: "2027-01-01T00:00:00Z", periodValueMinor: 5000000 };
  const q = prorate({ sub, currentPlan: annual, newPlan: monthly, now: new Date("2026-07-02T00:00:00Z"), minChargeMinor: 5000 });
  assert.equal(q.creditMinor, 2506849); assert.equal(q.chargeMinor, 0); assert.equal(q.extraDays, 124); assert.equal(q.newPeriodValueMinor, 2506849);
  assert.equal(iso(q.newPeriodEnd), iso(new Date(new Date("2026-08-02T00:00:00Z").getTime() + 124 * 86400000)));
});
test("a charge below the minimum is waived", () => {
  const sub = { periodStart: "2026-12-01T00:00:00Z", currentPeriodEnd: "2027-01-01T00:00:00Z", periodValueMinor: 500000 };
  const q = prorate({ sub, currentPlan: monthly, newPlan: { ...monthly, amountMinor: 510000 }, now: new Date("2026-12-01T00:00:00Z"), minChargeMinor: 20000 });
  assert.equal(q.chargeMinor, 0); assert.equal(q.waived, true); assert.equal(q.extraDays, 0);
});
test("no time left means no credit", () => {
  const sub = { periodStart: "2026-12-01T00:00:00Z", currentPeriodEnd: "2027-01-01T00:00:00Z", periodValueMinor: 500000 };
  const q = prorate({ sub, currentPlan: monthly, newPlan: annual, now: new Date("2027-02-01T00:00:00Z") });
  assert.equal(q.creditMinor, 0); assert.equal(q.chargeMinor, 5000000);
});
test("subscriptions saved before periods were recorded fall back to the plan interval and price", () => {
  const sub = { periodStart: null, currentPeriodEnd: "2027-01-01T00:00:00Z", periodValueMinor: null };
  const q = prorate({ sub, currentPlan: monthly, newPlan: annual, now: new Date("2026-12-16T12:00:00Z") });
  assert.equal(q.creditMinor, 250000);
});
test("plans in different currencies cannot be prorated", () => {
  const sub = { periodStart: "2026-12-01T00:00:00Z", currentPeriodEnd: "2027-01-01T00:00:00Z", periodValueMinor: 500000 };
  assert.ok(prorate({ sub, currentPlan: monthly, newPlan: { ...annual, currency: "USD" }, now: new Date("2026-12-10T00:00:00Z") }).error);
});
test("credit never exceeds the value paid, even if the clock is before the period start", () => {
  const sub = { periodStart: "2026-12-01T00:00:00Z", currentPeriodEnd: "2027-01-01T00:00:00Z", periodValueMinor: 500000 };
  assert.equal(prorate({ sub, currentPlan: monthly, newPlan: annual, now: new Date("2026-11-01T00:00:00Z") }).creditMinor, 500000);
});
