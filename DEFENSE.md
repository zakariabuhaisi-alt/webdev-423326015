# Defence notes

ClubHub is a university club events platform built with Node 22, Express 4, and Postgres (PGlite locally and in tests, Neon in production), paired with a stdio MCP server and a Gemini helper for event tags and summaries. Its core engineering focus is enforcing domain and access rules once in the service layer so both the web app and AI agents follow the same constraints.

## What it does

ClubHub helps university clubs publish their activities: organisers create events (Gemini suggests tags and a one-line summary they can edit) and can cancel them, and members see the upcoming events and save or cancel their place. The rules live on the server, so a full, past or cancelled event is refused, whether the request comes from the website or from an AI agent through my MCP server.

## The three files I will open

1. `src/services/events.js`, because `register()` (lines 102 to 111) holds four rules of the project in one place: a cancelled event, an event that has already started, a user who is already registered, and a full event, each refused with a 409. They live in the service, so neither the browser nor the MCP server can skip them.
2. `mcp-server/tools.js`, because it shows the boundary between layers: `register_for_event` calls `svc.events.register(...)` (line 70), the same service the website's route calls (`src/routes/events.js` line 27), and never touches the database directly. One set of rules, two front doors; the only difference is who the user is: the cookie on the website, `MCP_TOKEN` for the tools (line 65).
3. `mcp-server/server.js`, because I typed this protocol loop by hand and can explain every line: it reads JSON-RPC messages from stdin (line 5), answers `initialize` (36), `tools/list` (49) and `tools/call` (80), and turns a bad line into -32700 or -32600 and an unknown method into -32601 instead of crashing. MCP is the connection between an AI agent and the outside world, and on 1 Dec Gemini CLI used this server to register me for a live event.

## Decisions I can defend

- **Stack:** I chose Node 22 with Express 4 because it is one language in the browser and on the server, and Express is small enough that I can explain every route. There are only three runtime dependencies (express, pg, pglite); tests, password hashing and HTTP calls come from Node itself. I used Postgres everywhere: PGlite inside Node on my laptop and in tests, Neon in production, so the tests run the same SQL as the live site. I rejected MongoDB because my data is relational (two many-to-many relations), and React because four pages do not need components and a build step. Many screens sharing changing state would make me reconsider React.

- **Where the rules live:** in `src/services`, never in routes or in the browser. Routes only read the request and call a service with `req.user`; the service decides 401, 403, 404 or 409. I rejected checking rules in the page, because anyone can send a request without the page. The proof is the MCP server: it calls the same services, so it obeys the same rules without one extra line. The database adds a second net: `PRIMARY KEY (user_id, event_id)` refuses a double registration even if two clicks arrive together, while capacity checks in `register()` enforce the seat limit in the service layer. Only a second kind of client with different rules, for example an admin tool, would make me add rules elsewhere, and even then in a service.

- **Authentication and authorization:** two ways to sign in: email and password (hashed with scrypt and a random salt, compared with `timingSafeEqual`) and Google (OAuth with `state` and PKCE, asking only for `openid email profile`). A sign-in creates a random session token; the browser keeps it in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie, and the database stores only its SHA-256 hash, so a stolen table gives no working sessions. Authorization is a separate question, "may this user do this?", and it is answered in the service: only an organiser of a club may create or cancel its events (403). I rejected JWTs in local storage because JavaScript on the page could read them and a session can't be revoked early. A real launch would make me add rate limiting on sign-in (R6, R12).

- **The model, and why that one:** Gemini 3.5 Flash-Lite (`MODEL_NAME` on Render), called from one file, `src/model/gemini.js`, so changing provider means changing one file. It is fast and cheap, and the job is small: 3 to 5 tags and a one-line summary from the title and description. Only the title and description are sent, never a name or email. Every call has an 8-second timeout, the output is validated before anyone sees it, and if anything fails there is a keyword fallback, so the Suggest button always answers and saving an event never depends on the model. I rejected a bigger model because the extra quality is not needed for tags and it is slower. If suggestions turned out poor in real use, I would try a bigger model behind the same interface.

- **What the MCP server exposes, and what it deliberately does not:** it exposes `list_events`, `register_for_event` and `my_registrations`, plus the two lecture tools from Exercise 1. It acts as the user whose `MCP_TOKEN` it holds (created on the events page, valid 30 days, stored only as a hash), with exactly that user's rights. It deliberately does not expose creating or cancelling events, other users' data, the model feature or any raw SQL: an agent should not be able to do something destructive or see more than the person can. It runs on the user's machine over stdio, not on Render. If organisers asked for it, I would add `create_event`, calling the same service with the same organiser check.

- **The database shape:** six core tables—users, sessions, clubs, memberships (user ↔ club, with the role), events, registrations (user ↔ event). MCP tokens are not a seventh table: they are rows in sessions too, marked kind 'mcp', and they last 30 days instead of 7. Two many-to-many relations, each through its own table with a composite primary key. Constraints do part of the work: `UNIQUE` emails and club names, `CHECK (capacity > 0)` on the capacity column (while current headcount vs. capacity is checked in the service), foreign keys, and `ON DELETE CASCADE`. Events are never deleted, only cancelled (`cancelled_at`), so history stays. The schema changes only through numbered migrations (`migrations/001_init.sql`, …) that run at start-up, so every database is built the same way. Data I added by hand in Neon (five clubs, 30 Nov) was rows only, never structure.

## How I know it works

- **87 automated tests** (`node --test`), named after the acceptance criteria in SPEC.md (AC-1 to AC-24). For example AC-7 proves a full event answers 409, and the R-tests each reproduce a bug before its fix (R1 to R5 and R21, each a `test(Rn)` commit before its `fix(Rn)` commit).
- **Coverage gates in CI:** 100 % of lines, functions and branches in `src/services`, and at least 80 % of lines in all of `src`. Coverage only says a line *ran* during a test, not that the test checked the right thing; that's why the tests are named after the criteria they prove.
- **CI on every push** runs test, coverage, the MCP self-check (12/12) and the spec check; all green on the latest commit.
- **By hand on the live site:** `/health` answers `{"status":"ok","db":"ok"}`; DevTools shows the session cookie HttpOnly, Secure, SameSite Lax; Lighthouse 99/100; the four states of the events screen (loading, empty, error, full) in `docs/UI.md`; and on 1 Dec Gemini CLI listed the live events and registered me through the MCP server.

## What is wrong with it

Ranked by risk, from READINESS.md:
1. The demo accounts share a public password (`password123`), so anyone can sign in as the organiser and cancel events. Fine for a demo, not for real users.
2. No rate limit on sign-in or on Suggest: a password can be guessed by many tries, and anyone can use up my Gemini quota (R6, R12).
3. The MCP server is not deployed; it runs only on a machine that has cloned the repository.
4. Free hosting: Render sleeps (about 50 s for the first page) and Neon's free plan has limits.
5. Google sign-in is in Testing mode, so only listed test users can use it.
6. Clubs can only be created in the database, not in the app.
7. Kept on purpose: `list_events` also shows cancelled events (marked, like the website), and the MCP server logs each line it receives.

Fixed on 1 Dec: list results Gemini CLI rejected (R21), the database connection now checks Neon's certificate, the events list loads once, and a new MCP token gets keyboard focus (R8). Google's "Dangerous site" warning was reviewed and removed on 1 Dec.

## The thing in this repository I did not write and cannot explain

`src/auth/google-oauth.js`: I can explain the steps of signing in with Google (send the user to Google with a random `state` and a PKCE code challenge, get a code back, swap it for tokens, read who the user is), and why `state` and PKCE stop forged or stolen requests. But I could not write the token exchange and the ID-token checks from memory, and I would need to read the OpenID Connect rules to explain every check in that file line by line.