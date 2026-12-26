#!/bin/bash
set -euo pipefail

if [ "$CLAUDE_CODE_REMOTE" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# npm — skip if nothing changed since last successful install
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  npm install --silent 2>&1 | tail -3
  sha256sum .claude/hooks/session-start.sh package.json package-lock.json > "$hashes" || rm -f "$hashes"
fi

# Activate pre-commit hook
if [ -f scripts/setup.sh ]; then
  bash scripts/setup.sh
fi
