# CyberQuest AI tutor

CyberQuest AI uses Groq through Spring Boot. There is no simulated-response mode. A missing key returns `503 AI_NOT_CONFIGURED`; quizzes can still be graded without a Groq key.

## Configure and run

Use Java 21+ and the Node version supported by `frontend/package.json`. From `cyberquest/`, build the Java application with `./mvnw verify` (`.\mvnw.cmd verify` in PowerShell).

Set the key **in the terminal that starts the backend**. Do not put it in React, a `VITE_*` variable, a committed file, or a URL.

PowerShell:

```powershell
$env:GROQ_API_KEY = Read-Host 'Groq API key' -MaskInput
$env:GROQ_MODEL = 'openai/gpt-oss-120b'
java -jar app/target/cyberquest.jar "--cyberquest.security.extra-origins=http://localhost:5174,http://127.0.0.1:5174"
```

`-MaskInput` requires PowerShell 7+. On Windows PowerShell 5.1, use a masked secure prompt instead:

```powershell
$groqSecret = Read-Host 'Groq API key' -AsSecureString
$env:GROQ_API_KEY = [System.Net.NetworkCredential]::new('', $groqSecret).Password
java -jar app/target/cyberquest.jar "--cyberquest.security.extra-origins=http://localhost:5174,http://127.0.0.1:5174"
```

WSL/Linux (set the environment in WSL if Java runs there):

```bash
read -rsp 'Groq API key: ' GROQ_API_KEY; echo
export GROQ_API_KEY
export GROQ_MODEL=openai/gpt-oss-120b
java -jar app/target/cyberquest.jar '--cyberquest.security.extra-origins=http://localhost:5174,http://127.0.0.1:5174'
```

In a **second terminal**, from `cyberquest/frontend/`, run `npm ci` and `npm run dev`, then open the URL printed by Vite. Its configured port is 5174; match the allowed origins if you change it. Leave both terminals running. No local Nmap agent is needed for practice chats. Existing login behavior is unchanged.

For a **single packaged application on Windows**, set the same backend environment variables and run the existing `.\scripts\windows\run.cmd` from `cyberquest/`. It builds React, copies `frontend/dist` into Spring's generated static resources, packages Java and serves the app at `http://127.0.0.1:8080`. `-BuildOnly` prepares the artifacts without starting a server. A Maven build alone does not refresh bundled React assets. Restart an already-running backend to load the new JAR.

That existing Windows launcher requires **JDK 21 specifically**. Direct Maven builds can use a newer JDK while targeting Java 21; use the two-terminal workflow above if the launcher rejects your newer JDK.

Restart the backend after setting/changing the key. Optional setting: `--cyberquest.ai.timeout-seconds=25` (clamped to 1–60 seconds). `GROQ_MODEL` selects another model available to your Groq account without a code change.

The client uses the official [chat-completions API](https://console.groq.com/docs/api-reference#chat-create), fixed endpoint `https://api.groq.com/openai/v1/chat/completions`, temperature 0.35, and non-streamed responses. The default is `openai/gpt-oss-120b`: GPT-OSS 120B/20B requests use a 2,048-token completion budget (including reasoning), low reasoning effort and `include_reasoning: false`. Only the final content is displayed. Other configured models retain the 400-token budget without GPT-OSS-specific parameters. The API key is sent only in the provider Authorization header. Provider quotas are additional to local limits; see [Groq rate limits](https://console.groq.com/docs/rate-limits).

Groq [retired `llama-3.3-70b-versatile` for Free/Developer accounts on August 16, 2026](https://console.groq.com/docs/deprecations). An old `GROQ_MODEL` environment variable overrides the new default: remove it or set a current model, then restart the backend. Recognized unavailable/decommissioned model errors return `503 AI_MODEL_UNAVAILABLE` without exposing the provider's raw diagnostics.

## Modes and context

- Global button: available throughout the existing authenticated workspace, including Senior pages; starts a separate general chat with no assumed scan or challenge.
- Phishing Detective (`/academy/games/phishing-detective`): eight existing fictional messages.
- Password Hero (`/academy/games/password-hero`): seven existing public questions and options.
- Phishing Awareness (`/phishing-awareness`): four existing messages, questions and options.
- Learning missions (`/academy/mission`): all 15 official detection-code lessons. The backend retrieves the existing Family title and explanation for the code. It does **not** retrieve private scan/device evidence. The prompt explicitly says this is a lesson, not proof that a device has a particular service. A scan/mission scope keeps each displayed mission's conversation separate.

Clicking a challenge's hint button immediately sends a localized request for one small hint. The user can continue answering the challenge while the non-modal drawer is open, close it, reopen it, or clear only that conversation. Starter questions send real requests. Romanian/English interface text is provided; the prompt asks the model to follow the latest user message's language.

The request contains only `{message, language, challenge: {kind, id, scope?}}`. The backend validates the ID against its authoritative catalog and selects public fields; client-supplied solution/context overrides are not used. Context is placed in a labeled **user-role data message**, below the server-controlled system prompt. Browser-supplied history/system messages are not accepted as chat history. Only previously successful server exchanges are reused.

No difficulty is invented where the existing data has none. Free-text Senior checks and uploaded email analysis keep their existing local/privacy behavior; their contents are not automatically sent to Groq. Global tutoring is still available on these pages. `/api/ask`, scanning, detection rules, authentication, network scoring and XP calculation are unchanged. AI cannot execute actions, grade an answer, award XP or mark a mission complete.

## Answer-key migration

The existing three practice games bundled their correct answers and feedback in React data. To satisfy the requirement that hidden keys stay out of the browser bundle, those exact datasets now live in `app/src/main/resources/ai/challenges.json`. Existing messages, options, translations and grading content were preserved.

React's existing types import `frontend/src/data/publicChallenges.json`, an answer-free projection. The chat catalog whitelists public context fields and never sends answer keys, post-answer explanations or indicators to Groq. After the learner selects an option, a separate `POST /api/practice/{kind}/{id}/attempt` validates it and returns the usual feedback. These games now require the backend for grading; a failure offers retry without advancing or awarding points. This endpoint needs no Groq key. Post-attempt feedback is intentionally returned to the learner, not inserted into the AI conversation.

After editing the authoritative challenge data, run:

```bash
node scripts/sync-ai-challenges.mjs --write
node scripts/sync-ai-challenges.mjs
```

The check validates UTF-8 JSON, IDs, RO/EN text, answer membership and equality of the public projection. Never copy the full server catalog into frontend source/public assets. Source-control access naturally still exposes repository content; the separation protects the served browser bundle, not repository readers.

## HTTP contract and storage

All three POST routes reuse the existing localhost/origin guard and require `X-CyberQuest-Confirm: 1`; React's existing API service adds it. No additional login mechanism or database tables are introduced. Responses have `Cache-Control: no-store`.

| Endpoint | Body | Result |
| --- | --- | --- |
| `/api/ai/chat` | `{message,language,challenge?}` | `{reply,context_id,turn}` |
| `/api/ai/clear` | `{language,challenge?}` | 204; clears only the selected context |
| `/api/practice/{kind}/{id}/attempt` | `{option_id}` | `{correct,answer,explanation,...}` after a valid attempt |

`kind` is `phishing`, `password`, `awareness` or `mission` for supported UI integrations; omit `challenge` for global chat. `language` must be `ro` or `en`. The backend records whether a valid practice attempt was submitted; the model is not given the grading key. Hint progression is prompt guided, not a guarantee of model behavior: the model can infer an answer from a public question. Review real-provider educational quality before public rollout.

Messages are limited to 2,000 characters. Each HTTP session keeps at most eight conversations, each with the last six successful user/assistant exchanges. Idle conversations expire after 30 minutes when next accessed; server restart/session expiry loses model history. If a reply starts a new server conversation, the browser transcript starts fresh too. A provider failure does not add a fabricated response or failed turn to history.

The browser stores the last six exchanges per conversation in per-user `sessionStorage` for this tab, restores them across navigation/reload, and clears them on logout/workspace unmount. Closing the panel preserves the conversation. Backend history is HTTP-session memory only: no chat persistence in SQLite. Groq receives the prompt, selected public context and bounded recent messages; its own account/provider policies apply. Do not share secrets or personal information. Obvious API keys, private-key markers and direct password disclosures are rejected, but this is not comprehensive personal-data detection.

Local limits: 12 requests/minute per session, 60/minute per application instance and two simultaneous provider calls. These protect local resources; they are not a distributed public-internet abuse-control system. Repeated/rate-limited attempts return `429 AI_BUSY`; Groq quota errors return `429 AI_PROVIDER_RATE_LIMIT`. Key/permission failures return `503 AI_PROVIDER_AUTH`, timeouts `504 AI_TIMEOUT`, provider failures `502 AI_PROVIDER_ERROR/AI_UNAVAILABLE`. Upstream error bodies and credentials are not echoed. AI Markdown disables raw HTML, images and clickable links.

## Validation and manual checks

```bash
node scripts/sync-ai-challenges.mjs
./mvnw clean verify
cd frontend
npm run build
npm test
npx playwright test --config playwright.ai.config.ts
```

Backend tests use a loopback HTTP provider fixture (test-only responses), exercising actual request serialization and transport, provider errors/timeouts, validation, public-context filtering, all 19 graded exercises and 15 detection lessons, bounded history, context/session separation, clearing and the HTTP contracts. Frontend tests exercise automatic hints, starter buttons, global/challenge separation, loading/error behavior, Markdown safety, session restore and adapted awareness-game grading.

The separate Playwright configuration starts an isolated real backend with an empty Groq key and temporary test database, plus Vite on port 15174. It checks desktop/mobile drawers, honest configuration errors, automatically selected challenge context, and real practice grading without a key. It uses Edge on Windows or Chromium elsewhere (override with `CYBERQUEST_TEST_BROWSER`), and shuts down its own servers afterward. It does not call Groq or touch your normal application's database.

Manual checks after configuring a real key:

1. Open global chat, ask a general question, close/reopen and navigate; confirm history stays and no challenge is assumed.
2. Open each practice game, click **Ask AI for a Hint**, and check that the first reply discusses the visible exercise without giving a verdict/answer letter. Ask follow-up questions; submit an answer normally and check feedback, progression and existing score/XP behavior.
3. Switch challenges and reopen global chat; verify transcripts stay separate. Clear one and confirm the others remain. Change RO/EN and ask a follow-up in that language.
4. Open a detection mission; confirm guidance stays within the lesson and does not invent device/scan evidence. Check narrow/mobile and desktop layouts, closing and keyboard controls.
5. Remove the key and restart: chat must show a configuration error, while practice grading still works. Test an invalid key and verify a helpful error without key/provider diagnostics.

A live Groq request and response-quality review require your key. Automated transport/UI tests do not establish production model quality or resistance to every prompt-injection attempt.
