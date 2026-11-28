import type { ChatInputMessage } from "@/lib/gemini";

export const MAX_MESSAGES = 10;
export const MAX_TEXT_LENGTH = 2000;

export type ValidationResult =
  | { ok: true; messages: ChatInputMessage[] }
  | { ok: false; message: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validates and normalizes the POST /api/chat request body against spec §5 rules.
 */
export function validateChatRequest(body: unknown): ValidationResult {
  if (!isPlainObject(body)) {
    return { ok: false, message: "Request body must be a JSON object." };
  }

  const { messages } = body;
  if (!Array.isArray(messages)) {
    return { ok: false, message: "messages must be an array." };
  }

  if (messages.length < 1 || messages.length > MAX_MESSAGES) {
    return {
      ok: false,
      message: `messages must contain between 1 and ${MAX_MESSAGES} items.`,
    };
  }

  const normalized: ChatInputMessage[] = [];

  for (const item of messages) {
    if (!isPlainObject(item)) {
      return { ok: false, message: "Each message must be an object." };
    }

    const { role, text } = item;
    if (role !== "user" && role !== "assistant") {
      return {
        ok: false,
        message: 'Each message role must be "user" or "assistant".',
      };
    }

    if (typeof text !== "string") {
      return { ok: false, message: "Each message text must be a string." };
    }

    const trimmed = text.trim();
    if (trimmed.length < 1 || trimmed.length > MAX_TEXT_LENGTH) {
      return {
        ok: false,
        message: `Each message text must be between 1 and ${MAX_TEXT_LENGTH} characters.`,
      };
    }

    normalized.push({ role, text: trimmed });
  }

  if (normalized[normalized.length - 1].role !== "user") {
    return {
      ok: false,
      message: 'The last message must have role "user".',
    };
  }

  return { ok: true, messages: normalized };
}
