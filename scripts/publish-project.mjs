// Publishes a filmed project to the Latest Work gallery in one go, with no manual step:
// uploads the four files showcase-project.mjs wrote, fills in the media URLs and the card tint,
// creates the project (or updates it when the slug already exists), optionally moves it to the
// front of the gallery, and checks the live pages.
//   node scripts/publish-project.mjs capture/<slug> [--first] [--dry-run]
// Reads capture/<slug>/payload.base.json (title, slug, summary, body, translations.pt, …) and
// writes capture/<slug>/payload.json (exactly what was sent) and capture/<slug>/result.json.
// The token comes from $PORTFOLIO_TOKEN, else ~/.config/portfolio/token, else the Bitwarden item
// "Portfolio content API" through bwsecret (then it is saved to ~/.config/portfolio/token, 600).
// The token is never printed.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { first: { type: "boolean", default: false }, "dry-run": { type: "boolean", default: false } },
});
const dir = path.resolve(positionals[0] ?? "");
if (!positionals[0] || !existsSync(path.join(dir, "payload.base.json")))
  throw new Error("Usage: node scripts/publish-project.mjs capture/<slug> [--first]  (needs payload.base.json there)");

const API = process.env.PORTFOLIO_API ?? "https://rickmff.com/api/content";
const SITE = new URL(API).origin;
const TOKEN_FILE = path.join(os.homedir(), ".config/portfolio/token");
const BW_ITEM = "Portfolio content API";

async function token() {
  if (process.env.PORTFOLIO_TOKEN) return process.env.PORTFOLIO_TOKEN.trim();
  if (existsSync(TOKEN_FILE)) return (await readFile(TOKEN_FILE, "utf8")).trim();
  const bw = path.join(os.homedir(), ".local/bin/bwsecret");
  if (existsSync(bw)) {
    try {
      await mkdir(path.dirname(TOKEN_FILE), { recursive: true });
      execFileSync(bw, ["stdin", BW_ITEM, "--", "sh", "-c", `umask 077; cat > "${TOKEN_FILE}"`], { stdio: ["ignore", "ignore", "pipe"] });
      await chmod(TOKEN_FILE, 0o600);
      return (await readFile(TOKEN_FILE, "utf8")).trim();
    } catch {
      /* fall through to the error below */
    }
  }
  throw new Error(
    `No content API token. Put CONTENT_API_TOKEN (from the portfolio project on Vercel) in ${TOKEN_FILE} (chmod 600) ` +
      `or in Bitwarden as "${BW_ITEM}".`,
  );
}

const TOKEN = opt["dry-run"] ? "" : await token();
const auth = { Authorization: `Bearer ${TOKEN}` };
async function api(method, p, body) {
  const init = { method, headers: { ...auth } };
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`${API}${p}`, init);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, json };
}

if (!opt["dry-run"]) {
  const check = await api("GET", "/harness");
  if (check.status !== 200) throw new Error(`Token check failed: GET /harness returned ${check.status}`);
  console.error("token ok");
}

// Card tint: the page colour in the poster's corners (the four 40×40 corners, averaged).
function tint(file) {
  const px = [];
  for (const [x, y] of [["0", "0"], ["iw-40", "0"], ["0", "ih-40"], ["iw-40", "ih-40"]]) {
    const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", file, "-vf", `crop=40:40:${x}:${y},scale=1:1`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
    px.push([...raw.subarray(0, 3)]);
  }
  const avg = [0, 1, 2].map((i) => Math.round(px.reduce((s, p) => s + p[i], 0) / px.length));
  return "#" + avg.map((v) => v.toString(16).padStart(2, "0")).join("");
}

// On Vercel the API takes at most 4 MB per request (the function body cap is 4.5 MB). A film that is
// bigger is re-encoded with two-pass x264 to land just under it; the original stays untouched.
const MAX_BYTES = 3.8 * 1024 * 1024;
async function fitted(file) {
  const { size } = await stat(file);
  if (size <= MAX_BYTES || !file.endsWith(".mp4")) return file;
  const seconds = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString());
  const kbps = Math.floor((MAX_BYTES * 8) / 1000 / seconds) - 8;
  const out = file.replace(/\.mp4$/, ".web.mp4");
  const log = path.join(os.tmpdir(), `x264-${path.basename(file)}`);
  // Drawn at 3/4 size (1440×810 desktop, 810×1440 mobile: the site's real layout size, still sharper
  // than any card): at this bitrate it keeps fast scrolls free of the blocking 1080p shows.
  const common = ["-y", "-loglevel", "error", "-i", file, "-vf", "scale=trunc(iw*3/8)*2:-2:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-b:v", `${kbps}k`, "-pix_fmt", "yuv420p", "-an", "-passlogfile", log];
  execFileSync("ffmpeg", [...common, "-pass", "1", "-f", "mp4", "/dev/null"]);
  execFileSync("ffmpeg", [...common, "-pass", "2", "-movflags", "+faststart", out]);
  console.error(`re-encoded ${path.basename(file)} ${(size / 1048576).toFixed(1)} MB → ${((await stat(out)).size / 1048576).toFixed(1)} MB (${kbps} kb/s)`);
  return out;
}

const base = JSON.parse(await readFile(path.join(dir, "payload.base.json"), "utf8"));
const files = { showcaseUrl: "showcase.mp4", showcasePosterUrl: "showcase.webp", previewMobileUrl: "mobile.mp4", coverMobileUrl: "mobile.webp" };
const media = {};
for (const [field, name] of Object.entries(files)) {
  const f = path.join(dir, name);
  if (!existsSync(f)) {
    console.error(`skip ${name} (not filmed)`);
    continue;
  }
  if (opt["dry-run"]) {
    media[field] = `/media/<${name}>`;
    continue;
  }
  const form = new FormData();
  form.append("file", new Blob([await readFile(await fitted(f))]), name);
  const up = await api("POST", "/media", form);
  if (up.status >= 300 || !up.json?.url) throw new Error(`Upload of ${name} failed: ${up.status} ${JSON.stringify(up.json)}`);
  media[field] = up.json.url;
  console.error(`uploaded ${name} → ${up.json.url}`);
}

const payload = {
  ...base,
  tint: base.tint ?? (existsSync(path.join(dir, "showcase.webp")) ? tint(path.join(dir, "showcase.webp")) : "#fafafa"),
  ...media,
  ...(media.previewMobileUrl ? { showcaseMobileAt: null } : {}),
};
await writeFile(path.join(dir, "payload.json"), JSON.stringify(payload, null, 2) + "\n");
if (opt["dry-run"]) {
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

let saved = await api("POST", "/projects", payload);
let action = "created";
if (saved.status === 409) {
  const list = await api("GET", "/projects");
  const existing = list.json.find((p) => p.slug === payload.slug);
  if (!existing) throw new Error(`409 on create but no project with slug ${payload.slug}`);
  saved = await api("PATCH", `/projects/${existing.id}`, payload);
  action = "updated";
}
if (saved.status >= 300) throw new Error(`Saving the project failed: ${saved.status} ${JSON.stringify(saved.json)}`);
const id = saved.json.id ?? saved.json.project?.id;
console.error(`${action} project ${payload.slug} (${id})`);

let projects = (await api("GET", "/projects")).json;
const sorted = (rows) => [...rows].sort((a, b) => (a.sort ?? 1e9) - (b.sort ?? 1e9));
if (opt.first) {
  const mine = projects.find((p) => p.slug === payload.slug);
  const ids = [mine.id, ...sorted(projects).filter((p) => p.id !== mine.id).map((p) => p.id)];
  const r = await api("POST", "/reorder", { collection: "projects", ids });
  if (r.status >= 300) throw new Error(`Reorder failed: ${r.status} ${JSON.stringify(r.json)}`);
  projects = (await api("GET", "/projects")).json;
}

const status = async (u, headers = {}) => (await fetch(u, { headers, redirect: "manual" })).status;
const home = await (await fetch(SITE, { headers: { "Accept-Language": "en" } })).text();
const result = {
  action,
  id,
  slug: payload.slug,
  order: sorted(projects).map((p) => p.slug),
  checks: {
    [`${SITE}/work/${payload.slug}`]: await status(`${SITE}/work/${payload.slug}`, { "Accept-Language": "en" }),
    [`${SITE}/pt/work/${payload.slug}`]: await status(`${SITE}/pt/work/${payload.slug}`, { "Accept-Language": "pt-BR" }),
    homeMentions: home.includes(payload.title),
  },
};
await writeFile(path.join(dir, "result.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
