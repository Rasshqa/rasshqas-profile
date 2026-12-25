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

echo "==> Bundle isolation check (/ and /cv must not leak /lab, zustand, or LabAudio)"
node scripts/check-bundle-isolation.mjs
