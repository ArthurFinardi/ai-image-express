#!/usr/bin/env bash
set -euo pipefail

export DENO_INSTALL="$HOME/.deno"
export PATH="$DENO_INSTALL/bin:$PATH"

if ! command -v deno >/dev/null 2>&1; then
  echo "[build] Installing Deno..."
  curl -fsSL https://deno.land/install.sh | sh -s -- -q
else
  echo "[build] Using preinstalled Deno"
fi

echo "[build] Running deno task web --build"
deno task web --build
