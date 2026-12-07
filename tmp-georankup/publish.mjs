import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const dir = path.resolve(process.argv[2] ?? ".");
const API = process.env.PORTFOLIO_API ?? "https://rickmff.com/api/content";
const TOKEN = (process.env.PORTFOLIO_TOKEN ?? (await readFile(path.join(os.homedir(), ".config/portfolio/token"), "utf8"))).trim();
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
  try {
    return { status: res.status, json: JSON.parse(text) };
  } catch {
    return { status: res.status, json: text };
  }
}

const check = await api("GET", "/harness");
if (check.status !== 200) throw new Error(`Token check failed: ${check.status}`);
const list = await api("GET", "/projects");
const project = list.json.find((p) => p.slug === "georankup");
if (!project) throw new Error("No project with slug georankup");
console.error("before", JSON.stringify({ id: project.id, showcaseUrl: project.showcaseUrl, previewMobileUrl: project.previewMobileUrl }));

const files = { showcaseUrl: "showcase.mp4", showcasePosterUrl: "showcase.webp", previewMobileUrl: "mobile.mp4", coverMobileUrl: "mobile.webp" };
const media = {};
for (const [field, name] of Object.entries(files)) {
  const form = new FormData();
  form.append("file", new Blob([await readFile(path.join(dir, name))]), name);
  const up = await api("POST", "/media", form);
  if (up.status >= 300 || !up.json?.url) throw new Error(`Upload of ${name} failed: ${up.status} ${JSON.stringify(up.json)}`);
  media[field] = up.json.url;
  console.error(`uploaded ${name} -> ${up.json.url}`);
}
const saved = await api("PATCH", `/projects/${project.id}`, { ...media, showcaseMobileAt: null });
if (saved.status >= 300) throw new Error(`PATCH failed: ${saved.status} ${JSON.stringify(saved.json)}`);
const site = new URL(API).origin;
const page = await (await fetch(`${site}/work/georankup`, { headers: { "Accept-Language": "en" } })).text();
console.log(JSON.stringify({ id: project.id, ...media, live: Object.values(media).every((u) => page.includes(u)) }, null, 2));
