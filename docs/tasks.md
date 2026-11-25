# ChateeBotee — MVP Tasks

Derived from [docs/spec.md](docs/spec.md). 

**Workflow rules (from spec §9):**
- Each task is at most half a day and becomes one GitHub Issue, closed when its **Done when** manual check passes.
- **AI-first rule:** Use AI for planning, coding, debugging, and learning in every task. Read, run, and test AI-written code before keeping it. When closing a task, note what AI did and what you learned.

---

## - [ ] T1. Project setup and empty deploy (1.5 h)

**Why first:** Establishes the Next.js + TypeScript foundation, secret-hygiene defaults, and live Vercel deployment pipeline before any feature code is written.

**Scope:**
- Initialize Next.js (App Router) + TypeScript + Tailwind CSS (`create-next-app` default; confirm or adjust styling choice).
- Verify `.gitignore` excludes `.env.local` (and other local env files).
- Create `.env.example` containing `GEMINI_API_KEY=`.
- Push the repository to GitHub and connect it to Vercel Hobby (free tier).

**Done when:**
- [ ] An empty page opens on the live Vercel URL from a phone.
- [ ] The repository is on GitHub with `.env.example` and `.gitignore` committed.

---

## - [ ] T2. Gemini connection (1.5 h)

**Why second:** Validates the core LLM integration, free-tier model choice, and server-only secret handling early with zero UI dependencies.

**Scope:**
- Create a free-tier Google Gemini API key with **billing off** ($0 hard cap).
- Add `GEMINI_API_KEY` to `.env.local` (local) and Vercel environment variables (no `NEXT_PUBLIC_` prefix).
- Choose the small, fast, free-tier Gemini model and verify its free-tier limits.
- Implement `lib/gemini.ts` and a minimal `POST /api/chat` route handler (`app/api/chat/route.ts`) using the AI SDK.
- Configure the hidden server-side instruction (`"plain text, no markdown, be concise, answer in the user's language"`) and `maxOutputTokens` ≈ 800.

**Done when:**
- [ ] A `curl` request to `POST /api/chat` with one message returns a plain-text `{ "reply": "..." }`.
- [ ] `GEMINI_API_KEY` does not appear anywhere in the repo or client code.

---

## - [ ] T3. API contract and validation (2 h)

**Why third:** Hardens the backend contract, timeout bounds, error mapping, and privacy-safe logging before connecting the frontend.

**Scope:**
- Implement request validation in `lib/validate.ts` and enforce it in `app/api/chat/route.ts`:
  - `messages`: 1–10 items; last item has `role: "user"`; each `role` is `"user" | "assistant"`; each `text` is 1–2,000 characters after trimming.
- Implement status codes and error payload shape `{ "error": { "code": string, "message": string } }`:
  - `200` `{ "reply": string }` on success
  - `400` `INVALID_REQUEST` on validation failure
  - `502` `AI_UNAVAILABLE` on provider error or exhausted quota
  - `502` `AI_EMPTY` on empty or blocked answer
  - `504` `AI_TIMEOUT` when provider does not answer within 25 s
  - `500` `INTERNAL_ERROR` for anything else
- Keep real provider error details in server logs only—never return them to the browser.
- Emit one `console.log` JSON line per request with `timestamp`, `status` or error `code`, `latency` (ms), and `messageCount`—**never** log message text.

**Done when:**
- [ ] Invalid payloads (empty text, > 2,000 chars, > 10 messages, invalid role, last message not `user`) return `400` `INVALID_REQUEST`.
- [ ] Forced provider failure returns `502` `AI_UNAVAILABLE`.
- [ ] Slow call aborts and returns `504` `AI_TIMEOUT` after 25 s.
- [ ] Empty/blocked answer returns `502` `AI_EMPTY`.
- [ ] Every request outputs one JSON log line containing no message text.

---

## - [ ] T4. Chat UI skeleton (1.5 h)

**Why fourth:** Builds the responsive layout and all core components visually against hard-coded data so layout and mobile sizing are verified independently of API logic.

**Scope:**
- Create `app/page.tsx` (client component) and `components/`: `ChatWindow`, `MessageList`, and `MessageInput`.
- Build responsive layout usable at `360 px` mobile width and on desktop, with a scrollable message list and accessible English UI copy.
- Implement the Empty state (input + one hint line), Send button, and always-visible footer privacy notice:
  `"Messages are sent to Google's Gemini API. Don't enter personal data."`

**Done when:**
- [ ] Layout works cleanly at `360 px` width and on desktop.
- [ ] Empty state, input, Send button, and privacy footer are visible.
- [ ] Hard-coded user and assistant messages render properly in the scrollable list.

---

## - [ ] T5. Wire the UI to the API (2 h)

**Why fifth:** Completes the interactive end-to-end chat loop so real multi-turn conversations work in the browser.

**Scope:**
- Manage client page state (`messages: Message[]`, `isLoading: boolean`, `error: string | null`) with `Role = "user" | "assistant"` and `Message = { id: string; role: Role; text: string }`.
- Wire `POST /api/chat`:
  - `Enter` sends; `Shift+Enter` inserts a new line; blank text cannot be sent.
  - Append user message immediately; show `"Thinking…"` bubble; disable Send and ignore `Enter` while loading.
  - Append plain-text AI reply and return to idle state.
- Send only the last 10 messages in each request while displaying all messages in page state (chat clears on page refresh).

**Done when:**
- [ ] Send → user message appears immediately → `"Thinking…"` bubble → AI answer appears.
- [ ] Follow-up questions (e.g., `"make it shorter"`) use conversation context.
- [ ] Browser Network tab confirms at most 10 messages are sent per request.
- [ ] Blank input cannot be sent and double-send while loading is blocked.
