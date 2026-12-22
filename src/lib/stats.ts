import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb, hasDatabase } from "@/db";
import { dailyVisitors, siteStats } from "@/db/schema";

export type VisitorStats = {
  /** One entry per day, oldest first, with zeros for quiet days. */
  days: { day: string; visitors: number; views: number }[];
  visitors7: number;
  visitors30: number;
  views30: number;
  pages: { key: string; count: number }[];
  sources: { key: string; count: number }[];
};

const DAYS = 30;

/** Visitor numbers for the last 30 days, or null when they cannot be read. */
export async function getVisitorStats(): Promise<VisitorStats | null> {
  if (!hasDatabase()) return null;
  try {
    const db = getDb();
    const start = new Date(Date.now() - (DAYS - 1) * 86_400_000).toISOString().slice(0, 10);
    const total = sql<number>`sum(${siteStats.count})::int`;
    const top = (kind: string) =>
      db
        .select({ key: siteStats.key, count: total })
        .from(siteStats)
        .where(and(eq(siteStats.kind, kind), gte(siteStats.day, start)))
        .groupBy(siteStats.key)
        .orderBy(desc(total))
        .limit(6);

    const [visitorRows, viewRows, pages, sources] = await Promise.all([
      db
        .select({ day: dailyVisitors.day, n: sql<number>`count(*)::int` })
        .from(dailyVisitors)
        .where(gte(dailyVisitors.day, start))
        .groupBy(dailyVisitors.day),
      db
        .select({ day: siteStats.day, n: total })
        .from(siteStats)
        .where(and(eq(siteStats.kind, "page"), gte(siteStats.day, start)))
        .groupBy(siteStats.day),
      top("page"),
      top("source"),
    ]);

    const visitors = new Map(visitorRows.map((r) => [r.day, r.n]));
    const views = new Map(viewRows.map((r) => [r.day, r.n]));
    const days = Array.from({ length: DAYS }, (_, i) => {
      const day = new Date(Date.now() - (DAYS - 1 - i) * 86_400_000).toISOString().slice(0, 10);
      return { day, visitors: visitors.get(day) ?? 0, views: views.get(day) ?? 0 };
    });
    const sum = (list: typeof days, key: "visitors" | "views") => list.reduce((n, d) => n + d[key], 0);
    return {
      days,
      visitors7: sum(days.slice(-7), "visitors"),
      visitors30: sum(days, "visitors"),
      views30: sum(days, "views"),
      pages,
      sources,
    };
  } catch (err) {
    console.error("[stats] could not read visitor numbers:", err);
    return null;
  }
}
