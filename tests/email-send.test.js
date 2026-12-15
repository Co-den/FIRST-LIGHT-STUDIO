import test from "node:test";
import assert from "node:assert/strict";
import { sendEmail } from "../src/lib/email.js";

const msg = { to: "a@example.com", subject: "s", text: "t" };
const saved = { ...process.env };
test.afterEach(() => { process.env = { ...saved }; });

test("unconfigured in development returns sent:false and says why", async () => {
  delete process.env.BREVO_API_KEY; delete process.env.EMAIL_FROM; process.env.NODE_ENV = "development";
  const r = await sendEmail(msg);
  assert.equal(r.sent, false);
  assert.match(r.reason, /BREVO_API_KEY is missing/);
  assert.match(r.reason, /EMAIL_FROM/);
});
test("unconfigured in production throws instead of silently succeeding", async () => {
  delete process.env.BREVO_API_KEY; delete process.env.EMAIL_FROM; process.env.NODE_ENV = "production";
  await assert.rejects(() => sendEmail(msg), /not configured/);
});
test("an invalid EMAIL_FROM counts as not configured", async () => {
  process.env.BREVO_API_KEY = "xkeysib-test"; process.env.EMAIL_FROM = "not an address"; process.env.NODE_ENV = "development";
  assert.match((await sendEmail(msg)).reason, /EMAIL_FROM is missing or invalid/);
});
test("Brevo errors surface with status and a hint", async () => {
  process.env.BREVO_API_KEY = "xkeysib-test"; process.env.EMAIL_FROM = "Site <no-reply@example.com>"; process.env.NODE_ENV = "production";
  const orig = globalThis.fetch;
  globalThis.fetch = async () => new Response('{"message":"Key not found"}', { status: 401 });
  try { await assert.rejects(() => sendEmail(msg), /Brevo 401[\s\S]*Authorized IPs/); } finally { globalThis.fetch = orig; }
});
test("a successful Brevo call returns sent:true", async () => {
  process.env.BREVO_API_KEY = "xkeysib-test"; process.env.EMAIL_FROM = "no-reply@example.com"; process.env.NODE_ENV = "production";
  const orig = globalThis.fetch; let body;
  globalThis.fetch = async (_u, o) => { body = JSON.parse(o.body); return new Response('{"messageId":"x"}', { status: 201 }); };
  try { assert.deepEqual(await sendEmail({ ...msg, replyTo: "r@example.com" }), { sent: true }); } finally { globalThis.fetch = orig; }
  assert.deepEqual(body.sender, { email: "no-reply@example.com" });
  assert.deepEqual(body.replyTo, { email: "r@example.com" });
});
