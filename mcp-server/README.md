# Exercise 1 · MCP server

Your hand-written MCP server lives in this folder. Write it in any language you like. The full task is on the exercise page; this file is the short version plus your notes.

## What is already here

| File | What it is |
|---|---|
| `lectures.json` | The course lectures. Your first tool reads this file. |
| `messages.jsonl` | The messages a client sends, in order, with what your server must answer. |
| `check.mjs` | The self-check. It starts your server, sends those messages and tells you what is wrong. |

## The two tools

1. **`find_lecture`**: everyone writes this one. Input: `number` (1 to 10). It returns the title and topics of that lecture from `lectures.json`. A number outside the range is not a crash and not a protocol error: it is a result with `isError: true` and a readable message.
2. **One of your own**: anything useful that reads local data. Give it a description a model can choose by. Every tool needs one: the self-check applies the same rule to all of them, because a description is the only thing a model reads when it decides what to call.

## Where this goes next

Do not throw this folder away after Exercise 1. From Exercise 3 it becomes **your project's own MCP server**: the same protocol loop, with the tools rewired from `lectures.json` to your real data. Its tools call exactly the same service functions your HTTP routes call, so a tool obeys the same rules an API request does, and it carries a user (the `MCP_TOKEN` in `.env.example`) so it may do what that person may do and no more.

That is the whole design, and it is one sentence: **one set of rules, two front doors.** An MCP tool that writes its own database query is a second way into your data with none of your rules on it, and Exercise 5 is very good at finding those.

Add an `mcp` script to `package.json` (`"mcp": "node mcp-server/server.js"`) so your agent, CI and the lecturer can all start the server the same way.

## Run the self-check

```bash
node mcp-server/check.mjs -- <your start command>
# for example
node mcp-server/check.mjs -- node mcp-server/server.js
node mcp-server/check.mjs -- python3 mcp-server/server.py
# once you have added the mcp script
node mcp-server/check.mjs -- npm run --silent mcp
```

It prints one line per check. Fix the failures yourself: the agent may explain a message or review your handler, but it must not write the protocol code for you.

## How to start it
<!-- The exact command, so the lecturer can run your server too. -->
From the repository root: `npm run mcp` (the same as `node mcp-server/server.js`). It talks JSON-RPC over stdin and stdout, one message per line, and prints `got: …` for each line it receives on stderr.

The two lecture tools need nothing. The three ClubHub tools need two environment variables in the same window: `MCP_TOKEN` (live site → events page → **MCP token**, valid 30 days) and `DATABASE_URL` (Neon → Connect, with `sslmode=verify-full`). Without `DATABASE_URL` the server opens an empty in-memory database and those tools answer "MCP_TOKEN is missing or expired".

Gemini CLI and VS Code start the server themselves from `.gemini/settings.json` and `.vscode/mcp.json`. Both pass the two values on from the shell, so no secret is in the repository.

Self-check: `node mcp-server/check.mjs -- node mcp-server/server.js` (works on Windows too; on Linux `-- npm run --silent mcp` also works).

## Session transcript
<!-- Paste one full session: initialize, the reply, tools/list, one good tools/call, one that fails. -->
Sent (one line each), by hand from Git Bash on 1 Dec 2026:

```
initialize → notifications/initialized → tools/list → tools/call find_lecture {number: 3} → tools/call find_lecture {number: 42}
```

Received (stdout; the notification correctly gets no reply):

```
{"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2025-06-18","capabilities":{"tools":{}},"serverInfo":{"name":"zak-mcp","version":"1.0.0"}}}
{"jsonrpc":"2.0","id":2,"result":{"tools":[{"name":"find_lecture","description":"Find a course lecture by its number and return its title.","inputSchema":{"type":"object","properties":{"number":{"type":"number"}},"required":["number"]}},{"name":"search_lectures","description":"Search lecture titles for a keyword and list the matches.","inputSchema":{"type":"object","properties":{"keyword":{"type":"string"}},"required":["keyword"]}},{"name":"list_events","description":"List upcoming ClubHub events with club, start time, places left and whether the signed-in user is registered.","inputSchema":{"type":"object","properties":{}}},{"name":"register_for_event","description":"Save a place for the signed-in user at one ClubHub event, by event id. Refused when the event is full or already joined.","inputSchema":{"type":"object","properties":{"eventId":{"type":"number","description":"The id of the event, from list_events"}},"required":["eventId"]}},{"name":"my_registrations","description":"List the ClubHub events the signed-in user has a place at, soonest first.","inputSchema":{"type":"object","properties":{}}}]}}
{"jsonrpc":"2.0","id":3,"result":{"content":[{"type":"text","text":"Lecture 3: Context and specs. Topics: 4 context failure modes, using the spec to control the agent"}]}}
{"jsonrpc":"2.0","id":4,"result":{"content":[{"type":"text","text":"There is no lecture 42. Lectures are 1 to 10."}],"isError":true}}
```

Through Gemini CLI on live data the same day, `register_for_event` with `{"eventId": 1}` answered `Registered for "Arduino for beginners". Places left: 18.`

## The description experiment
<!-- Three sentences: what you changed in the description, whether the model chose the tool differently, and why you think so. -->
I changed the description of `search_lectures` from "Search lecture titles for a keyword and list the matches." to "Search lecture titles and topics for a keyword and list the matching lectures with their topics.", because the handler always searched topics too. Asked "Which lecture covers the agent loop?" (only "agent loop" is in lecture 1's topics, not in a title), Gemini 3.5 Flash-Lite searched "agent" both times, but with the old description it made a second call, `find_lecture(1)`, to confirm, and with the new one it answered from the first result in one call. I think the old description made the model doubt that topics were part of the result, so the honest description saved a call; this is one run each and models vary, so it is a hint, not proof.
