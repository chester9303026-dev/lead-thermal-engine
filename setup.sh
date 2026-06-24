#!/usr/bin/env bash
# One-command setup for Lead Thermal Engine.
# Installs Node + Python dependencies and creates your .env.
# After it finishes: add your API keys to .env, then run `npm run dev`.
set -e

echo "▶ Lead Thermal Engine — setup"

# 1. .env (never overwrite an existing one — it may hold your keys)
if [ -f .env ]; then
  echo "✓ .env already exists — leaving it untouched"
else
  cp .env.example .env
  echo "✓ created .env from .env.example — remember to add your keys"
fi

# 2. Node dependencies (web app + proxy)
echo "▶ installing Node dependencies…"
npm install

# 3. Python (venv + collector dependencies)
PY="$(command -v python3 || command -v python || true)"
if [ -z "$PY" ]; then
  echo "✗ Python 3 not found. Install it, then re-run: npm run setup"
  exit 1
fi
echo "▶ setting up Python (venv + requirements)…"
"$PY" -m venv .venv
# shellcheck disable=SC1091
. .venv/bin/activate
pip install --quiet --upgrade pip
pip install --quiet -r requirements.txt

echo ""
echo "✅ Done. Next steps:"
echo "   1. Open .env and paste your GOOGLE_MAPS_API_KEY (+ ANTHROPIC_API_KEY for AI openers)"
echo "   2. Start the app:   npm run dev"
echo "   3. Collect leads:   source .venv/bin/activate && python collector.py"
