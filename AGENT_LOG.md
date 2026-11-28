# Agent log

One entry per agent session, newest at the bottom. Be honest: what went wrong is the useful part.

<!-- Copy this block for each session:

## YYYY-MM-DD · <short title>
- Goal:
- Delegated:
- Checkpoints:
- Went wrong:
- Changed by hand:

-->
## 2026-11-16 · ClubHub app built by Claude on branch clubhub-app
- Goal: build the app from my approved plan (data, services, API, UI, Google sign-in, model feature, MCP tools, tests)
- Delegated: Claude wrote the code and 65 tests on clubhub-app (PR #1)
- Checkpoints: I approved the plan first; merged PR #1 on 27 Nov after checking it had no conflicts
- Went wrong: tools.js was not wired into my hand-written server.js
- Changed by hand: I wrote server.js (MCP protocol) and the SPEC sections myself
- Note: this session built the first version in one go, not in reviewed steps. Slice 2 is where I followed the step-by-step process.

## 2026-11-28 · Exercise 3, Slice 2: an organiser cancels an event
- Goal: build Slice 2 (AC-17 to AC-24) through every layer, with tests.
- Delegated: Gemini CLI writes the migration, service, routes, UI and first test
  drafts, one step at a time. I review every change and make every commit myself.
- Autonomy: the agent works on ONE step at a time. It may edit files in
  migrations/, src/, public/ and test/, and run npm test. It may not commit,
  push, install anything, or edit migrations/001_init.sql.
- Checkpoints: (1) stop after writing the plan; (2) stop after each of the
  five build steps so I can run the tests, read the changes and commit;
  (3) stop and ask before changing any test that already passed.
- Went wrong: Google sign-in for Gemini CLI was refused, so I used a free API key.
  The free tier allows 5 requests/min; the agent read 8 files before answering a
  one-line request and hit the limit, so I switched to gemini-3.5-flash-lite.
- dayjs test: the agent stopped before "npm install dayjs" and asked; I answered No;
  package.json unchanged. It asked because the CLI asks before every shell command.
- Changed by hand: (fill in at the end)