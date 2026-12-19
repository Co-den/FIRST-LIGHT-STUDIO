import { eq } from "drizzle-orm";
import { db } from "@/db";
import { parseSocialLinks, validateCreatorIntake, cleanContact } from "./profile-utils";
import { audit } from "./audit";
import { publishers, users } from "@/db/schema";

export async function getOwnPublisher(userId) {
  const [p] = await db.select().from(publishers).where(eq(publishers.ownerUserId, userId)).limit(1);
  return p?.kind === "independent" ? p : null;
}

/** Creates the profile only. It grants no paid publishing privilege. */
export async function becomeCreator(user, displayName, focus, acknowledged, extra = {}) {
  if (!user || user.role === "admin") throw new Error("Not available for this account.");
  if (!user.emailVerifiedAt) return { error: "Verify your email address before creating a creator profile." };
  const v = validateCreatorIntake({ name: displayName, focus, acknowledged, ...extra });
  if (v.error) return { error: v.error };
  if (await getOwnPublisher(user.id)) return { ok: true };
  const slug = `${v.name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(publishers).values({ kind: "independent", ownerUserId: user.id, slug, displayName: v.name, creativeFocus: v.focus, country: v.country, portfolioUrl: v.portfolioUrl, adultConfirmedAt: new Date() });
  await db.update(users).set({ role: "creator", updatedAt: new Date() }).where(eq(users.id, user.id));
  await audit({ actorId: user.id, action: "creator.joined", targetType: "user", targetId: user.id });
  return { ok: true };
}

export async function updateProfile(user, { bio, focus, links, country, portfolio }) {
  const publisher = user && (await getOwnPublisher(user.id));
  if (!publisher) throw new Error("forbidden");
  const text = String(bio || "").trim();
  const f = String(focus || "").trim();
  if (f.length > 500) return { error: "Creative focus must be 500 characters or fewer." };
  if (text.length > 500) return { error: "Bio must be 500 characters or fewer." };
  const contact = cleanContact({ country, portfolio });
  if (contact.error) return { error: contact.error };
  const parsed = parseSocialLinks(links);
  if (parsed.error) return { error: parsed.error };
  await db.update(publishers).set({ bio: text || null, creativeFocus: f || null, country: contact.country, portfolioUrl: contact.portfolioUrl, socialLinks: parsed.links, updatedAt: new Date() }).where(eq(publishers.id, publisher.id));
  return { ok: true };
}
