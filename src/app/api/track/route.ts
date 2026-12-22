import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb, hasDatabase } from "@/db";
import { dailyVisitors, siteStats } from "@/db/schema";
import { clientIp } from "@/lib/auth/rate-limit";

/**
 * Public page-view counter. It stores only totals per day (page, source) and,
 * to count visitors, a one-way code made from the address and browser that
 * changes every day, so nobody can be followed from one day to the next.
 */

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|scrapy|facebookexternalhit|whatsapp|telegram|embedly/i;
const PATH = /^\/(projects\/[a-z0-9-]{1,80})?$/;
/** One browser can add at most this many views a day, so numbers cannot be inflated. */
const MAX_VIEWS_A_DAY = 60;

const done = () => new Response(null, { status: 204 });

function source(ref: unknown, ownHost: string) {
  if (typeof ref !== "string" || !ref) return "direct";
  try {
    const host = new URL(ref).hostname.toLowerCase().replace(/^www\./, "");
    if (!host || host === ownHost.replace(/^www\./, "").split(":")[0]) return null; // moving around inside the site
    return /^[a-z0-9.-]{1,60}$/.test(host) ? host : "other";
  } catch {
    return "other";
  }
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "production" || !hasDatabase()) return done();
  const h = request.headers;
  const agent = h.get("user-agent") ?? "";
  if (!agent || BOT.test(agent)) return done();
  // The owner's own visits (signed in to the admin) are not counted.
  if (/(?:^|;\s*)admin_session=/.test(h.get("cookie") ?? "")) return done();
  const site = h.get("sec-fetch-site");
  if (site && site !== "same-origin") return done();

  let body: { path?: unknown; ref?: unknown };
  try {
    body = JSON.parse((await request.text()).slice(0, 2000));
  } catch {
    return done();
  }
  const path = typeof body.path === "string" ? body.path : "";
  if (!PATH.test(path)) return done();

  try {
    const db = getDb();
    const day = new Date().toISOString().slice(0, 10);
    const hash = createHash("sha256")
      .update(`${day}|${clientIp(h)}|${agent}|${process.env.SESSION_SECRET ?? ""}`)
      .digest("hex")
      .slice(0, 32);

    const [visitor] = await db
      .insert(dailyVisitors)
      .values({ day, hash, views: 1 })
      .onConflictDoUpdate({ target: [dailyVisitors.day, dailyVisitors.hash], set: { views: sql`${dailyVisitors.views} + 1` } })
      .returning({ views: dailyVisitors.views });
    const views = visitor?.views ?? 1;
    if (views > MAX_VIEWS_A_DAY) return done();

    const add = (kind: string, key: string) =>
      db
        .insert(siteStats)
        .values({ day, kind, key, count: 1 })
        .onConflictDoUpdate({ target: [siteStats.day, siteStats.kind, siteStats.key], set: { count: sql`${siteStats.count} + 1` } });

    await add("page", path);
    // Where the visit came from, counted once per visitor a day.
    const from = views === 1 ? source(body.ref, h.get("host") ?? "") : null;
    if (from) await add("source", from);
  } catch (err) {
    console.error("[track] could not count a view:", err);
  }
  return done();
}
