# Usage

One row per agent session. In Gemini CLI, type `/stats` before you quit and copy the input and output tokens. Copilot shows credits instead of tokens: write those in the credits column. The free tier charges nothing, so record what the session **would cost at the provider's published list price**, and note once below the table which price list you used. Leave the cost empty for rows that only show credits.

| Date | Tool | Input tokens | Output tokens | Credits (if no tokens) | List-price cost |
|---|---|---|---|---|---|
| 2026-11-16 | Claude (claude.ai) | n/a | n/a | n/a | |
| 2026-11-28 | Gemini CLI (3.8-flash + 3.5-flash-lite), dayjs test | 127 243 | 382 | | $0.032 |
| 2026-11-28 | Gemini CLI (3.5-flash-lite), Slice 2 plan + review | 265 487 | 2 752 | | $0.071 |
| 2026-11-28 | Gemini CLI (3.5-flash-lite), Slice 2 build step 5.5; steps 5.1–5.4 not counted (/clear reset the stats) | 374 477 | 2 046 | | $0.097 |

Claude in claude.ai does not show token counts, so they are not recorded. Gemini costs use the list price of Gemini 3.1 Flash-Lite ($0.25 per 1M input, $1.50 per 1M output, ai.google.dev/gemini-api/docs/pricing, updated 2026-06-02), the nearest listed model; cached tokens are counted at full price, so these are upper estimates. The free tier charged nothing.