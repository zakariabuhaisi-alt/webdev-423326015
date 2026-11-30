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
  
### Plan for Slice 2 (after review)
1. Files: migrations/002_cancel_event.sql (nullable cancelled_at timestamptz);
   src/data/events.js (include cancelled_at, method to set cancelled_at = now());
   src/services/events.js (cancelEvent; register refuses cancelled events with conflict);
   src/routes/events.js (POST /api/events/:id/cancel);
   public/events.html (uses api() and showStatus() from public/app.js, app.js unchanged;
   "Cancel event" button with confirmation, only for organisers of that club via GET /api/me/clubs);
   test/events.test.js (AC-17 to AC-24).
2. Migration: ALTER TABLE events ADD COLUMN cancelled_at timestamptz;
3. POST /api/events/:id/cancel: 200 cancelled, 400 non-numeric id, 401 signed out,
   403 not an organiser of the club, 404 no such event, 409 already cancelled.
   POST /api/events/:id/registrations: also 409 when the event is cancelled (AC-20).
   GET /api/events: cancelled events included with cancelled: true and no places left (AC-21, AC-22).
4. cancelEvent(user, eventId) check order: signed in (401) -> valid id (400) and event
   exists (404) -> organiser of the club via data.clubs.roleOf (403) -> already
   cancelled (409) -> set cancelled_at = now(), return the event (200).
5. UI: loading, empty, error, success states; cancelled events show a "Cancelled"
   badge, no Register button and no places left.
6. Tests named AC-17 ... AC-24; AC-21 and AC-22 check the GET /api/events answer.

Changed in review: Gemini's first plan used DELETE /api/events/:id, which
contradicts my non-goal "no deleting", so I changed it to POST /api/events/:id/cancel.
It checked "already cancelled" (409) before "organiser" (403); I put the
permission check first: 401, 404, 403, 409. It named public/events.js, which
does not exist; the page script is in public/events.html. It had no Cancel
button; I added one for organisers only, with confirmation. I chose a
nullable cancelled_at column instead of a boolean, so we also know when.
AC-21/22 are tested through the GET /api/events answer, not the HTML.

- What the agent did: Gemini wrote migration 002, markCancelled, cancelEvent, the cancelled check in register(), the cancel route, the Cancel event button and badge, and the first drafts of the AC-17..AC-24 tests. One step at a time; I tested, read each diff and made every commit.
- Changed by hand:
  - test/app.test.js: the migrations test now expects 002 and checks that a rerun changes nothing.
  - cancelEvent: replaced "read cancelled_at, then update" with one line that uses markCancelled's answer, so two cancels at the same moment cannot both get 200.
  - HTTP tests: added body: {} to the cancel calls; without it my API answers 415 (JSON-only writes, CSRF defence).
  - UI: in review I found Cancel event replaced Save my place for organisers; I sent a correction and Gemini fixed it.
- Went wrong during the build: the free tier hit 250k input tokens per minute (waited, then continued); a "!=" in my prompt switched Gemini into shell mode (Esc, resent); Gemini once ran git diff although told not to (read-only, no harm).

## What the agent did that I did not ask for (Slice 2)
- The new cancelled field and placesLeft: null are in every event, so the MCP list_events tool now shows them too. I kept it: the MCP tools should see the same data as the website.
- The events page now loads the list twice on start (once at once, once after /api/me/clubs answers), so the organiser buttons appear. Small cost, kept.
- The "Cancelled" badge is in the same row as the title, as asked; on a narrow card it wraps under the title. That is fine.
- In the AC-24 service test it also checks that the id "abc" gives invalid (400). Kept, it is useful.
- It ran npm test and git diff by itself during some steps, although my prompts said not to run commands. Read-only, no harm, but it shows the prompt alone is not a hard limit.
I checked: git diff --stat 4201c65 HEAD (13 files, no surprises in mcp-server/ or package.json) and read the diffs of events.html, services/events.js and data/events.js.
## 2026-11-29 · Exercise 4: deploy and readiness, with Claude as a guide
- Goal: put ClubHub live (Neon + Render), switch on Google sign-in and the model, check the UI on the live site, write READINESS.md.
- Delegated: Claude told me step by step what to click and type; I did every action on Neon, Render, Google Cloud and AI Studio myself, ran every check and made every commit (ccc5220, 78b6152, f9ea753). Claude never saw a secret.
- Checkpoints: after each step I sent a screenshot or the command output before going on.
- Went wrong: a VS Code edit of course.json was not saved; my first seed paste was not a full postgresql:// URL (ENOTFOUND base); I typed GOOGLE_CLIENT_ID without its G, so Google sign-in said it was not set up; the first Lighthouse run failed (NO_FCP) because throttling was still Offline; an extra repo clone sat inside the repo and almost got committed.
- Written by the agent: Claude wrote the "how I checked" lines in docs/UI.md and drafted READINESS.md from the checks I had just run and from the code. I read them, ran node checks/ex4.mjs (34/34) and checked the one claim I had not seen yet (session cookie flags, 30 Nov).
- Changed by hand: I chose to keep the public demo password until after the defence and listed it as gap 1.

## 2026-11-30 · Exercise 5: review of my own project and five test-first fixes
- Goal: review ClubHub adversarially, then fix real findings test-first (test(Rn) red in CI, then fix(Rn)).
- No partner: nobody had been paired with me by the day before the defence, so I reviewed my own project and asked Antouan for a partner.
- Delegated: Claude did review pass 1 and wrote the five failing tests (test/mcp-server.test.js, test/limits.test.js, test/past-events.test.js). Gemini CLI (gemini-3.5-flash-lite) did pass 2 on six files. I typed every fix myself (server.js wiring and both try/catch blocks, the 413 branch, the starts_at check), ran the tests and made every commit.
- Checkpoints: after each test I ran it and saw it fail before committing; after each fix I ran the single test, the MCP self-check (12/12) and npm test before committing.
- Went wrong: Gemini's first review read about 20 files and hit the free tier's 250k tokens per minute; I cleared it and gave it six files with @. Its 8 findings were all false positives except one unsure, mostly because it did not see that the rules live in the service layer.
- Written by the agent: the four test files, the first draft of REVIEW.md and the READINESS gap update; I read them and checked each verdict (pass 3).
- Changed by hand: all five fixes (R1 to R5).
