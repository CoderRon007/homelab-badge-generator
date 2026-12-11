#!/usr/bin/env bash
cd "$(dirname "$0")"
PORT="${PORT:-3000}"
if command -v python3 >/dev/null; then exec python3 -m http.server "$PORT" --bind 0.0.0.0
else exec npx --yes serve -l "$PORT" .; fi
