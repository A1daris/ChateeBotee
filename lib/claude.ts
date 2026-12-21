import Anthropic from "@anthropic-ai/sdk";

export const CLAUDE_MODEL = "claude-opus-5-5";
// Thinking is always on for this model and counts toward max_tokens,
// so leave room above the visible answer; "be concise" keeps replies short.
export const MAX_OUTPUT_TOKENS = 2000;
export const PROVIDER_TIMEOUT_MS = 25_000;

const SYSTEM_INSTRUCTION = [
  "You are ChateeBotee, a helpful assistant.",
  "Respond in plain text only. Do not use markdown formatting (no bold, italics, headings, bullet lists, numbered lists, or code fences).",
  "Be concise.",
  "Always reply in the same language as the user's latest message.",
].join(" ");

export interface ChatInputMessage {
  role: "user" | "assistant";
  text: string;
}

export class AiTimeoutError extends Error {
  constructor(message = "AI request timed out") {
    super(message);
    this.name = "AiTimeoutError";
  }
}

export class AiEmptyError extends Error {
  constructor(message = "AI returned an empty or blocked response") {
    super(message);
    this.name = "AiEmptyError";
  }
}

export class AiUnavailableError extends Error {
  constructor(message = "AI provider unavailable", options?: ErrorOptions) {
    super(message, options);
    this.name = "AiUnavailableError";
  }
}

let client: Anthropic | undefined;

// Created on first use so missing credentials surface as AI_UNAVAILABLE,
// not as a crash when the module loads.
function getClient(): Anthropic {
  client ??= new Anthropic(); // reads ANTHROPIC_API_KEY (or an `ant auth login` profile)
  return client;
}

/**
 * Generates a concise plain-text reply from Claude given validated conversation messages.
 */
export async function generateChatReply(
  messages: ChatInputMessage[],
  timeoutMs: number = PROVIDER_TIMEOUT_MS,
): Promise<string> {
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await getClient().beta.messages.create(
      {
        model: CLAUDE_MODEL,
        max_tokens: MAX_OUTPUT_TOKENS,
        system: SYSTEM_INSTRUCTION,
        output_config: { effort: "low" },
        // If Claude declines for safety reasons, the API retries on a fallback model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        messages: messages.map((message) => ({
          role: message.role,
          content: message.text,
        })),
      },
      // One deadline for the whole call, retries included.
      { signal: AbortSignal.timeout(timeoutMs) },
    );
  } catch (error) {
    if (
      error instanceof Anthropic.APIUserAbortError ||
      error instanceof Anthropic.APIConnectionTimeoutError
    ) {
      throw new AiTimeoutError();
    }
    throw new AiUnavailableError("Claude request failed", { cause: error });
  }

  if (response.stop_reason === "refusal") {
    throw new AiEmptyError();
  }

  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();

  if (!text) {
    throw new AiEmptyError();
  }

  return text;
}
