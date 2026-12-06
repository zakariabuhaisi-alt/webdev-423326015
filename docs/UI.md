# UI checklist

<!-- Exercise 4 hands this in. Tick an item only when you have checked it, and replace
     the "how I checked" line with what you actually did. An unticked box is not a
     failure: it is a gap you then write into READINESS.md. A ticked box you cannot
     demonstrate at the defence is worse than an unticked one. -->

"Modern" is not a style. It is a short list of things a user notices when they are
missing: the screen tells you what is happening, you can get through it with a keyboard,
the text is readable, and nothing jumps around while it loads.

## Layout and typography

- [x] **One spacing scale and one type scale.** Sizes come from a small set of design tokens, not from numbers typed where they were needed.
  - how I checked: read `public/styles.css`: the `:root` block defines `--space-1`…`--space-7`, `--text-sm`…`--text-xl`, two radii and `--tap`, and every padding, margin, gap and font size uses `var(--…)`. A search for `px` outside `:root` finds only 1px borders, the 3px focus outline, the 960px page width, the 260px minimum card width and two minimum heights (textarea, skeleton).
- [x] **Responsive at 380, 768 and 1280 pixels wide.** No horizontal scrollbar, no text running under another element.
  - how I checked: on the live site, Chrome DevTools device toolbar (Ctrl+Shift+M), width typed as 380, 768 and 1280. At 380 the two cards stack and the header buttons wrap; at 768 and 1280 they sit side by side. No sideways scrollbar at any width. Screenshots 10–12 below.
- [x] **Nothing jumps while the page loads.** Images and cards reserve their space before their content arrives.
  - how I checked: Lighthouse (mobile) on the live events page: Cumulative Layout Shift **0**. The list starts with three `.skeleton` placeholders (`min-height: 168px`), so the real cards take their place without pushing anything. Screenshot 09.

## The four states, on every screen

A screen that only handles "it worked" is a screen that lies to the user on the day it matters.

- [x] **Loading.** Something tells the user the app is working, within about 100 ms.
  - how I checked: DevTools → Network → 3G, reload the live events page: grey skeleton cards appear with the page itself (they are in the HTML, `public/events.html` lines 28-30), before any event data arrives. Screenshot 01.
- [x] **Empty.** The screen says what this list is for and what to do next, instead of showing nothing.
  - how I checked: signed in with a Google account that organises no club and opened New event: it says "Only club organisers can create events. Ask an organiser of your club to make you one." An empty events list shows "No upcoming events yet. When a club you follow plans one, it appears here." (`public/events.html`). Screenshot 02.
- [x] **Error.** A sentence a person can read. Never a raw JSON body, never a stack trace, never just "Error".
  - how I checked: on the live site before Google was configured, Sign in with Google showed "Sign in with Google is not set up on this server yet." Going offline before Suggest shows "Cannot reach the server. Check your connection and try again." All API errors go through `api()` in `public/app.js`, which turns them into a readable message. Screenshots 03 and 06.
- [x] **Success.** The user can see that what they did took effect, without reloading the page to find out.
  - how I checked: clicked Save my place on "Blitz tournament" on the live site: a green message "Your place at "Blitz tournament" is saved." appeared and the card changed to "You are going" / "Cancel my place", with no reload. Screenshot 04.

## Keyboard and accessibility

- [x] **The main flow works with the keyboard alone.** Sign in, do the core action, sign out, without touching the mouse.
  - how I checked: on the live site with only Tab and Enter: signed in as member@clubhub.test, saved a place, signed out. Everything was reachable in a sensible order.
- [x] **The focused element is visible.** A `:focus-visible` outline that is not switched off.
  - how I checked: during the keyboard test the blue outline was visible on every field and button. It comes from `:focus-visible { outline: 3px solid var(--focus) }` in `public/styles.css` line 31; no rule sets `outline: none`.
- [x] **Text contrast is at least 4.5:1.** Name the tool you measured with.
  - how I checked: Lighthouse (Chrome DevTools, mobile, dark theme) on the live events page: Accessibility 100, the colour-contrast audit passed. Screenshot 08.
- [x] **Every input has a label** a screen reader reads, not just placeholder text.
  - how I checked: every field in `public/index.html` and `public/new-event.html` has a `<label for=…>` that matches its `id`; Lighthouse's "form elements have labels" audit passed (Accessibility 100).
- [x] **The page has a correct `<title>` and `lang`.**
  - how I checked: all four pages start with `<html lang="en">` and have their own title ("Sign in · ClubHub", "Upcoming events · ClubHub", "New event · ClubHub", "Page not found · ClubHub"); Lighthouse's title and lang audits passed; `node checks/ex4.mjs` also reports "the page has a real title".
- [x] **Touch targets are at least 44 pixels.**
  - how I checked: buttons and inputs use `min-height: var(--tap)` and buttons also `min-width: var(--tap)`, with `--tap: 44px` in `public/styles.css`; Lighthouse's target-size audit passed on mobile.

## The model feature

- [x] **It shows that it is thinking.** A model call is slow and a free service may have been asleep; a frozen button is the worst possible answer.
  - how I checked: on the live site with 3G throttling, clicked Suggest tags and summary: the button turned into a disabled "Thinking…" until the answer came (`public/new-event.html` lines 58–59). Screenshot 05.
- [x] **It shows when it failed,** and the rest of the screen still works.
  - how I checked: loaded New event, then DevTools → Network → Offline, clicked Suggest: a red "Cannot reach the server. Check your connection and try again." appeared under the button, the button came back, and title, description and the other fields stayed usable. Without a Gemini key the server falls back to a keyword suggestion and labels it "(the AI was not used)". Screenshot 06.
- [x] **The user can tell the model's suggestion from a fact.** It is labelled as a suggestion, not presented as data the app knows.
  - how I checked: live suggestion for "Intro to 3D printing" showed a yellow box "Suggested by AI. Check it before saving." above the filled-in fields, which stay editable; the hint under the button says "You can edit everything it suggests, and you can save without it." Screenshot 07.

## Decisions

- [x] **Dark mode, or a written decision not to have one.**
  - what I decided and why: dark mode follows the system setting, with no toggle. `public/styles.css` declares `color-scheme: light dark` and swaps the colour tokens inside `@media (prefers-color-scheme: dark)`. A toggle would need a stored preference for little gain. All screenshots here are the dark theme; Lighthouse contrast passed in it.

## Evidence

<!-- Screenshots of at least the four states of one screen, and of the model feature
     thinking and failing. A link to them is enough; they do not have to be in the repo. -->

All taken on the live site https://clubhub-423326015.onrender.com on 29 Nov 2026.

| # | What it shows | Screenshot |
|---|---|---|
| 01 | Loading: skeleton cards (3G, 400 px wide) | ![Loading state](screenshots/01-loading.png) |
| 02 | Empty: no club to organise | ![Empty state](screenshots/02-empty.png) |
| 03 | Error: readable sentence | ![Error state](screenshots/03-error.png) |
| 04 | Success: place saved, no reload | ![Success state](screenshots/04-success.png) |
| 05 | Model thinking: disabled "Thinking…" | ![Model thinking](screenshots/05-ai-thinking.png) |
| 06 | Model failing: offline, form still usable | ![Model failing](screenshots/06-ai-failing.png) |
| 07 | Model output labelled as a suggestion | ![Labelled suggestion](screenshots/07-ai-suggestion-labelled.png) |
| 08 | Lighthouse: Performance 99, Accessibility 100 | ![Lighthouse scores](screenshots/08-lighthouse-99-100.png) |
| 09 | Lighthouse metrics: CLS 0 | ![Lighthouse metrics](screenshots/09-lighthouse-metrics-cls-0.png) |
| 10 | 380 px wide | ![380 px](screenshots/10-width-380.png) |
| 11 | 768 px wide | ![768 px](screenshots/11-width-768.png) |
| 12 | 1280 px wide | ![1280 px](screenshots/12-width-1280.png) |
