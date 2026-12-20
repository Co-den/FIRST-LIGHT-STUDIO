import { lt } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { reconcilePending } from "@/lib/billing";

export const dynamic = "force-dynamic";

/** Daily job (see vercel.json). Vercel sends Authorization: Bearer CRON_SECRET when that variable is set. */
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const checkouts = await reconcilePending({ limit: 200 });
  const old = await db.delete(rateLimits).where(lt(rateLimits.windowStart, new Date(Date.now() - 2 * 86400000))).returning({ key: rateLimits.key });
  return Response.json({ checkouts, rateLimitRowsRemoved: old.length });
}
