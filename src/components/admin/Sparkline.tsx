/** A small area chart of daily views, drawn on the server. The last point is today. */
export function Sparkline({ days, label }: { days: { day: string; views: number }[]; label: string }) {
  const w = 280;
  const h = 64;
  const pad = 3;
  const max = Math.max(1, ...days.map((d) => d.views));
  const step = days.length > 1 ? (w - pad * 2) / (days.length - 1) : 0;
  const pts = days.map((d, i) => [pad + i * step, h - pad - (d.views / max) * (h - pad * 2)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts.at(-1)![0].toFixed(1)} ${h} L${pad} ${h} Z`;
  const [lx, ly] = pts.at(-1)!;
  return (
    <svg className="adm-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={area} className="adm-spark-area" />
      <path d={line} className="adm-spark-line" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="2.5" className="adm-spark-dot" />
      {days.map((d, i) => (
        <rect key={d.day} x={pad + i * step - step / 2} y={0} width={Math.max(step, 1)} height={h} className="adm-spark-hit">
          <title>{`${d.day}: ${d.views} ${d.views === 1 ? "view" : "views"}`}</title>
        </rect>
      ))}
    </svg>
  );
}
