import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { emailVerifications, users } from "@/db/schema";
import { rateLimit } from "./ratelimit";
import { sendEmail } from "./email";
import { audit } from "./audit";
import { CODE_TTL_MS, MAX_ATTEMPTS, RESEND_COOLDOWN_MS, generateCode, hashCode, safeEqual } from "./verify-utils";

const secret = () => { if (!process.env.AUTH_SECRET) throw new Error("AUTH_SECRET is not set."); return process.env.AUTH_SECRET; };

export async function sendVerificationCode(user) {
  if (user.emailVerifiedAt) return { ok: true };
  const [last] = await db.select().from(emailVerifications).where(eq(emailVerifications.userId, user.id)).orderBy(desc(emailVerifications.createdAt)).limit(1);
  if (last && Date.now() - new Date(last.createdAt).getTime() < RESEND_COOLDOWN_MS) return { error: "Please wait a minute before requesting another code." };
  if (!(await rateLimit(`verify-send:${user.id}`, 5, 3600)).ok) return { error: "Too many codes requested. Try again in an hour." };
  const code = generateCode();
  await db.update(emailVerifications).set({ usedAt: new Date() }).where(and(eq(emailVerifications.userId, user.id), isNull(emailVerifications.usedAt))); // older codes stop working
  await db.insert(emailVerifications).values({ userId: user.id, codeHash: hashCode(user.id, code, secret()), expiresAt: new Date(Date.now() + CODE_TTL_MS) });
  const r = await sendEmail({ to: user.email, subject: "Your FIRST LIGHT STUDIOS verification code", text: `Your verification code is ${code}\n\nIt expires in 15 minutes. If you did not create an account, ignore this email.` });
  return { ok: true, sent: r?.sent !== false };
}

export async function verifyCode(user, input) {
  if (user.emailVerifiedAt) return { ok: true };
  const code = String(input || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code." };
  if (!(await rateLimit(`verify-try:${user.id}`, 10, 900)).ok) return { error: "Too many attempts. Wait a few minutes or request a new code." };
  const [v] = await db.select().from(emailVerifications).where(and(eq(emailVerifications.userId, user.id), isNull(emailVerifications.usedAt), gt(emailVerifications.expiresAt, new Date()))).orderBy(desc(emailVerifications.createdAt)).limit(1);
  if (!v) return { error: "This code has expired. Request a new one." };
  if (v.attempts >= MAX_ATTEMPTS) return { error: "Too many wrong attempts. Request a new code." };
  if (!safeEqual(hashCode(user.id, code, secret()), v.codeHash)) {
    await db.update(emailVerifications).set({ attempts: v.attempts + 1 }).where(eq(emailVerifications.id, v.id));
    return { error: `Incorrect code. ${MAX_ATTEMPTS - v.attempts - 1} attempts left.` };
  }
  const claimed = await db.update(emailVerifications).set({ usedAt: new Date() }).where(and(eq(emailVerifications.id, v.id), isNull(emailVerifications.usedAt))).returning({ id: emailVerifications.id });
  if (!claimed.length) return { error: "This code was already used. Request a new one." };
  await db.update(users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id));
  await audit({ actorId: user.id, action: "email.verified", targetType: "user", targetId: user.id });
  return { ok: true };
}
