import "server-only";

/** Cloudflare groups by UTC day, so the chart's days are UTC days too. */
const ZONE = "UTC";
const DAY = 86_400_000;

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

export function dayIn(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** The last `days` calendar days, oldest first, ending today. */
export function dayList(days: number, now = new Date()) {
  return Array.from({ length: days }, (_, i) => dayIn(new Date(now.getTime() - (days - 1 - i) * DAY)));
}

/** Strips a pasted URL down to its hostname: "https://www.uselano.ai/en/" → "www.uselano.ai". */
export function cleanDomain(value: string) {
  return value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "");
}

const ENDPOINT = "https://api.cloudflare.com/client/v4/graphql";

/** Cloudflare Web Analytics: the account id and an API token with Account Analytics: Read. */
export function analyticsConfig() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  return account && token ? { account, token } : null;
}

export type SiteTraffic = {
  days: { day: string; views: number; visits: number }[];
  views: number;
  visits: number;
  /** Views in the range before this one, for the change badge. */
  previousViews: number;
};

export type TrafficResult = { ok: true; data: SiteTraffic } | { ok: false; reason: "not-configured" | "no-site-tag" | "error" };

const QUERY = `query Traffic($account: string!, $siteTag: string!, $since: Date!, $until: Date!) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      days: rumPageloadEventsAdaptiveGroups(
        limit: 1000
        filter: { siteTag: $siteTag, date_geq: $since, date_leq: $until }
        orderBy: [date_ASC]
      ) {
        count
        sum { visits }
        dimensions { date }
      }
    }
  }
}`;

type Row = { count: number; sum: { visits: number }; dimensions: { date: string } };

async function graphql<T>(query: string, variables: Record<string, unknown>) {
  const config = analyticsConfig();
  if (!config) throw new Error("not-configured");
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { account: config.account, ...variables } }),
    next: { revalidate: 300 },
  });
  const json = (await res.json()) as { data?: { viewer?: { accounts?: T[] } }; errors?: { message: string }[] | null };
  if (!res.ok || json.errors?.length) throw new Error(json.errors?.[0]?.message ?? `Cloudflare answered ${res.status}`);
  return json.data?.viewer?.accounts?.[0];
}

async function pageloads(siteTag: string, since: string, until: string) {
  return (await graphql<{ days?: Row[] }>(QUERY, { siteTag, since, until }))?.days ?? [];
}

/** Daily page views and visits of one site over the last `days` days, with empty days filled in. */
export async function siteTraffic(siteTag: string | null, days: number, now = new Date()): Promise<TrafficResult> {
  if (!analyticsConfig()) return { ok: false, reason: "not-configured" };
  if (!siteTag) return { ok: false, reason: "no-site-tag" };
  try {
    const list = dayList(days * 2, now);
    const rows = await pageloads(siteTag, list[0], list.at(-1)!);
    const byDay = new Map(rows.map((r) => [r.dimensions.date, r]));
    const series = list.slice(days).map((day) => ({ day, views: byDay.get(day)?.count ?? 0, visits: byDay.get(day)?.sum.visits ?? 0 }));
    return {
      ok: true,
      data: {
        days: series,
        views: series.reduce((n, d) => n + d.views, 0),
        visits: series.reduce((n, d) => n + d.visits, 0),
        previousViews: list.slice(0, days).reduce((n, day) => n + (byDay.get(day)?.count ?? 0), 0),
      },
    };
  } catch (e) {
    console.error("traffic", siteTag, e);
    return { ok: false, reason: "error" };
  }
}

/** The breakdowns on a site's page, each a Cloudflare Web Analytics dimension. */
export const BREAKDOWNS = [
  { field: "requestPath", title: "Pages" },
  { field: "refererHost", title: "Referrers", empty: "Direct" },
  { field: "countryName", title: "Countries" },
  { field: "deviceType", title: "Devices" },
  { field: "userAgentBrowser", title: "Browsers" },
  { field: "userAgentOS", title: "Systems" },
] as const;

export type Breakdown = (typeof BREAKDOWNS)[number]["field"];
export type BreakdownRow = { key: string; views: number };

/** The top values of one dimension over the last `days` days, most viewed first. Null when Cloudflare fails. */
export async function siteBreakdown(siteTag: string, field: Breakdown, days: number, now = new Date()): Promise<BreakdownRow[] | null> {
  if (!BREAKDOWNS.some((b) => b.field === field)) return null;
  const list = dayList(days, now);
  const query = `query Breakdown($account: string!, $siteTag: string!, $since: Date!, $until: Date!) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      rows: rumPageloadEventsAdaptiveGroups(
        limit: 8
        filter: { siteTag: $siteTag, date_geq: $since, date_leq: $until }
        orderBy: [count_DESC]
      ) {
        count
        dimensions { key: ${field} }
      }
    }
  }
}`;
  try {
    const account = await graphql<{ rows?: { count: number; dimensions: { key: string | null } }[] }>(query, { siteTag, since: list[0], until: list.at(-1)! });
    return (account?.rows ?? []).map((r) => ({ key: r.dimensions.key ?? "", views: r.count }));
  } catch (e) {
    console.error("traffic breakdown", siteTag, field, e);
    return null;
  }
}
