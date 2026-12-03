export const runtime = "nodejs";

const MAX_BYTES = 16_000;

type Report = Record<string, unknown>;

const field = (r: Report, ...keys: string[]) => {
  for (const k of keys) if (typeof r[k] === "string") return (r[k] as string).slice(0, 300);
  return "";
};

/**
 * Receives Content-Security-Policy violation reports, in both the old `report-uri` shape
 * ({"csp-report": {...}}) and the Reporting API shape ([{type, body}]), and writes one short line
 * per violation to the logs. Nothing is stored. Bodies are capped so the endpoint can't be used to
 * flood the logs with large payloads.
 */
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return new Response(null, { status: 413 });
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return new Response(null, { status: 413 });
  let data: unknown = null;
  try {
    data = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const reports: Report[] = Array.isArray(data)
    ? data.filter((r) => r?.type === "csp-violation" && r.body && typeof r.body === "object").map((r) => r.body as Report)
    : data && typeof data === "object" && (data as Report)["csp-report"] && typeof (data as Report)["csp-report"] === "object"
      ? [(data as Report)["csp-report"] as Report]
      : [];
  for (const r of reports.slice(0, 10)) {
    console.warn(
      "csp-violation",
      JSON.stringify({
        directive: field(r, "effectiveDirective", "effective-directive", "violated-directive"),
        blocked: field(r, "blockedURL", "blocked-uri"),
        page: field(r, "documentURL", "document-uri"),
        source: field(r, "sourceFile", "source-file"),
        line: typeof r.lineNumber === "number" ? r.lineNumber : typeof r["line-number"] === "number" ? r["line-number"] : undefined,
      }),
    );
  }
  return new Response(null, { status: 204 });
}
