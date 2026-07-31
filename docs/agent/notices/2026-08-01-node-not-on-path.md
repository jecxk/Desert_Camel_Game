# `node`/`npm` not on PATH in non-interactive shells

- **Status**: active
- **Scope**: this machine (macOS, Homebrew toolchain); any non-interactive
  shell, including agent sessions and cron-like runs
- **Related**: `scripts/verify.sh`, `npm run ...` commands
- **Why it matters**: `./scripts/verify.sh` and `npm run ...` fail with
  "command not found" (e.g. `npx: Kommando nicht gefunden`) even though the
  toolchain is installed — a confusing false alarm that looks like a broken repo.
- **Required behavior**: run `export PATH="/opt/homebrew/bin:$PATH"` first in
  any non-interactive shell, or prefix commands with it.
- **Revisit when**: node is installed via a different toolchain (nvm, volta,
  system-wide) so the export is unnecessary.
