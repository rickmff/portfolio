import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/admin/Icon";
import { TrafficChart } from "@/components/admin/TrafficChart";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { BREAKDOWNS, RANGES, type Range, siteBreakdown, siteTraffic } from "@/lib/traffic";

const number = new Intl.NumberFormat("en");
const regions = new Intl.DisplayNames(["en"], { type: "region" });
const long = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

function label(field: string, key: string, empty?: string) {
  if (!key) return empty ?? "Unknown";
  if (field === "countryName" && /^[A-Z]{2}$/.test(key)) return regions.of(key) ?? key;
  return key;
}

function change(now: number, before: number) {
  if (before === 0) return null;
  const pct = Math.round(((now - before) / before) * 100);
  return { text: `${pct > 0 ? "+" : ""}${pct}%`, tone: pct > 0 ? "green" : pct < 0 ? "red" : "" };
}

export default async function SiteTraffic({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  const [s] = await db.select().from(schema.sites).where(eq(schema.sites.id, Number(id)));
  if (!s) notFound();
  const asked = Number((await searchParams).range);
  const range: Range = (RANGES as readonly number[]).includes(asked) ? (asked as Range) : 30;

  const [result, breakdowns] = await Promise.all([
    siteTraffic(s.siteTag, range),
    s.siteTag ? Promise.all(BREAKDOWNS.map((b) => siteBreakdown(s.siteTag!, b.field, range))) : Promise.resolve(null),
  ]);
  const t = result.ok ? result.data : null;
  const delta = t ? change(t.views, t.previousViews) : null;
  const busiest = t?.days.reduce((a, b) => (b.views > a.views ? b : a));
  const perVisit = t && t.visits > 0 ? (t.views / t.visits).toFixed(1) : null;
  const problem = !result.ok
    ? result.reason === "not-configured"
      ? "Cloudflare Web Analytics is not connected: set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in Vercel."
      : result.reason === "no-site-tag"
        ? "This site has no Cloudflare site tag yet. Edit it and paste the tag."
        : "Cloudflare did not answer for this site. Check its site tag."
    : null;

  return (
    <div className="adm-page adm-page-wide">
      <nav className="adm-crumbs adm-detail-crumbs" aria-label="Breadcrumb">
        <Link href={`/admin/traffic?range=${range}`}>Traffic</Link>
        <span aria-hidden="true">/</span>
        <span className="adm-crumb-here">{s.name}</span>
      </nav>
      <header className="adm-head">
        <div className="adm-detail-title">
          <h1 className="adm-title adm-title-static">{s.name}</h1>
          <a href={`https://${s.domain}`} target="_blank" rel="noreferrer" className="muted mono">
            {s.domain} <Icon name="external" size={12} />
          </a>
        </div>
        <div className="adm-head-actions">
          <nav className="adm-range" aria-label="Period">
            {RANGES.map((r) => (
              <Link key={r} href={`/admin/traffic/${s.id}?range=${r}`} aria-current={r === range ? "page" : undefined}>
                {r}d
              </Link>
            ))}
          </nav>
          <Link href={`/admin/traffic/${s.id}/edit`} className="adm-btn sm"><Icon name="pen" size={14} /> Edit</Link>
        </div>
      </header>

      {problem ? <p className="adm-traffic-sum adm-traffic-setup">{problem}</p> : null}

      {t ? (
        <>
          <dl className="adm-stats">
            <div>
              <dt>Views</dt>
              <dd className="mono">{number.format(t.views)}{delta ? <span className={`adm-tag ${delta.tone}`}>{delta.text}</span> : null}</dd>
            </div>
            <div>
              <dt>Visits</dt>
              <dd className="mono">{number.format(t.visits)}</dd>
            </div>
            <div>
              <dt>Views per visit</dt>
              <dd className="mono">{perVisit ?? "—"}</dd>
            </div>
            <div>
              <dt>Busiest day</dt>
              <dd className="mono">{busiest && busiest.views > 0 ? `${long.format(new Date(`${busiest.day}T00:00:00Z`))} · ${number.format(busiest.views)}` : "—"}</dd>
            </div>
            <div>
              <dt>Previous {range} days</dt>
              <dd className="mono">{number.format(t.previousViews)}</dd>
            </div>
          </dl>
          <TrafficChart days={t.days} label={`${s.name}: ${t.views} views and ${t.visits} visits in the last ${range} days`} />
        </>
      ) : null}

      {breakdowns ? (
        <div className="adm-breakdowns">
          {BREAKDOWNS.map((b, i) => {
            const rows = breakdowns[i];
            const max = Math.max(1, ...(rows ?? []).map((r) => r.views));
            return (
              <section key={b.field} className="adm-breakdown">
                <h2>{b.title}</h2>
                {rows === null ? (
                  <p className="muted">Cloudflare did not answer.</p>
                ) : rows.length === 0 ? (
                  <p className="muted">No data in this period.</p>
                ) : (
                  <ol>
                    {rows.map((r) => (
                      <li key={r.key} style={{ "--share": `${(r.views / max) * 100}%` } as React.CSSProperties}>
                        <span className="adm-breakdown-key">{label(b.field, r.key, "empty" in b ? b.empty : undefined)}</span>
                        <span className="mono">{number.format(r.views)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
