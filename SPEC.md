# ClubHub

<!-- Exercise 2. Write the non-goals first. Every acceptance criterion must be checkable in under a minute.
     Keep these headings exactly as they are: the self-checks look for them by name.
     The full target is on the course site under Resources → The course project. -->

## Project option
Club events (ClubHub): events for university clubs.

## Goals
- Let students discover university club events and register or cancel attendance with seat limits.
- Let club organisers create and cancel events.
- Expose club and event operations through a shared service layer used by both the REST API and an MCP server.

## Non-goals
- No payments: all club events are free, so there is no checkout or billing.
- No chat or messaging between members: ClubHub lists events, it is not a social network.
- No native phone app: the website works on a phone browser instead.
- No email or SMS reminders: members see their registrations on the site.
- One university only: no multi-campus or multi-tenant setup.
- Slice 2: No un-cancelling. A cancelled event stays cancelled; the organiser creates a new event instead.
- Slice 2: No deleting. Cancelling only marks the event as cancelled, so the event and its registrations stay in the database.
- Slice 2: No admin override. Only the event's own organiser can cancel it.
- Slice 2: No emails or notifications. Registered members see the "Cancelled" badge in the event list.

## Constraints
- Runtime: Node 22 with Express.
- Database: Postgres. PGlite locally, Neon in production.
- Front end: plain HTML/CSS/JavaScript, no framework.
- Hosting: deployed on Render, auto-deploys main after CI passes.
- Secrets: never committed. Only .env.example is in the repo.
- Layering: the REST API and the MCP server call the same service functions.
- Access: must work on a phone screen and with keyboard only.

## The model feature
- Model: Google Gemini gemini-2.5-flash over its REST API, with the key in GEMINI_API_KEY
- Input: only the event title and description, no user data
- Output: 3 to 5 tags and a one-sentence summary (140 characters max), shown as an editable suggestion on Create event
- When it fails: after an 8s timeout, a 429, a missing key or a bad answer, it falls back to a keyword heuristic and shows a note. Saving still works.

## Auth
- Local: email and password (at least 8 characters). Only a hash of the password is stored. A wrong email and a wrong password get the same 401 message. A session is a random token in a cookie.
- Provider: Google, using the OAuth 2.0 authorization-code flow with PKCE and a state value. We check the id_token's iss, aud and exp.
- Linking: we look up the Google sub first. If it's new, Google must say email_verified, or we refuse with 403. If a local account has the same email, Google gets linked to that account, so it stays one account. If not, a new account with no password is created. 

## MCP tools
| Tool | What it does | Who may call it |
| --- | --- | --- |
| list_events | lists upcoming events with the club, start time, places left and whether you're registered | any signed-in user with a valid MCP_TOKEN, acting as that user |
| register_for_event | saves a place at one event by eventId, and is refused if the event is full or you already joined | any signed-in user with a valid MCP_TOKEN, acting as that user |
| my_registrations | lists the events the signed-in user has a place at, soonest first | any signed-in user with a valid MCP_TOKEN, acting as that user |

## UI
- Stack: plain HTML, CSS and JavaScript (ES modules) in public/, served by Express, with no framework
- Screens: Sign in / Create account (index.html), Upcoming events (events.html), Create an event with the Suggest button (new-event.html), and a 404 page

## Architecture
- Route: POST /api/events/:id/registrations in src/routes/events.js reads the request and returns 201
- Service: register() in src/services/events.js checks the rules (signed in, event full, already registered)
- Data: src/data/events.js and src/data/registrations.js write the SQL inside one transaction
- Database: Postgres (Neon on Render, PGlite locally)
- Same service from MCP: the register_for_event tool in mcp-server/tools.js calls that same register()
- Does not match: GET /health sits in src/app.js, not in src/routes/.

### Slice 2: cancelling an event
- View: public/events.html shows a "Cancel event" button only if the event's club is in my organised clubs (from GET /api/me/clubs). Clicking it asks confirm() first.
- REST call: api() from public/app.js sends POST /api/events/:id/cancel with a JSON body {} (without JSON the app answers 415).
- Route: src/routes/events.js calls services.events.cancelEvent(req.user, req.params.id) and answers 200 with the event.
- Service: cancelEvent() in src/services/events.js checks in this order: signed in (401), valid id (400), event exists (404), organiser of the club via data.clubs.roleOf (403), not already cancelled (409).
- Data: markCancelled() in src/data/events.js runs UPDATE events SET cancelled_at = now() WHERE id = $1 AND cancelled_at IS NULL; if no row changed, it was already cancelled, so two clicks at once cannot both win.
- Database: the column cancelled_at comes from migrations/002_cancel_event.sql.
- Back in the browser: a success message, then the list reloads; toEventDto gives cancelled: true and placesLeft: null, so the card shows the "Cancelled" badge and no buttons.
- Same service from MCP: register_for_event calls register(), which now refuses a cancelled event.
- Does not match: the UI hides the button from non-organisers, but that is only convenience; the real protection is the 403 in the service. Also, mcp-server/tools.js is tested but not yet wired into my server.js, so the MCP path is proven by tests, not by the running server.

## Acceptance criteria
### Slice 1: the first version (sign-in, events, registration, Suggest, MCP)
- [AC-1] New user signs up with email & password: password is stored only as a hash, session starts.
- [AC-2] Same email again → 409, no second user.
- [AC-3] Wrong password or unknown email → same 401 message, no session.
- [AC-4] A signed-out visitor asking for events gets 401.
- [AC-5] A signed-in member sees upcoming events, soonest first, with places left. Past events are hidden.
- [AC-6] Registering with a free place → saved, places left goes down.
- [AC-7] Full event → "This event is full", no new row.
- [AC-8] Registering twice → refused.
- [AC-9] Can't cancel someone else's registration (403). Your own registration, or the organiser cancelling one → allowed.
- [AC-10] Only a club organiser can create its events. A member gets 403.
- [AC-11] Suggest gives 3–5 tags + a one-line summary, with a fallback if the model fails.
- [AC-12] An unusable model answer is replaced by the fallback.
- [AC-13] A verified Google email matching a local account → same account, linked.
- [AC-14] An unverified Google email → refused.
- [AC-15] MCP tools follow the same rules. No valid token → refused.
- [AC-16] /health → 200 when the DB is up, 503 when it's down.

### Slice 2: an organiser cancels an event
- [AC-17] The organiser cancels their own event → 200, and the event is marked cancelled.
- [AC-18] A signed-in member who isn't the organiser tries to cancel → 403, nothing changes.
- [AC-19] A signed-out visitor tries to cancel → 401, nothing changes.
- [AC-20] Registering for a cancelled event → 409, no new row.
- [AC-21] A cancelled event stays in the upcoming list with a "Cancelled" badge and no Register button.
- [AC-22] The places-left count is not shown for a cancelled event.
- [AC-23] Cancelling an event that is already cancelled → 409.
- [AC-24] Cancelling an event that doesn't exist → 404.

## Traceability
| Criterion | Test |
| --- | --- |
| AC-1 | test/auth.test.js: "AC-1 a new user signs up, the password is stored only as a hash…", "AC-1 POST /api/auth/signup answers 201…" |
| AC-2 | test/auth.test.js: "AC-2 signing up again with the same email is refused…", "AC-2 a duplicate sign-up answers 409…" |
| AC-3 | test/auth.test.js: "AC-3 a wrong password or unknown email is refused…", "AC-3 a wrong password answers 401…" |
| AC-4 | test/events.test.js: "AC-4 every events function refuses a signed-out caller", "AC-4 GET /api/events without a session answers 401" |
| AC-5 | test/events.test.js: "AC-5 a signed-in member sees upcoming events…", "AC-5 GET /api/events with a session lists events…" |
| AC-6 | test/events.test.js: "AC-6 registering for an event with a free place…", "AC-6 AC-7 register answers 201, then 409…" |
| AC-7 | test/events.test.js: "AC-7 a full event refuses another registration…", "AC-7 two people asking for the last place…" |
| AC-8 | test/events.test.js: "AC-8 registering twice for the same event is refused" |
| AC-9 | test/events.test.js: "AC-9 a member cannot cancel someone else's registration…", "AC-9 DELETE someone else's registration answers 403…" |
| AC-10 | test/events.test.js: "AC-10 only an organiser of the club can create its events", "AC-10 POST /api/events: 201… 403… 400…" |
| AC-11 | test/suggestions.test.js: "AC-11 a good model answer becomes 3-5 tags…", "AC-11 a model that is too slow is cut off…" |
| AC-12 | test/suggestions.test.js: "AC-12 an unusable model answer is rejected and replaced by the fallback" |
| AC-13 | test/google.test.js: "AC-13 a verified Google email that matches a local account…" |
| AC-14 | test/google.test.js: "AC-14 an unverified Google email is refused…" |
| AC-15 | test/mcp-tools.test.js: "AC-15 register_for_event obeys the full-event rule…", "AC-15 without a valid MCP_TOKEN every tool refuses" |
| AC-16 | test/app.test.js: "AC-16 GET /health answers 200…", "AC-16 /health answers 503 when the database is gone" |
| AC-17 | test/events.test.js: "AC-17 the organiser cancels their own event", "AC-17 POST /api/events/:id/cancel by the organiser…" |
| AC-18 | test/events.test.js: "AC-18 a signed-in member who is not the organiser…", "AC-18 a member… and a non-member… get 403…", "order check: … gets 403, not 409" |
| AC-19 | test/events.test.js: "AC-19 a signed-out visitor tries to cancel an event", "AC-19 POST /api/events/:id/cancel with no cookie answers 401…" |
| AC-20 | test/events.test.js: "AC-20 registering for a cancelled event is refused with conflict" |
| AC-21 | test/events.test.js: "AC-21 after cancelling, GET /api/events still lists the event…" |
| AC-22 | test/events.test.js: "AC-22 the places-left count is not shown (null)…" |
| AC-23 | test/events.test.js: "AC-23 cancelling an event that is already cancelled…", "AC-23 cancelling it again answers 409" |
| AC-24 | test/events.test.js: "AC-24 cancelling an event that does not exist…", "AC-24 an event id that does not exist answers 404" |

## Spec vs result
- The agent built tools.js with the 3 project tools, but it is not wired into my hand-written server.js yet.
