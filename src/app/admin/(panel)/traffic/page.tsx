import { asc, inArray } from "drizzle-orm";
import Link from "next/link";
import { Icon } from "@/components/admin/Icon";
import { Sparkline } from "@/components/admin/Sparkline";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { RANGES, type Range, parseDomains, trafficFor } from "@/lib/traffic";

const number = new Intl.NumberFormat("en");

function change(now: number, before: number) {
  if (before === 0) return now > 0 ? { text: "new", tone: "green" } : null;
  const pct = Math.round(((now - before) / before) * 100);
  return { text: `${pct > 0 ? "+" : ""}${pct}%`, tone: pct > 0 ? "green" : pct < 0 ? "red" : "" };
}

export default async function TrafficAdmin({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const asked = Number((await searchParams).range);
  const range: Range = (RANGES as readonly number[]).includes(asked) ? (asked as Range) : 30;
  const rows = await db.select().from(schema.sites).orderBy(asc(schema.sites.sort), asc(schema.sites.id));
  const projectIds = rows.map((r) => r.projectId).filter((n): n is number => n != null);
  const [traffic, projects] = await Promise.all([
    trafficFor(rows.map((r) => r.id), range),
    projectIds.length
      ? db
          .select({ id: schema.projects.id, cover: schema.projects.coverUrl, poster: schema.projects.showcasePosterUrl, tint: schema.projects.tint })
          .from(schema.projects)
          .where(inArray(schema.projects.id, projectIds))
      : Promise.resolve([]),
  ]);
  const byProject = new Map(projects.map((p) => [p.id, p]));
  const total = [...traffic.values()].reduce((n, t) => n + t.views, 0);

  return (
    <div className="adm-page adm-page-wide">
      <header className="adm-head">
        <h1 className="adm-title adm-title-static">Traffic</h1>
        <div className="adm-head-actions">
          <nav className="adm-range" aria-label="Period">
            {RANGES.map((r) => (
              <Link key={r} href={`/admin/traffic?range=${r}`} aria-current={r === range ? "page" : undefined}>
                {r}d
              </Link>
            ))}
          </nav>
          <Link href="/admin/traffic/new" className="adm-btn primary sm"><Icon name="plus" size={14} /> Add site</Link>
        </div>
      </header>
      <p className="muted adm-traffic-sum">
        {number.format(total)} page views across {rows.length} {rows.length === 1 ? "site" : "sites"} in the last {range} days.
      </p>
      <div className="adm-traffic">
        {rows.map((s) => {
          const t = traffic.get(s.id)!;
          const p = s.projectId ? byProject.get(s.projectId) : undefined;
          const image = s.coverUrl ?? p?.poster ?? p?.cover ?? null;
          const domain = parseDomains(s.domains)[0];
          const delta = change(t.views, t.previousViews);
          const quiet = t.views === 0 && t.previousViews === 0;
          return (
            <Link key={s.id} href={`/admin/traffic/${s.id}`} className="adm-site">
              <div className="adm-site-img" style={{ background: p?.tint ?? undefined }}>
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" loading="lazy" />
                ) : (
                  <span>{s.name.slice(0, 1).toUpperCase()}</span>
                )}
              </div>
              <div className="adm-site-body">
                <div className="adm-site-head">
                  <div>
                    <strong>{s.name}</strong>
                    <span className="muted mono">{domain}</span>
                  </div>
                  {delta ? <span className={`adm-tag ${delta.tone}`}>{delta.text}</span> : null}
                </div>
                <div className="adm-site-stats">
                  <span><b className="mono">{number.format(t.views)}</b> views</span>
                  <span className="muted"><b className="mono">{number.format(t.visitors)}</b> visitors</span>
                </div>
                <Sparkline days={t.days} label={`${s.name}: ${t.views} views in the last ${range} days`} />
                {quiet ? <span className="muted adm-site-hint">No hits yet. Open the site to get its snippet.</span> : null}
              </div>
            </Link>
          );
        })}
        <Link href="/admin/traffic/new" className="adm-site adm-site-new">
          <Icon name="plus" /> <span>Add site</span>
        </Link>
      </div>
    </div>
  );
}
