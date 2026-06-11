#!/usr/bin/env bash
# Verification gate for Desert Camel Race.
# Runs the full quality suite. Keep this green after every meaningful change.
set -euo pipefail

cd "$(dirname "$0")/.."

step() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }

step "Typecheck (tsc -b)"
npx tsc -b

step "Lint (eslint)"
npm run lint

step "Unit tests (vitest)"
npm test

step "Production build (vite build)"
npm run build

printf '\n\033[1;32m✓ verify.sh passed — everything is green.\033[0m\n'
