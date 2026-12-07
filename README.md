<div align="center">

# Portfolio

The source of [rickmff.com](https://rickmff.com), the personal site of Henrique Matos.<br>
Projects, books and writing, with a small backoffice to manage it all.

[![Next.js](https://img.shields.io/badge/Next.js_15-000?logo=nextdotjs&logoColor=fff)](https://nextjs.org)
[![React](https://img.shields.io/badge/React_19-000?logo=react&logoColor=fff)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_4-000?logo=tailwindcss&logoColor=fff)](https://tailwindcss.com)
[![Turso](https://img.shields.io/badge/Turso-000?logo=turso&logoColor=fff)](https://turso.tech)
[![Vercel](https://img.shields.io/badge/Vercel-000?logo=vercel&logoColor=fff)](https://vercel.com)

<img src="docs/readme/home.webp" alt="Home page of rickmff.com" width="100%">

</div>

## What's inside

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/work.webp" alt="Project gallery">
      <b>Projects</b><br>
      A gallery of work, each with its own case study.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/books.webp" alt="3D bookshelf">
      <b>Books</b><br>
      An interactive 3D bookshelf, with notes and quotes.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/admin.webp" alt="Backoffice editor">
      <b>Backoffice</b><br>
      A Notion-style editor for every page. Google sign-in, one account.
    </td>
    <td width="50%" valign="top">
      <b>Also</b>
      <ul>
        <li>Blog in English and Portuguese, with RSS and interactive demos inside posts.</li>
        <li>Content API at <code>/api/content</code> to publish from scripts.</li>
        <li>Sitemap, Open Graph images and <code>llms.txt</code>.</li>
        <li>Traffic in the backoffice: page views and visits for every site you own, from Cloudflare Web Analytics.</li>
        <li>An AI avatar on About that answers from the site's content (Claude, opt-in with <code>ANTHROPIC_API_KEY</code>).</li>
      </ul>
    </td>
  </tr>
</table>

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Drizzle ORM on Turso (libSQL) · Tiptap · Vercel Blob, Analytics and Flags

## Run locally

Requires Node.js 20+ and pnpm 10.

```bash
pnpm install
cp .env.example .env.local
pnpm db:migrate && pnpm db:seed
pnpm dev                      # http://localhost:3000
```

Without Turso variables, the app uses a local SQLite file (`./data/portfolio.db`) and stores uploads in `./uploads`.

<details>
<summary><b>Environment variables</b></summary>

| Variable | Required | Purpose |
| --- | --- | --- |
| `SESSION_SECRET` | Yes | Signs admin sessions. `openssl rand -base64 48` |
| `SITE_URL` | Yes | Public URL for OAuth, sitemap and canonical links. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | For `/admin` | Google OAuth. Redirect URI: `<SITE_URL>/admin/auth/callback` |
| `ADMIN_EMAIL` | For `/admin` | The only Google account allowed in. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Production | Turso database. Empty means local SQLite. |
| `BLOB_READ_WRITE_TOKEN` | No | Uploads to Vercel Blob instead of disk. |
| `CONTENT_API_TOKEN` | No | Enables the content API (32+ chars). |
| `AVATAR_EVAL_TOKEN` | No | Lets `pnpm eval:avatar` skip the avatar's per-visitor limits (32+ chars). Its calls still count against the site's daily total, with their own cap of 100 a day (`AVATAR_DAILY_EVAL`). |
| `CF_ORIGIN_SECRET` | No | Secret (32+ chars) that a Cloudflare Transform Rule sends as `X-Origin-Secret`; when set, `CF-Connecting-IP` is trusted only with it. |
| `GOOGLE_BOOKS_API_KEY` | No | Book previews. |
| `GITHUB_TOKEN` | No | Contribution graph on the home page. |
| `DATABASE_URL` | No | Local database file. Default `file:./data/portfolio.db` |

</details>

<details>
<summary><b>Scripts</b></summary>

| Command | Action |
| --- | --- |
| `pnpm dev` | Dev server. |
| `pnpm build` / `pnpm start` | Production build and server. |
| `pnpm lint` / `pnpm typecheck` | Lint and type-check. |
| `pnpm db:generate` | New migration from `src/db/schema.ts`. |
| `pnpm db:migrate` / `pnpm db:seed` | Apply migrations / seed content. |
| `pnpm db:studio` | Drizzle Studio. |

</details>

## About avatar

The chat on `/about` answers as you, from `llms-full.txt`, the bookshelf and the private notes in
`/admin` → Settings → About avatar. It shows only when `ANTHROPIC_API_KEY` and `SESSION_SECRET` are
set. Each browser gets 20 messages a day, each network (IPv4 address or IPv6 /64) 40, and the whole
site 400 (`AVATAR_DAILY_PER_VISITOR`, `AVATAR_DAILY_PER_NETWORK`, `AVATAR_DAILY_TOTAL`); set a spend
limit in the Anthropic console as the final ceiling. A browser is a signed HttpOnly cookie, so a
reload, a new tab or a new IP keeps the count, and clearing cookies still leaves the network's. A
network gets at most 10 new browser cookies a day (`AVATAR_DAILY_NEW_VISITORS`). The site sits behind
Cloudflare, so the visitor's address comes from `CF-Connecting-IP`, trusted only when the request
arrives from a Cloudflare address (`clientIp()` in `src/lib/avatar.ts`). Every Cloudflare customer shares
those addresses, so set `CF_ORIGIN_SECRET` and add a Transform Rule on the zone (Rules → Transform Rules →
Modify Request Header → Set static `X-Origin-Secret` to the same value, for all requests): then the header
is trusted only on requests that came through this zone.

Security: only a browser on the site's own pages may call `/api/avatar`: Origin, the Sec-Fetch
headers and a browser user agent are required, known crawlers, agents and HTTP libraries are refused,
and Vercel BotID (`src/instrumentation-client.ts`, `checkBotId()` in the route) blocks headless and
scripted browsers. Turn on BotID Deep Analysis in Vercel → Firewall → Rules for the stronger check.
Each browser and network get at most 5 messages a minute, 500 characters a message, 16 KB a request
and 8 turns of history.
Answers are signed with a key derived from `SESSION_SECRET` (HKDF, never the admin session key itself) over the question and the answer, and only signed answers are
accepted back as history, so a visitor can't forge earlier turns or move an answer to another question.
Answers are rendered as React elements, never as HTML, and links show only for paths of this site and
https hosts the public site itself links to. The visitor's message is followed by a system reminder on every
turn, and an answer that contains the prompt's canary word or its section markers is cut off and
replaced. The last 32 characters of a streaming answer are held back until more text arrives, so no part
of a marker reaches the browser before it is caught. Treat the private notes as public anyway: the
checks catch copies, not paraphrases or translations. 
`evals/avatar.json` holds the questions visitors are likely to ask, with what each answer must and
must not say. `pnpm eval:avatar --url https://rickmff.com` asks each one, grades it with Claude and
writes a report to `evals/runs/`. It needs `ANTHROPIC_API_KEY` locally and `AVATAR_EVAL_TOKEN` (32+
chars, the same value locally and in Vercel) to skip the limits. Without it the evals get 403. `--only who,rate` runs some cases.

## Deploy

Import the repo in Vercel, add the Turso integration and a Blob store, then set the variables above. The build runs `pnpm vercel-build`: migrate, seed, then `next build`. It fails on purpose when `TURSO_DATABASE_URL` is missing.

## Traffic

`/admin/traffic` shows a card per site with its image, name, page views, visits and a sparkline (7, 30 or 90 days, by UTC day). The numbers come from [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/), which is free for any number of sites, proxied through Cloudflare or not.

1. In Cloudflare, open Analytics & Logs, Web Analytics, and add each site. Paste the JS snippet it gives into that site's `<head>`.
2. Create an API token with **Account › Account Analytics › Read**.
3. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in Vercel.
4. For this site, set `CLOUDFLARE_BEACON_TOKEN` to the token in its snippet; the layout adds the beacon.
5. In `/admin/traffic`, open each site and paste its site tag (the `siteTag` in the address bar when the site is open in Web Analytics).

Results are cached for 5 minutes.

## Interactive demos in posts

A post can embed a live React component. In the editor, type `/demo` and pick one. In Markdown it is a
fenced block whose language is `demo` and whose only line is the demo id:

````md
```demo
tabular-timer
```
````

The renderer turns it into a marker and `Prose` mounts the component there, with the site's fonts and
styles. To add one, write the component in `src/components/demos/`, list its id in `registry.ts` and
map it in `Demo.tsx`. An unknown id renders nothing, and `llms-full.txt` shows the raw block.

## Structure

```
src/app/(site)   public pages: home, work, books, quotes, blog, about
src/app/admin    backoffice
src/app/api      content API
src/components   UI: 3D book, shelf, gallery, ...
src/components/demos  interactive blocks for posts
src/db           Drizzle schema and connection
src/lib          data, auth, i18n, markdown, SEO
drizzle/         SQL migrations
scripts/         migrate, seed and import scripts
```
