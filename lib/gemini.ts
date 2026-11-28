import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";

export const gemini = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const GEMINI_MODEL = "gemini-3.5-flash-lite";
export const MAX_OUTPUT_TOKENS = 800;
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

function isAbortOrTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  if (error.name === "TimeoutError" || error.name === "AbortError") {
    return true;
  }
  return error.cause !== undefined && isAbortOrTimeoutError(error.cause);
}

/**
 * Generates a concise plain-text reply from Gemini given validated conversation messages.
 */
export async function generateChatReply(
  messages: ChatInputMessage[],
  timeoutMs: number = PROVIDER_TIMEOUT_MS,
): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new AiUnavailableError("GEMINI_API_KEY is not configured");
  }

  try {
    const { text, finishReason } = await generateText({
      model: gemini(GEMINI_MODEL),
      instructions: SYSTEM_INSTRUCTION,
      messages: messages.map((message) => ({
        role: message.role,
        content: message.text,
      })),
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      abortSignal: AbortSignal.timeout(timeoutMs),
    });

    const trimmed = text.trim();
    if (!trimmed || finishReason === "content-filter") {
      throw new AiEmptyError();
    }

    return trimmed;
  } catch (error) {
    if (error instanceof AiEmptyError) {
      throw error;
    }
    if (isAbortOrTimeoutError(error)) {
      throw new AiTimeoutError();
    }
    throw new AiUnavailableError("Gemini request failed", { cause: error });
  }
}
