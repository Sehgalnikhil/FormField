#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
fixture=$(mktemp -d)
export FORMFIELD_DB_PATH="$fixture/store.db" FORMFIELD_UPLOADS_DIR="$fixture/uploads"
backend/.venv/bin/python -m uvicorn main:app --app-dir backend --port 18409 >"$fixture/api.log" 2>&1 &
api_pid=$!
(cd frontend && exec node node_modules/next/dist/bin/next start -p 18410) >"$fixture/web.log" 2>&1 &
web_pid=$!
trap 'kill "$api_pid" "$web_pid" 2>/dev/null || true' EXIT
sleep 1
kill -0 "$api_pid" "$web_pid"
node review/scripts/browser.cjs
