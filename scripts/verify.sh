#!/usr/bin/env bash
set -euo pipefail

echo "==> Sync Astro types"
bun run astro sync

echo "==> Typecheck"
bun run typecheck

echo "==> Unit tests (Vitest)"
bun run test

echo "==> Production build"
bun run build
