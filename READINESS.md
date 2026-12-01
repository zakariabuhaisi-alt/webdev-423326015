# Readiness

ClubHub on 30 November 2026, commit aa2b9d8 on `main` (updated after the Exercise 5 fixes R1 to R5).

## Live URL

The app is live at **https://clubhub-423326015.onrender.com**. It runs on Render (Free plan, built from the repository's `Dockerfile`), and the database is Neon Postgres. Both are in Frankfurt.

- **Verify it:** open `/health`. It answers `{"status":"ok","db":"ok"}`, or **503** `{"status":"degraded","db":"down"}` when the database cannot be reached (`src/app.js`, `src/services/index.js`).
- **Deploys:** Render rebuilds and redeploys by itself on every push to `main` (seen for ccc5220 and 78b6152). On start, `src/server.js` runs the migrations, so a fresh database gets its tables without a manual step.
- **Cold start:** the free plan sleeps after about 15 minutes without visits; the first request then takes about 50 seconds. I open the site a few minutes before a demo.
- **Demo data:** loaded once into Neon from my laptop with `npm run seed` (it adds nothing if users already exist).

How I checked: on 29 Nov I opened `/health` in the browser and got `{"status":"ok","db":"ok"}`; I signed in on the live site as `organiser@clubhub.test` and with my own Google account; `node checks/ex4.mjs` reported "GET …/health returns 200" and "the page has a real title".

## Environment variables

| Name | What it does | Secret | Set where |
|---|---|---|---|
| `NODE_ENV` | `production`: the app then requires the secrets below and sets `Secure` cookies | no | Render |
| `DATABASE_URL` | Neon connection string, includes the password; it ends in `sslmode=verify-full`, and `src/db.js` checks Neon's TLS certificate for any non-localhost URL | **yes** | Render |
| `SESSION_SECRET` | signs the short-lived Google sign-in cookie; at least 16 characters | **yes** | Render (Generate button) |
| `PUBLIC_BASE_URL` | `https://clubhub-423326015.onrender.com`; builds the Google redirect URI | no | Render |
| `GEMINI_API_KEY` | key `clubhub-render`, separate from my Gemini CLI key so it can be revoked alone | **yes** | Render |
| `MODEL_NAME` | `gemini-3.5-flash-lite` | no | Render |
| `GOOGLE_CLIENT_ID` | OAuth client "ClubHub web" in Google Cloud project `clubhub` | no | Render |
| `GOOGLE_CLIENT_SECRET` | that client's secret | **yes** | Render |
| `PORT` | set by Render; the app defaults to 3000 | no | Render |
| `MCP_TOKEN` | the MCP server's sign-in token; only on the machine that runs the MCP server | **yes** | local only |

Every name is listed in `.env.example` with a harmless placeholder, and no `.env` is committed. In production `src/config.js` refuses to start without `DATABASE_URL` and `SESSION_SECRET`, so a missing secret shows up at deploy time, not on the first request.

How I checked: I compared Render's Environment page with `.env.example`. A real mistake proved the failure mode: I typed the Google client id's key without its "G", and the live sign-in page said "Sign in with Google is not set up on this server yet." until I fixed the name.

## What happens when things fail

| What fails | What the user sees | Where |
|---|---|---|
| Neon unreachable | `/health` returns 503; the events page says "We could not load the events. …" with a Try again button | `src/app.js`, `public/events.html` |
| The browser cannot reach the server | "Cannot reach the server. Check your connection and try again." | `api()` in `public/app.js` |
| An unexpected server error | 500 "Something went wrong on our side. Please try again." No stack trace reaches the browser | `errorHandler` in `src/routes/http.js` |
| Gemini slow, down, rate-limited or nonsensical | a keyword suggestion, labelled "Simple keyword suggestion (the AI was not used)" with the reason | `src/services/suggestions.js` |
| Google sign-in not configured | a readable message on the sign-in page | `src/routes/auth.js` line 53 |
| A required secret missing at start | the app does not start; Render shows the error in the deploy log | `src/config.js` |
| Render asleep | the first request takes about 50 s | Render free plan |

How I checked: I went offline in DevTools after the New event page had loaded and clicked Suggest (screenshot `docs/screenshots/06-ai-failing.png`); I saw the Google message live (`03-error.png`); I read `errorHandler` and `config.js`.

## The four states of one screen

The events list and the New event screen, all on the live site on 29 Nov:

| State | What the user sees | Screenshot |
|---|---|---|
| Loading | three grey skeleton cards, already in the HTML, before any data arrives | ![Loading](docs/screenshots/01-loading.png) |
| Empty | "Only club organisers can create events. Ask an organiser of your club to make you one." | ![Empty](docs/screenshots/02-empty.png) |
| Error | a sentence, never raw JSON | ![Error](docs/screenshots/03-error.png) |
| Success | "Your place at "Blitz tournament" is saved." and the card changes, without a reload | ![Success](docs/screenshots/04-success.png) |

How I checked: I took each screenshot myself (loading with 3G throttling, empty with a Google account that organises no club); details per item are in `docs/UI.md`.

## The request waterfall

Opening the events page when signed in:

1. `GET /events.html`: the page, with the skeleton cards in it
2. `GET /styles.css` and `GET /app.js`, in parallel once the HTML has arrived
3. `GET /api/me`: who is signed in (a signed-out visitor is sent to the sign-in page)
4. `GET /api/me/clubs`: which clubs I organise (decides New event and Cancel event)
5. `GET /api/events`: the list itself

Steps 3 to 5 wait for each other because each needs the one before. There are no images, fonts or third-party scripts. Lighthouse (mobile) on the live page: First Contentful Paint 0.9 s, Largest Contentful Paint 1.0 s, Total Blocking Time 110 ms, Cumulative Layout Shift 0.

How I checked: the order is read from `public/events.html` and `public/app.js`; the timings are from Lighthouse (`docs/screenshots/08-lighthouse-99-100.png`, `09-lighthouse-metrics-cls-0.png`). Since 1 Dec the events and my clubs are asked for at the same time and the list is drawn once.

## Security

- **Secrets** live only in Render's Environment page. `.env.example` has placeholders; no `.env` is committed.
- **Passwords** are hashed with scrypt and a random salt and compared with `timingSafeEqual` (`src/services/passwords.js`).
- **Sessions:** the cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` in production (`src/routes/http.js`). The database stores only a SHA-256 hash of each session token (`src/services/auth.js`), so a leaked table does not give working sessions.
- **CSRF:** the SameSite cookie, plus every POST to `/api` must be JSON, otherwise 415 (`src/app.js`).
- **SQL:** every query uses parameters (`$1`), never strings glued together.
- **Google sign-in** uses `state` and PKCE and asks only for `openid email profile` (`src/auth/google-oauth.js`).
- **Authorisation** is checked in the service layer, not only hidden in the UI: only an organiser of the club may create or cancel its events (403).
- **Database connection:** TLS with Neon's certificate checked (`sslmode=verify-full` in `DATABASE_URL`, `rejectUnauthorized: true` in `src/db.js`), so nothing between Render and Neon can pretend to be the database. Before 1 Dec the code said `false`; `pg` lets the URL's `sslmode` win, so production was already checking, but the code now says what it does.
- The `x-powered-by` header is off, request bodies are limited to 20 kb, Render serves HTTPS, and the Gemini key travels in a header, not in a URL.

How I checked: I read the files named above; the tests for 401, 403, 409 and 415 pass in CI; on the live site (30 Nov), DevTools → Application → Cookies shows the session cookie as HttpOnly ✓, Secure ✓, SameSite Lax (`docs/screenshots/13-session-cookie-flags.png`, value column left out).

## Known gaps, ranked by risk

1. **The demo accounts have a public password** (`password123`, printed on the sign-in page). Anyone can sign in as the organiser on the live site and cancel events. Acceptable for a course demo, not for real users.
2. **No rate limit on sign-in or on Suggest.** A password could be guessed by trying many times, and anyone who signs up can call `POST /api/suggestions` again and again and use up my Gemini quota (REVIEW R6, R12).
3. **The MCP server is not deployed.** It runs on the user's own machine over stdio, so nobody can use the ClubHub tools without cloning the repository.
4. **Free hosting limits:** Render sleeps (about 50 s first load) and Neon's free plan has limited storage and compute.
5. **Google sign-in is in Testing mode**, so only accounts on the test-user list can use it.
6. Clubs can only be created in the database, not in the app.
7. Small, kept on purpose: the MCP `list_events` tool also lists cancelled events, marked as cancelled like the website's badge (REVIEW R11); `mcp-server/server.js` logs every incoming line to stderr, which I use to see what a client sends (REVIEW R18). the MCP `list_events` tool also lists cancelled events; `mcp-server/server.js` logs every incoming line to stderr; the MCP token box is not announced to screen readers (REVIEW R8, R11, R18).

Fixed on 30 Nov, each with a failing test first (see `REVIEW.md`): the ClubHub MCP tools were not wired into `server.js` (R1), a line that is not JSON crashed the MCP server (R2), a body over 20 kb got 500 instead of 413 (R3), an event that had already started could still be booked (R4), and a database failure inside a tool crashed the MCP server (R5). On 1 Dec: Gemini CLI rejected list results from the MCP tools (R21), and the database connection now checks Neon's certificate.

How I checked: gaps 1, 4, 5 and 6 I met while deploying and testing on 29 Nov; 2 and 7 come from my review in `REVIEW.md`; 3 is how the MCP server is meant to run; the fixes are the `test(Rn)` and `fix(Rn)` commits, and 87 tests pass.

## Model feature in production

- **What it does:** on New event, "Suggest tags and summary" asks Gemini (`gemini-3.5-flash-lite`) for 3 to 5 tags and a one-line summary. The organiser can edit everything, and the event saves without it.
- **What data leaves the app:** only the event's title (up to 120 characters) and description (up to 2000) are sent to Google's Gemini API. No user name, email or id is sent (`buildPrompt` in `src/services/suggestions.js`). When a call fails, the log records only the kind of failure, never the prompt.
- **Price of one call:** a normal event's prompt is about 100 to 150 input tokens, and the answer is capped at 300 output tokens (usually about 60). At the list price I use in `USAGE.md` (Gemini 3.1 Flash-Lite, $0.25 per 1M input tokens and $1.50 per 1M output tokens, ai.google.dev/gemini-api/docs/pricing, page updated 2026-06-02), that is about **$0.0002 per call**, and about $0.0006 in the worst case. The free tier charged nothing.
- **When the provider is down:** every call has an 8-second timeout. On a timeout, a 429 rate limit, any other error, or an answer that fails validation, the app falls back to a keyword suggestion and says so ("the AI was not used" plus the reason). The model's output is checked before anyone sees it and is shown as a suggestion, never stored as fact.

How I checked: on 29 Nov the live site answered "Suggested by AI. Check it before saving." for "Intro to 3D printing" (`07-ai-suggestion-labelled.png`); the offline test showed the failure path (`06-ai-failing.png`); the tests use a fake model, so no test ever calls Gemini.

## MCP server in production

- **Who may call the tools:** only someone holding an `MCP_TOKEN`. A signed-in user creates one with the **MCP token** button on the events page (`POST /api/me/mcp-token`). It is shown once, lasts 30 days, and only its hash is stored. The MCP server acts as **that user, with exactly that user's rights**: the tools call the same service functions as the website (`mcp-server/tools.js`), so a member cannot cancel an event through MCP either.
- **Where it runs:** on the user's own machine over stdio (`npm run mcp`), not on Render.
- **State:** since fix(R1) (72df0c0) my `server.js` offers `find_lecture`, `search_lectures` and the three ClubHub tools; a bad line gets -32700 or -32600 instead of a crash (R2). Since fix(R5) a database failure inside a tool is answered as a tool error, and the server keeps running. Since fix(R21) (b4faf83) list results also carry an object `structuredContent`, which Gemini CLI requires. `.gemini/settings.json` and `.vscode/mcp.json` pass `MCP_TOKEN` and `DATABASE_URL` from the shell by name, because Gemini CLI hides both from MCP servers unless they are named. On 1 Dec, Gemini CLI listed the live events and registered me for one through these tools.

How I checked: I read `mcp-server/tools.js`, `mcp-server/server.js` and `src/routes/auth.js`; `node mcp-server/check.mjs` passes 12/12; `test/mcp-server.test.js` starts the real server and checks `tools/list`, a ClubHub tool call without a token, and bad lines.
