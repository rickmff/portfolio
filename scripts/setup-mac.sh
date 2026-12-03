#!/usr/bin/env bash
# Gets this Mac ready to film and publish portfolio projects, without questions. Safe to re-run.
#   bash scripts/setup-mac.sh
# Installs what is missing: ffmpeg (Homebrew), the pnpm dependencies, Playwright's Chromium
# headless shell (unpacking the archive by hand when Playwright's own unpacker hangs, as it does
# under Node 26), and checks the content API token without printing it.
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$PATH"
cd "$(dirname "$0")/.."

ok() { printf '  ✓ %s\n' "$1"; }
todo() { printf '  ✗ %s\n' "$1"; }

command -v node >/dev/null || { todo "node missing: brew install node"; exit 1; }
ok "node $(node -v)"

command -v ffmpeg >/dev/null || brew install ffmpeg >/dev/null
ok "ffmpeg"

if [ ! -d node_modules ]; then
  if command -v pnpm >/dev/null; then pnpm install --silent; else npx -y "pnpm@$(node -p 'require("./package.json").packageManager.split("@")[1]')" install --silent; fi
fi
ok "dependencies"

# Playwright's Chromium headless shell. Playwright's own installer downloads fine but its unzip step
# hangs under Node 26, so read the location and URL from its dry run and fetch + unpack it here.
DRY=$(npx playwright install --dry-run chromium-headless-shell 2>/dev/null | sed -n '/chromium-headless-shell/,/^$/p')
SHELL_DIR=$(printf '%s\n' "$DRY" | awk -F': *' '/Install location/{print $2; exit}')
URL=$(printf '%s\n' "$DRY" | awk -F': *' '/Download url/{print $2; exit}')
[ -n "$SHELL_DIR" ] || { todo "could not read Playwright's browser location"; exit 1; }
if [ -f "$SHELL_DIR/INSTALLATION_COMPLETE" ]; then
  ok "chromium headless shell"
else
  ZIP=$(mktemp -t chromium).zip
  curl -fsSL --retry 3 -o "$ZIP" "$URL"
  rm -rf "$SHELL_DIR" "$(dirname "$SHELL_DIR")/__dirlock"
  mkdir -p "$SHELL_DIR" && unzip -q "$ZIP" -d "$SHELL_DIR" && touch "$SHELL_DIR/INSTALLATION_COMPLETE" && rm -f "$ZIP"
  ok "chromium headless shell (installed)"
fi

TOKEN_FILE="$HOME/.config/portfolio/token"
if [ -z "${PORTFOLIO_TOKEN:-}" ] && [ ! -s "$TOKEN_FILE" ] && command -v bwsecret >/dev/null; then
  mkdir -p "$(dirname "$TOKEN_FILE")"
  bwsecret stdin "Portfolio content API" -- sh -c "umask 077; cat > '$TOKEN_FILE'" >/dev/null 2>&1 || rm -f "$TOKEN_FILE"
fi
TOKEN="${PORTFOLIO_TOKEN:-$( [ -s "$TOKEN_FILE" ] && cat "$TOKEN_FILE" || true)}"
if [ -z "$TOKEN" ]; then
  # Nowhere to read it from (Vercel keeps CONTENT_API_TOKEN as Sensitive, so its value can't be read
  # back): make a new one, keep it here, and put it on the clipboard for the user to paste into Vercel.
  mkdir -p "$(dirname "$TOKEN_FILE")"
  (umask 077; openssl rand -hex 32 | tr -d '\n' >"$TOKEN_FILE")
  chmod 600 "$TOKEN_FILE"
  pbcopy <"$TOKEN_FILE" 2>/dev/null || true
  todo "new content API token created in $TOKEN_FILE and copied to the clipboard: paste it as CONTENT_API_TOKEN in Vercel (portfolio → Settings → Environment Variables, Production), then Redeploy"
  exit 3
fi
code=$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $TOKEN" https://rickmff.com/api/content/harness)
if [ "$code" = 200 ]; then ok "content API token"; else
  pbcopy <<<"$TOKEN" 2>/dev/null || true
  todo "content API token rejected ($code). It is on the clipboard: paste it as CONTENT_API_TOKEN in Vercel (Production), then Redeploy"
  exit 2
fi
