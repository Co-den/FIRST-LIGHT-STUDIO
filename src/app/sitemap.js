import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { publishers, series } from "@/db/schema";
import { site, nav, moreNav, projects, journal } from "@/data/site";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  if (!site.url) return [];
  const paths = [
    "/",
    ...[...nav, ...moreNav].map((n) => n.href),
    ...projects.map((p) => `/worlds/${p.slug}`),
    ...journal.map((a) => `/journal/${a.slug}`),
  ];
  try {
    const s = await db
      .select({ slug: series.slug })
      .from(series)
      .where(inArray(series.status, ["ongoing", "completed", "hiatus"]));
    const p = await db
      .select({ slug: publishers.slug })
      .from(publishers)
      .where(eq(publishers.kind, "independent"));
    paths.push(
      ...s.map((x) => `/comics/${x.slug}`),
      ...p.map((x) => `/creators/${x.slug}`),
    );
  } catch (e) {
    console.error("sitemap db query failed", e.message);
  }
  return [...new Set(paths)].map((u) => ({
    url: `${site.url}${u === "/" ? "" : u}`,
    lastModified: new Date(),
  }));
}
