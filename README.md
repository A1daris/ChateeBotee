# ChateeBotee

A simple public web chat with an AI. Open the page, type a message, and get an answer from Claude. No sign-up, no database.

**Live demo:** [link](https://chateebotee.vercel.app)


## Features

- Responsive chat that works on phone and desktop
- Follow-up questions work: the last 10 messages are sent as context
- "Thinking…" state while the AI answers, and friendly error messages
- Replies come back in the language you wrote in
- The API key stays on the server

## Tech stack

| Layer     | Choice                                          |
| --------- | ----------------------------------------------- |
| Framework | Next.js 16 (App Router), React 19, TypeScript   |
| Styling   | Tailwind CSS 4                                  |
| AI        | Claude (`claude-opus-5-5`) via the Anthropic TypeScript SDK |
| Hosting   | Vercel Hobby                                    |

## Run it locally

You need Node.js 20 or newer and access to the Claude API. Sign in once with `ant auth login` (Anthropic CLI), or create an API key in the [Claude Console](https://platform.claude.com/settings/keys).

```bash
git clone https://github.com/A1daris/ChateeBotee.git
cd ChateeBotee
npm install
cp .env.example .env.local   # put your key in ANTHROPIC_API_KEY, or skip if you used `ant auth login`
npm run dev
```

Open http://localhost:3000.

| Script          | What it does                 |
| --------------- | ---------------------------- |
| `npm run dev`   | Start the dev server         |
| `npm run build` | Make a production build      |
| `npm start`     | Serve the production build   |
| `npm run lint`  | Run ESLint                   |

> Don't name the variable `NEXT_PUBLIC_ANTHROPIC_API_KEY`. Next.js puts variables with that prefix into the browser bundle, which would expose your key.

## Project structure

```
app/
  page.tsx             # chat screen
  api/chat/route.ts    # POST /api/chat: validation, error mapping, logging
components/            # ChatWindow, MessageList, MessageInput
lib/
  claude.ts            # Claude call, hidden instruction, timeout
  validate.ts          # request validation
  types.ts             # shared types
docs/
  spec.md              # MVP spec (single source of truth)
  tasks.md             # task breakdown
```

## API

`POST /api/chat`

```json
{ "messages": [{ "role": "user", "text": "Hello" }] }
```

The request must have 1–10 messages, the last one must be from `user`, and each `text` must be 1–2,000 characters after trimming.

| Status | Body                                            | When                         |
| ------ | ----------------------------------------------- | ---------------------------- |
| 200    | `{ "reply": string }`                           | Success                      |
| 400    | `{ "error": { "code": "INVALID_REQUEST", … } }` | Validation failed            |
| 502    | `{ "error": { "code": "AI_UNAVAILABLE", … } }`  | Provider error or rate limit |
| 502    | `{ "error": { "code": "AI_EMPTY", … } }`        | Empty or blocked answer      |
| 504    | `{ "error": { "code": "AI_TIMEOUT", … } }`      | No answer within 25 s        |
| 500    | `{ "error": { "code": "INTERNAL_ERROR", … } }`  | Anything else                |

Try it with curl while the dev server runs:

```bash
curl -s http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","text":"Hello"}]}'
```

## Key decisions

- **No database.** The browser keeps the chat in React state and sends the last 10 messages with each request. The Claude API is stateless, so this is enough for follow-up questions. Refreshing the page clears the chat.
- **One JSON reply, no streaming.** It's the simplest thing to build. Streaming is planned for later.
- **Plain-text answers.** A hidden server-side instruction asks for plain text, so the app doesn't need a markdown renderer yet.
- **Key only on the server.** Claude is called from a Next.js Route Handler, so the key never reaches the browser.
- **Privacy-safe logs.** Each request writes one JSON log line with its status, latency and message count, never the message text. Raw provider errors are logged on the server and never sent to the client.
- **Low effort, short answers.** Requests use `effort: "low"` and a 2,000-token output cap to keep replies fast and cheap. Set a monthly spend limit in the Claude Console.

## Privacy

Messages are sent to Anthropic's Claude API. Don't enter personal data.

## Roadmap

- **Phase 2:** streaming answers, markdown rendering, a "New chat" button
- **Phase 3:** rate limiting, automated tests, a custom domain
- **Later:** saved chats, login, model switcher, image upload, dark mode

See [docs/spec.md](docs/spec.md) for the full spec.

## Built with AI

<!-- TODO: 3–5 sentences in your own words: what you built and what you learned working with AI coding assistants (spec T9). -->
