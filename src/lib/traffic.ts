import { createHash } from "node:crypto";
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { sites, siteDays, siteVisitors } = schema;

/** Days are counted in the owner's time zone, so "today" on the chart matches their day. */
const ZONE = "Europe/Lisbon";

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|monitor|uptime|pingdom|curl|wget|python|node-fetch|axios/i;

export function dayIn(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function isBot(ua: string) {
  return !ua || BOT.test(ua);
}

export function parseDomains(domains: string) {
  return domains
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .filter(Boolean);
}

/** The hostname may report hits for the site: an exact listed domain or a subdomain of one. */
export function hostAllowed(host: string, domains: string) {
  const h = host.toLowerCase();
  return parseDomains(domains).some((d) => h === d || h.endsWith(`.${d}`));
}

function visitorHash(siteId: number, day: string, ip: string, ua: string) {
  const salt = process.env.TRAFFIC_SALT || process.env.SESSION_SECRET || "traffic";
  return createHash("sha256").update(`${salt}|${day}|${siteId}|${ip}|${ua}`).digest("base64url").slice(0, 22);
}

export type HitResult = "counted" | "unknown-site" | "wrong-host" | "bot";

/** Counts one page view; the visitor counts once per site per day. */
export async function recordHit({ key, host, ip, ua, now = new Date() }: { key: string; host: string; ip: string; ua: string; now?: Date }): Promise<HitResult> {
  if (isBot(ua)) return "bot";
  const [site] = await db.select({ id: sites.id, domains: sites.domains }).from(sites).where(eq(sites.key, key));
  if (!site) return "unknown-site";
  if (!hostAllowed(host, site.domains)) return "wrong-host";

  const day = dayIn(now);
  const fresh = await db
    .insert(siteVisitors)
    .values({ siteId: site.id, day, hash: visitorHash(site.id, day, ip, ua) })
    .onConflictDoNothing()
    .returning({ hash: siteVisitors.hash });
  const newVisitor = fresh.length > 0 ? 1 : 0;

  await db
    .insert(siteDays)
    .values({ siteId: site.id, day, views: 1, visitors: newVisitor })
    .onConflictDoUpdate({
      target: [siteDays.siteId, siteDays.day],
      set: { views: sql`${siteDays.views} + 1`, visitors: sql`${siteDays.visitors} + ${newVisitor}` },
    });

  if (Math.random() < 0.02) {
    const yesterday = dayIn(new Date(now.getTime() - 86_400_000));
    await db.delete(siteVisitors).where(lt(siteVisitors.day, yesterday));
  }
  return "counted";
}

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

/** The last `days` calendar days, oldest first, ending today. */
export function dayList(days: number, now = new Date()) {
  return Array.from({ length: days }, (_, i) => dayIn(new Date(now.getTime() - (days - 1 - i) * 86_400_000)));
}

export type SiteTraffic = {
  days: { day: string; views: number; visitors: number }[];
  views: number;
  visitors: number;
  /** Views in the range before this one, for the change badge. */
  previousViews: number;
};

/** Daily views and visitors for each site over the last `days` days, with empty days filled in. */
export async function trafficFor(siteIds: number[], days: number, now = new Date()): Promise<Map<number, SiteTraffic>> {
  const out = new Map<number, SiteTraffic>();
  if (siteIds.length === 0) return out;
  const list = dayList(days * 2, now);
  const current = list.slice(days);
  const rows = await db
    .select()
    .from(siteDays)
    .where(and(inArray(siteDays.siteId, siteIds), gte(siteDays.day, list[0])));
  for (const id of siteIds) {
    const mine = new Map(rows.filter((r) => r.siteId === id).map((r) => [r.day, r]));
    const series = current.map((day) => ({ day, views: mine.get(day)?.views ?? 0, visitors: mine.get(day)?.visitors ?? 0 }));
    const previousViews = list.slice(0, days).reduce((n, day) => n + (mine.get(day)?.views ?? 0), 0);
    out.set(id, {
      days: series,
      views: series.reduce((n, d) => n + d.views, 0),
      visitors: series.reduce((n, d) => n + d.visitors, 0),
      previousViews,
    });
  }
  return out;
}
