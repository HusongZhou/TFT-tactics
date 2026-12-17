#!/bin/zsh
set -eu
cd -- "${0:A:h}"

# Finder may start Terminal without the Node version manager's shell setup.
path+=("$HOME/.local/share/fnm/aliases/default/bin" /opt/homebrew/bin /usr/local/bin)
url=http://localhost:4173

tft_is_running() {
  curl -qfs --noproxy '*' --max-time 1 http://127.0.0.1:4173/ | cmp -s public/index.html -
}

if tft_is_running; then
  exec open "$url"
fi

if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' 2>/dev/null; then
  echo 'TFT Tactics requires Node.js 22 or later.' >&2
  exit 1
fi

echo "Open $url and keep this window open. Press Control-C to stop."
(
  for attempt in {1..30}; do
    if tft_is_running; then
      open "$url"
      exit
    fi
    sleep 0.1
  done
) &
export HOST=127.0.0.1 PORT=4173
exec node server.mjs
