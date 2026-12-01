# Review

## Whose project this reviews, and why

I had no review partner by 30 November, the day before my defence, so I reviewed **my own project, ClubHub**, the same way the exercise asks for a partner's: two agent passes and one pass by hand, then a verdict on every finding. I asked Antoan for a partner; if I get one, their review of my project and mine of theirs will be added here.

- **Pass 1 · Claude** (30 Nov, commit 304119a): read `src/`, `public/` and `mcp-server/`, and ran code to test two of its claims.
- **Pass 2 · Gemini CLI** (`gemini-3.5-flash-lite`, 30 Nov): six files given with `@` (`src/services/events.js`, `src/services/suggestions.js`, `src/routes/auth.js`, `mcp-server/tools.js`, `mcp-server/server.js`, `public/events.html`). Prompt: review as an adversarial reviewer, at most 8 bugs, file and line, how to reproduce. Its first try read about 20 files and hit the free tier's 250k tokens per minute, so I narrowed it.
- **Pass 3 · by hand** (me): I checked every finding against the code and the tests and gave the verdict.

## Findings

Verdict is one of: confirmed, false positive, unsure. Evidence is a file and line, a request, or a failing test.

| Id | Pass | Area | Finding | Evidence | Verdict | What happened |
|---|---|---|---|---|---|---|
| R1 | Claude | MCP | My hand-written `mcp-server/server.js` never imported `tools.js`, so an MCP client saw only `find_lecture` and `search_lectures`, not the ClubHub tools | `test/mcp-server.test.js` failed with "Unknown tool: list_events"; CI red on acb195c | confirmed | fixed test-first: test(R1) acb195c, fix(R1) 72df0c0 |
| R2 | Claude | MCP | A line that is not JSON, or `null`, crashes the MCP server (`JSON.parse` without try/catch) | test(R2) fc20115: no answer, the process died | confirmed | fixed test-first: test(R2) fc20115, fix(R2) 8573d88 (now -32700 and -32600) |
| R3 | Claude | API | A request body over 20 kb gets 500 "Something went wrong on our side" instead of 413 | test(R3) 08f7eef: `500 !== 413` | confirmed | fixed test-first: test(R3) 08f7eef, fix(R3) 304119a |
| R4 | Claude | authorization / rules | `register()` accepts an event that has already started: the list hides it (AC-5), but the API and the MCP `register_for_event` tool still save a place | `src/services/events.js` 102-114 has no `starts_at` check; a script showed listed = false, registered = true | confirmed | fixed test-first: test(R4) b74cc05, fix(R4) f84658a |
| R5 | Claude | MCP | If the database cannot be reached, a ClubHub tool call crashes the whole MCP server instead of answering a tool error | ran `server.js` with a `DATABASE_URL` to a closed port: ECONNREFUSED stack trace, the process exits; `mcp-server/tools.js` 61 calls `getServices()` outside its try | confirmed | fixed test-first: test(R5) 5613efa, fix(R5) aa2b9d8 |
| R6 | Claude | model | Anyone can sign up and then call `POST /api/suggestions` as often as they like, so a stranger can use up my Gemini quota | `src/services/suggestions.js` 65-69 only needs a signed-in user; `src/routes/auth.js` 20 open sign-up; no rate limit | confirmed | not fixed (gap) |
| R7 | Claude | authorization | The demo organiser's password is printed on the live sign-in page, so anyone can cancel events | `public/index.html`; READINESS gap 1 | confirmed | kept on purpose until after the defence |
| R8 | Claude | UI / accessibility | The MCP token box appears without moving focus or being announced, so a screen-reader user may not notice the token | `public/events.html` 51-59: no `focus()`, the box is not a live region | confirmed | fixed 1 Dec: focus moves to the token and selects it (`public/events.html`) |
| R9 | Claude | UI / XSS | Event titles and descriptions could inject HTML into the page | `el()` in `public/app.js` 45 adds strings as text nodes; there is no `innerHTML` anywhere | false positive | none needed |
| R10 | Claude | model | A prompt injection could make the model return HTML or script that users see | `parseModelOutput` (`suggestions.js` 42-44) rejects `<...>` in the summary, `cleanTags` allows only `[a-z0-9 -]`, and the page shows it as text | false positive | none needed |
| R11 | Claude | MCP | `list_events` also lists cancelled events | `AGENT_LOG.md`, Slice 2 "what the agent did that I did not ask for" | confirmed | kept: the MCP tools see the same data as the website, which shows a Cancelled badge |
| R12 | Claude | auth | No rate limit on sign-in, so a password can be guessed by many tries | `src/routes/auth.js` 26 | confirmed | not fixed (READINESS gap 2) |
| R13 | Gemini | API | `cancel()` returns the wrong `registered` value because `findById(id)` is called without the user | `events.js` 124 uses that row only for `club_id`; the returned event comes from `findById(id, user.id)` on line 130 | false positive | none needed |
| R14 | Gemini | rules | Two registrations at the same moment can overbook the last place, because only the event row is locked | every `register()` takes the same `FOR UPDATE` lock on the event row first, so they run one after another; test "AC-7 two people asking for the last place at the same time: exactly one gets it" passes | false positive | none needed |
| R15 | Gemini | MCP | The MCP server reads one `MCP_TOKEN` per process, so it cannot serve several users or switch token without a restart | by design: a stdio MCP server runs on one person's machine as that person (SPEC, MCP section) | false positive | none needed |
| R16 | Gemini | authorization | `POST /api/me/mcp-token` has no explicit sign-in check in the route | the check is in the service: `createMcpToken` calls `requireUser` (`src/services/auth.js`); test "POST /api/me/mcp-token needs a session" expects 401 and passes | false positive | none needed |
| R17 | Gemini | UI / accessibility | The browser's `confirm()` before "Cancel event" is not accessible | the native dialog takes keyboard focus and is read by screen readers; it is plain, not inaccessible | false positive | none needed |
| R18 | Gemini | MCP | `server.js` logs every incoming line to stderr | `mcp-server/server.js` line 21 `console.error('got: ' + line)`; today no secret travels in a message (the token is in the environment), but tool arguments are logged | unsure | kept for now; would remove before real use |
| R19 | Gemini | UI / accessibility | The disabled "Full" button lacks `aria-disabled` | the native `disabled` attribute is already announced as unavailable | false positive | none needed |
| R20 | Gemini | model | Model output is not sanitised enough and could reach the DOM | same evidence as R10: validated, then shown as text | false positive | none needed |
| R21 | Gemini CLI (real use) | MCP | `list_events` and `my_registrations` return a JSON array as text; Gemini CLI turns it into `structuredContent`, which MCP requires to be an object, so it rejected the result | Gemini showed "Invalid input: expected record, received array" on 1 Dec; the R21 test failed | confirmed | fixed test-first: test(R21), fix(R21) |

## Precision per pass

- **Pass 1 · Claude:** 12 findings, 10 confirmed, 2 false positives. Precision **10/12 (83%)**. It also proved two claims by running code (R4, R5). Five of its findings became test-first fixes (R1 to R5).
- **Pass 2 · Gemini CLI:** 8 findings, 0 confirmed, 7 false positives, 1 unsure. Precision **0/8**. Most findings ignored where the rule really lives (the service layer, the row lock) or what the browser already does (`disabled`, `confirm()`, text nodes). It only saw six files, which is part of the reason.
- **Pass 3 · by hand:** every verdict above; two findings of my own below.

## What no agent found

- **The cancel race.** In Exercise 3 the agent's first `cancelEvent` read `cancelled_at` and then updated it, so two cancels at the same moment could both get 200. Neither agent flagged that pattern; I found it in review and replaced it with one statement that uses `markCancelled`'s answer.
- **The 415 on writes without a body.** The agent's first HTTP tests for cancelling sent no body and my API answered 415 (writes must be JSON, part of my CSRF defence). No agent explained why; I found it by reading `src/app.js`.
- Neither agent noticed that the public demo password (R7) is a real risk on the live site; I listed it myself in READINESS as gap 1 (Claude repeated it from there).

## Replies to the review of my project

There was no partner review of ClubHub, so these are my replies to the agent findings about it:

- **R1 to R5:** fixed with a failing test first (`test(Rn)`, CI red), then the fix (`fix(Rn)`), commits listed in the table. 86 tests pass and the MCP self-check is still 12/12.
- **R6, R12:** accepted and listed as gaps in READINESS.md. **R8** was fixed on 1 Dec.
- **R7:** accepted, kept on purpose for the demo.
- **R13 to R20:** disputed with evidence (the line or test named in the table), except R18, which I left as unsure.
