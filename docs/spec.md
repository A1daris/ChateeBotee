# ChateeBotee: MVP Spec (Single Source of Truth)

Owner: Boris · Version: 1.0 · Date: 2026-11-24 · Scope: MVP only

## 1. Overview & Goals

ChateeBotee is a public web chat. A user opens the site, writes a message, and gets an AI answer from Gemini. There are no accounts and no database.

**Project goals**
1. Learn: full-stack work in a React framework, LLM integration patterns, working with AI coding assistants.
2. Demo for recruiters: a live link and a clean public repo.

**MVP success criteria**
- Live at a public URL. Works on phone and desktop without login.
- Real Gemini answers. Follow-up questions work (the last 10 messages are sent as context).
- Clear loading state and friendly error messages.
- The API key exists only on the server. Total cost is $0 (free-tier key, billing off).
- Public GitHub repo with a README. A recruiter can try the app in 2 minutes.

## 2. Out of Scope (MVP)

Login and accounts · chat saved after refresh · chat list · "New chat" button (refresh the page instead) · streaming (word-by-word) answers · markdown rendering · image or file upload · voice · model switcher · user-editable system prompt · custom domain · VPS · automated tests · dark mode · own rate limiting · Retry button · example prompts.

## 3. Tech Stack & Architecture

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | UI and server in one repo; fits the learning goal; React skills transfer |
| Server | Route Handler `app/api/chat/route.ts` | Keeps the key off the browser; no separate server to run |
| LLM | Gemini via the AI SDK (small, fast, free-tier model; exact model chosen in T2) | One interface for providers; easy streaming later |
| Hosting | Vercel Hobby (free, personal non-commercial use) | Zero-ops deploy |
| State | React state in the page | No database needed |
| Styling | Tailwind CSS (create-next-app default) | No extra setup; change in T1 if preferred |

```
app/
  page.tsx               # chat screen (client component)
  api/chat/route.ts      # POST /api/chat
components/              # ChatWindow, MessageList, MessageInput
lib/                     # gemini.ts (provider call + hidden instruction), validate.ts
.env.example             # GEMINI_API_KEY=
```

**Key decisions**
- One JSON reply, no streaming: simplest to build; streaming comes in Phase 2.
- The client sends the last 10 messages with each request: the Gemini API is stateless, so "memory" needs no database.
- Hidden server-side instruction ("plain text, no markdown, be concise, answer in the user's language"): no markdown renderer in the MVP.
- Free-tier key with billing off: a hard $0 cost cap.
- The key lives in a server-only env variable without the `NEXT_PUBLIC_` prefix: Next.js puts prefixed variables into the browser bundle.

## 4. User Flows & Functional Requirements

**Main flow:** open the page → empty state → type a message → Enter or Send → the message appears at once → "Thinking…" bubble → the answer appears → input is ready again.

| # | Feature | Done when… |
|---|---|---|
| F1 | Responsive chat screen | It is usable at 360 px width and on desktop; the message list scrolls; the input stays usable with the mobile keyboard open (checked on a real phone) |
| F2 | Send a message | Enter sends and Shift+Enter adds a new line; blank text cannot be sent; Send is disabled while loading; the user message appears instantly |
| F3 | AI answer | The answer shows as plain text after "Thinking…", in the language the user wrote in |
| F4 | Context | A follow-up like "make it shorter" refers to the previous answer; only the last 10 messages are sent; a refresh clears the chat |
| F5 | Input limit | Text over 2,000 characters is blocked in the UI with a hint, and rejected by the server with 400 |
| F6 | Friendly errors | Every case in section 6 shows its message and returns the failed text to the input |
| F7 | Privacy notice | A footer line is always visible: "Messages are sent to Google's Gemini API. Don't enter personal data." |

UI text is in English.

## 5. Data Model & API Contracts

**Client types** (no persistence)
```ts
type Role = "user" | "assistant";
interface Message { id: string; role: Role; text: string }
// Page state: messages: Message[]; isLoading: boolean; error: string | null
```

**`POST /api/chat`**

Request:
```json
{ "messages": [ { "role": "user", "text": "Hello" } ] }
```
Rules: 1–10 items; the last item has role `user`; each `text` is 1–2,000 characters after trimming.

| Status | Body | When |
|---|---|---|
| 200 | `{ "reply": string }` | Success |
| 400 | `{ "error": { "code": "INVALID_REQUEST", "message": string } }` | Validation failed |
| 502 | `{ "error": { "code": "AI_UNAVAILABLE", ... } }` | Provider error or quota used up |
| 502 | `{ "error": { "code": "AI_EMPTY", ... } }` | Empty or blocked answer |
| 504 | `{ "error": { "code": "AI_TIMEOUT", ... } }` | No answer within 25 s |
| 500 | `{ "error": { "code": "INTERNAL_ERROR", ... } }` | Anything else |

Server config: hidden instruction as above; `maxOutputTokens` ≈ 800; provider timeout 25 s. Real provider errors are only logged on the server and never sent to the browser.

## 6. UI States & Edge Cases

**States:** *Empty*: input plus one hint line. *Loading*: "Thinking…" bubble, Send disabled. *Error*: friendly bubble, failed text back in the input. *Idle*: ready for the next message.

| Case | Behavior |
|---|---|
| No network | "No connection. Check your internet and send again." |
| Provider error or quota used up | 502 `AI_UNAVAILABLE` → "The AI is busy right now. Try again in a minute." |
| Timeout | Server aborts at 25 s (504); the client gives up at 30 s → "This is taking too long. Try again." |
| Empty or blocked answer | 502 `AI_EMPTY` → "The AI couldn't answer this. Try rephrasing." |
| Invalid request | 400; the server validates everything and never trusts the client; the client shows "Something went wrong. Try again." |
| Message over 2,000 characters | Send disabled with a hint; the server rejects it too |
| Long answer | Output cap plus "be concise"; a cut-off answer is accepted |
| Markdown symbols appear | Accepted until markdown rendering is added (Phase 2) |
| Double send | Send disabled; Enter ignored while loading |
| More than 10 messages | The UI shows all of them; only the last 10 are sent |
| Page refresh | The chat is lost (by design) |
| Anything else | 500 `INTERNAL_ERROR` → "Something went wrong. Try again." |

## 7. Non-Functional Requirements

- **Security:** the key only in a server env variable (never in the repo or the client bundle; `.env.local` is gitignored); server-side validation; no CORS needed (same origin).
- **Privacy:** message text is never logged. The free tier shares prompts with Google, so the footer notice (F7) is required.
- **Performance:** Lighthouse mobile performance ≥ 90. Replies usually take a few seconds; the loading state can last up to 30 s.
- **Accessibility:** labeled input, send by keyboard only, readable contrast, new messages announced to screen readers (`aria-live`).
- **Logging:** one `console.log` JSON line per request with timestamp, status or error code, latency (ms), and message count. No log tool in the MVP; Vercel Hobby keeps runtime logs only for a short time.
- **Cost:** $0. Billing is off for the Google project behind the key.
- **Reliability:** if the free quota runs out, users see the friendly error. This is accepted for a demo.

## 8. Open Questions / Future Iterations

**Open (verify during the build)**
- The exact Gemini model and its free-tier limits (T2).
- The Vercel Hobby function time limit compared with our 25 s timeout (the docs pages disagree) (T8).
- Styling choice (default: Tailwind) (T1).
- Whether the hidden instruction reliably prevents markdown symbols.

**Future iterations**
- **Phase 2:** streaming answers, markdown rendering, "New chat" button.
- **Phase 3:** own rate limit (needs a small key-value store), automated tests, custom domain.
- **Phase 4 and later:** database persistence, login, chat list, model switcher, image upload, dark mode, voice, user-editable system prompt, Retry button, example prompts, VPS (rent one and move the app there).

## 9. MVP Task Breakdown

Each task is at most half a day and becomes one GitHub Issue, closed when its "Done when" check passes. There are no automated tests, so every "Done when" is a manual check.

**AI-first rule:** use AI for planning, coding, debugging, and learning in every task. Before you use AI-written code, read it, run it, and test it. When a task is done, write one line in its Issue: what AI did and what you learned.

**T1. Project setup and empty deploy (1.5 h)**
Create the Next.js (App Router) + TypeScript app, `.gitignore`, `.env.example`; push to GitHub; connect Vercel.
*Done when:* an empty page opens on the Vercel URL from a phone, and the repo is on GitHub.

**T2. Gemini connection (1.5 h)**
Add the `GEMINI_API_KEY` env variable (local and Vercel); write a minimal `POST /api/chat` that calls Gemini through the AI SDK; add the hidden instruction and the output cap; choose the model.
*Done when:* a curl request with one message returns a plain-text `reply`, and the key is not in the repo or client code.

**T3. API contract and validation (2 h)**
Implement the rules and error codes from section 5, the 25 s timeout, empty and blocked answer handling, and JSON logging without message text.
*Done when:* invalid payloads (empty text, over 2,000 characters, over 10 messages, bad role, last message not `user`) return 400; a forced provider failure returns 502 `AI_UNAVAILABLE`; a slow call returns 504 after 25 s; an empty answer returns 502 `AI_EMPTY`; each request writes one log line with no message text.

**T4. Chat UI skeleton (1.5 h)**
Responsive layout, message list, input and Send button, empty state, privacy footer.
*Done when:* the layout works at 360 px and on desktop; the empty state, input, Send, and footer are visible; hard-coded messages render correctly.

**T5. Wire the UI to the API (2 h)**
Send flow, instant user message, "Thinking…" bubble, history in page state, last 10 messages sent, Send disabled while loading, Enter and Shift+Enter.
*Done when:* send → message appears → "Thinking…" → answer appears; a follow-up uses the context; the network tab shows at most 10 messages sent; blank text is blocked.

**T6. Client error states (1.5 h)**
Handle no network, the 30 s client timeout, all server error codes, the 2,000-character limit, and restore the failed text to the input.
*Done when:* each case in section 6 is checked by hand (offline mode in devtools, a temporarily wrong key, a very long text) and shows the right message.

**T7. Accessibility and mobile polish (1.5 h)**
Labeled input, keyboard-only sending, `aria-live` for new messages, contrast check, mobile keyboard behavior.
*Done when:* Lighthouse mobile performance is ≥ 90 with no major accessibility issues, and the chat is comfortable on a real phone.

**T8. Production check (1 h)**
Set the env variable in Vercel, confirm the key is not in the browser bundle or responses, confirm billing is off, check the function time limit.
*Done when:* the full flow works on the production URL on a real phone and on desktop, and the checks above pass.

**T9. README and public repo (1 h)**
README with what it is, stack, live link, how to run, screenshot, key decisions, and 3-5 sentences about what you built and what you learned with AI.
*Done when:* the repo is public, `.env.example` exists, the README has the AI learning summary, and a fresh clone runs with your own key.
