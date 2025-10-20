#!/usr/bin/env bash
set -euo pipefail

export DENO_INSTALL="$HOME/.deno"
export PATH="$DENO_INSTALL/bin:$PATH"
if [ -n "${GITHUB_PATH-}" ]; then
  echo "$DENO_INSTALL/bin" >> "$GITHUB_PATH"
fi

if ! command -v deno >/dev/null 2>&1; then
  echo "[build] Installing Deno..."
  curl -fsSL https://deno.land/install.sh | sh -s -- -q v2.5.4
else
  echo "[build] Using existing Deno"
fi

echo "deno version: $(deno --version)"
