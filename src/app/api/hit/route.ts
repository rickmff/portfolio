import { clientIp } from "@/lib/avatar";
import { recordHit } from "@/lib/traffic";

export const runtime = "nodejs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

/** The page's hostname, from the headers the browser sets itself (a script can't forge them). */
function pageHost(req: Request) {
  for (const value of [req.headers.get("origin"), req.headers.get("referer")]) {
    if (!value || value === "null") continue;
    try {
      return new URL(value).hostname;
    } catch {}
  }
  return "";
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

/**
 * One page view from /t.js on a tracked site. The body is `{"s":"<site key>"}`, sent as text/plain
 * so `navigator.sendBeacon` needs no CORS preflight. Always answers 204: the page has no use for the result.
 */
export async function POST(req: Request) {
  try {
    const raw = (await req.text()).slice(0, 512);
    const key = String((JSON.parse(raw) as { s?: unknown }).s ?? "").slice(0, 60);
    if (key) {
      await recordHit({ key, host: pageHost(req), ip: clientIp(req.headers), ua: req.headers.get("user-agent") ?? "" });
    }
  } catch {}
  return new Response(null, { status: 204, headers: CORS });
}
