---
name: portfolio-project
description: Puts a website in the Latest Work gallery of rickmff.com from just its URL, start to finish with no manual step and no questions unless a fact is truly unknown — research, EN/PT case study, 60 fps desktop + mobile films, review, upload, publish, order, live check and the content PR. Use for "coloca <url> nos meus projetos", "add <url> to my portfolio", "adiciona esse projeto", or a bare project URL sent for the portfolio.
---

# Projeto no portfolio, automático

The user wants to send a URL and see the project live, well done, with nothing to do on their side. Run the whole flow yourself; talk to the user in Portuguese; send one report at the end. The general rules (fields, languages, API, PR) live in `.claude/skills/portfolio/SKILL.md`; this skill is the fast path for projects and wins where they differ.

## How the flow works (and where it breaks)

```
URL ─▶ research ─▶ write EN+PT ─┐
   └─▶ setup-mac ─▶ film ─▶ contact sheets ─▶ review/fix loop ─┴─▶ publish-project ─▶ live check ─▶ PR
```

Everything after "write" needs the user's **Mac** (open internet, ffmpeg, Chromium, the token). A cloud session cannot reach rickmff.com or most sites: there, do research and writing in the session and hand the Mac a Remote Control session with the exact commands and the `payload.base.json` content. Known failure points, already handled by the scripts:

| Where | What happens | Handled by |
| --- | --- | --- |
| Fresh Mac | no repo, no ffmpeg/pnpm/Chromium | `gh repo clone rickmff/portfolio ~/Code/portfolio`, then `bash scripts/setup-mac.sh` |
| Playwright install | download ok, unzip hangs forever under Node 26 | `setup-mac.sh` downloads and unzips it with curl/unzip |
| Token | not on the Mac | `PORTFOLIO_TOKEN`, else `~/.config/portfolio/token`, else Bitwarden item **"Portfolio content API"** via `bwsecret` (saved to the file, 600). Vercel can't give it back: the portfolio project is in another Vercel account (the connector can't see it) and `CONTENT_API_TOKEN` is Sensitive, so its value is never shown. If none exists, `setup-mac.sh` generates a new one (`openssl rand -hex 32`) into the file and the clipboard and exits 3: ask the user once to paste it as `CONTENT_API_TOKEN` in Vercel (portfolio → Settings → Environment Variables, Production) and Redeploy, then poll `GET $API/harness` every 30 s until 200 and carry on by yourself. Never print the token. |
| Upload size | Vercel refuses request bodies over 4.5 MB (413 `FUNCTION_PAYLOAD_TOO_LARGE`); the API takes 4 MB per file, and films come out at 6–10 MB | `publish-project.mjs` re-encodes any bigger film (two-pass x264 at 3/4 size, 1440×810 / 810×1440) to ~3.8 MB before upload, keeping the original |
| Slug already taken | POST returns 409 | `publish-project.mjs` PATCHes the existing row |
| Wrong language, banners, intros | site films in PT or with overlays | `--lang en` (default), `--hide`, `--wait`; see the review loop |

## 1. Research (no questions)

- Read the site (EN version when it exists; WebFetch, or the built-in browser for JS-heavy pages), its other pages (about, pricing, FAQ, docs), and the repo if public (`gh repo view`, README). Check the user's earlier context (memory, the project thread, LinkedIn/About on rickmff.com: `GET $API/settings` → `about`) for their role in it.
- Ask only for what you cannot find and must not invent: usually **the user's role** when the site doesn't say. One short question, with your best guess as the first option. Everything else (year, stack, what it does) comes from research; leave `stack` "" when unknown.

## 2. Write (best result)

Base fields in English, `translations.pt` in natural Brazilian Portuguese (not word for word).
- `title`: product name as the site writes it. `slug`: lowercase title.
- `summary`: one line, ≤ 140 chars: what it is + for whom + the one mechanism that makes it different. No hype words ("revolutionary", "seamless", "AI-powered" as filler).
- `body`: Markdown, three sections `## The problem` / `## What I built` / `## Result` (PT: `## O problema` / `## O que eu construí` / `## Resultado`). Problem: 2 short paragraphs, concrete. What I built: first line states the user's role, then 4–6 bullets `- **Feature.** one sentence on what it does for the person`. Result: real status only (launched, users, dates, metrics found in research); never invent numbers.
- `liveUrl`: the URL as given (the EN path when the site has one). `repoUrl` only if public. `year`: launch year or current year. `published: true`.
- Save it as `capture/<slug>/payload.base.json`. Don't add media fields or `tint`; the publish script fills them.

## 3. Film

```bash
cd ~/Code/portfolio && git pull --ff-only -q || true
bash scripts/setup-mac.sh            # exit 3 = new token made (ask the user to paste it in Vercel), exit 2 = token rejected
node scripts/showcase-project.mjs <url> --out capture/<slug> --lang en --wait 3
```
Takes ~5 min. Run it in the background and wait for it to finish; don't poll.

## 4. Review loop (you judge, the user doesn't)

```bash
ffmpeg -loglevel error -y -i capture/<slug>/showcase.mp4 -vf "fps=1,scale=320:-1,tile=6x5" capture/<slug>/sheet.png
ffmpeg -loglevel error -y -i capture/<slug>/mobile.mp4  -vf "fps=1,scale=180:-1,tile=9x3" capture/<slug>/sheet-mobile.png
```
Look at both sheets. Pass when: every frame is in English, no cookie/consent banner, no popup, chat bubble or intro overlay ("click to skip", loaders), no blank or half-loaded section, the hero is sharp in the first frame (it becomes the poster). Fix and re-film only the failing device (`--device desktop|mobile`):
- banner/overlay/chat widget → `--hide "<selector>"` (find it in the DOM with the browser) 
- blank or late sections, intro animation in frame 1 → `--wait 6`
- page too long, scroll too fast to read → `--desktop 30` / `--mobile 22`; too short and slow → lower them
- still in Portuguese → `--cookie NEXT_LOCALE=en` or the site's own `/en` URL
- the phone should show a different page → `--mobile-url <url>`
At most 3 rounds; if it still fails, publish the best take and say what is off in the report.

## 5. Publish and check

```bash
node scripts/publish-project.mjs capture/<slug> --first
```
Uploads the four files, picks the card `tint` from the poster's corners, creates the project (PATCH when the slug exists), moves it to the front of the gallery (`--first`; drop it when the user said where it goes), and checks `/work/<slug>`, `/pt/work/<slug>` and the home page. It writes `payload.json` (exactly what was sent) and `result.json`. `--dry-run` shows the payload without touching the API.
Pass when both pages are 200 and the home page mentions the title. If not, read the error, fix, and re-run (it is idempotent).

## 6. Record and report

- Content PR, as in `portfolio` skill §6: copy `capture/<slug>/payload.json` to `content/projects/<slug>.json`, branch `content/<slug>`, commit "Projects: add <Title>", push, PR to `main`, merge it yourself when mergeable. When a coordinator session says it will make the PR, skip this and send it the payload instead.
- One report in Portuguese: live links (https://rickmff.com/work/<slug> and /pt/work/<slug>), the new gallery order, the PR link, and anything you couldn't fix. Don't ask for approval of the film or the text; the user can ask for changes after seeing it live.
