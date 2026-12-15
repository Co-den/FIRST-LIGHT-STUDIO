import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const CODE_TTL_MS = 15 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60 * 1000;

export const generateCode = () => String(randomInt(0, 1000000)).padStart(6, "0");
/** Only this keyed hash is stored, never the code itself. */
export const hashCode = (userId, code, secret) => createHmac("sha256", secret).update(`${userId}:${code}`).digest("hex");
export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
