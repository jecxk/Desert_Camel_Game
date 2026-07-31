# Autonomous improvement session — Desert Camel Race

This prompt is self-contained: hand it to an agent with no other instruction
and it will run a full, multi-fix work session unattended.

## What you are working on

Desert Camel Race — an original browser board game (Vietnamese UI) about a
chaotic camel race: 5 racing camels + 2 reverse-moving donkeys, stacking/carry
movement, leg and final betting, traps, AI players. React + Vite + TypeScript +
Tailwind + Three.js (3D board, with a 2D fallback) + Vitest. Hot-seat play with
`localStorage` persistence; optional self-hosted rooms via `server.js`.

## What "better" means here

Read `GOAL.md` first: it defines how the finished game should feel (tense and
readable, tactile and alive, chaotic but fair, hot-seat and friend friendly,
forgiving, self-explanatory) and the hard constraints. Every change must move
the app toward GOAL — check each fix against it.

## How to work (in order)

1. Follow the startup routine in `AGENTS.md` exactly, including a green
   `./scripts/verify.sh` baseline before you change anything.
2. Read `docs/backlog/active.md` — its "next action" is your first task. Then
   read `docs/backlog/roadmap.md` and pick the next item that clearly moves
   toward GOAL.md. Work the queue; don't invent work that isn't queued.
3. Keep changes narrow and testable. Multiple small improvements are better
   than one giant change. Rule changes ship with unit tests in
   `src/game/gameLogic.test.ts`.
4. Run `./scripts/verify.sh` after every meaningful change — keep the repo
   green continuously, never accumulate breakage.
5. If something breaks while you work, fix it — that is now your task.
6. If an approach isn't working after a few tries, step back and try something
   different.
7. Document as you go: update `docs/backlog/active.md` continuously; move
   finished items to `done.md`; write a dated notice for any trap you discover
   and index it in `docs/agent/index.md` the same day.
8. Commit when verification passes. Inspect `git status`/`git diff` first, and
   match the message style of `git log --oneline`. Don't push.

## Boundaries

- Don't refactor for its own sake. Don't drift from `GOAL.md` (original work
  only, no hosted backend, self-hosted multiplayer only, Vietnamese-only UI).
- Keep `src/game/` pure and tested; keep rendering in `src/components/`
  (ADR-0001). Don't add fields to `GameState` that can be derived (ADR-0003).
- Stability first: between a risky feature and a solid fix, pick the fix — but
  don't use "stability" as an excuse to do nothing.
- All user-facing text stays Vietnamese (ADR-0004).

## Done when

- [ ] `./scripts/verify.sh` passes.
- [ ] The "next action" in `active.md` is complete and verified, plus at least
      1–2 more real improvements from the roadmap queue (not whitespace or
      comments).
- [ ] `docs/backlog/active.md` reflects the current state: next action,
      acceptance criteria, last verification result.
- [ ] Any discovered trap/invariant is recorded as a dated notice or gotcha.
- [ ] Work is committed with a clear message.
