const short = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const number = new Intl.NumberFormat("en");

function path(values: number[], max: number, w: number, h: number, pad: number) {
  const step = values.length > 1 ? (w - pad * 2) / (values.length - 1) : 0;
  return values.map((v, i) => `${i ? "L" : "M"}${(pad + i * step).toFixed(1)} ${(h - pad - (v / max) * (h - pad * 2)).toFixed(1)}`).join(" ");
}

/** Daily views (area) and visits (line) of one site, with the scale and the first and last day. */
export function TrafficChart({ days, label }: { days: { day: string; views: number; visits: number }[]; label: string }) {
  const w = 800;
  const h = 220;
  const pad = 4;
  const max = Math.max(1, ...days.map((d) => d.views), ...days.map((d) => d.visits));
  const views = path(
    days.map((d) => d.views),
    max,
    w,
    h,
    pad,
  );
  const visits = path(
    days.map((d) => d.visits),
    max,
    w,
    h,
    pad,
  );
  const step = days.length > 1 ? (w - pad * 2) / (days.length - 1) : 0;
  const date = (day: string) => short.format(new Date(`${day}T00:00:00Z`));
  return (
    <figure className="adm-chart">
      <div className="adm-chart-legend">
        <span className="adm-chart-key views">Views</span>
        <span className="adm-chart-key visits">Visits</span>
        <span className="muted mono">max {number.format(max)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label}>
        <line x1={0} x2={w} y1={pad} y2={pad} className="adm-chart-grid" vectorEffect="non-scaling-stroke" />
        <line x1={0} x2={w} y1={h / 2} y2={h / 2} className="adm-chart-grid" vectorEffect="non-scaling-stroke" />
        <path d={`${views} L${w - pad} ${h} L${pad} ${h} Z`} className="adm-spark-area" />
        <path d={views} className="adm-spark-line" vectorEffect="non-scaling-stroke" />
        <path d={visits} className="adm-chart-visits" vectorEffect="non-scaling-stroke" />
        {days.map((d, i) => (
          <rect key={d.day} x={pad + i * step - step / 2} y={0} width={Math.max(step, 1)} height={h} className="adm-spark-hit">
            <title>{`${date(d.day)}: ${number.format(d.views)} views, ${number.format(d.visits)} visits`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="adm-chart-axis muted mono">
        <span>{days[0] ? date(days[0].day) : ""}</span>
        <span>{days.at(-1) ? date(days.at(-1)!.day) : ""}</span>
      </figcaption>
    </figure>
  );
}
