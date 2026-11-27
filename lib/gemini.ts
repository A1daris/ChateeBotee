import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";

export const gemini = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const GEMINI_MODEL = "gemini-3.5-flash-lite";


export interface ChatInputMessage {
  role: "user" | "assistant";
  text: string;
}

export const MAX_OUTPUT_TOKENS = 800;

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

/**
 * Generates a concise plain-text reply from Gemini given the conversation messages.
 */
export async function generateChatReply(
  messages: ChatInputMessage[],
): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const { text } = await generateText({
    model: gemini(GEMINI_MODEL),
    instructions: SYSTEM_INSTRUCTION,
    messages: messages.map((message) => ({
      role: message.role,
      content: message.text,
    })),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
  });

  return text.trim();
}