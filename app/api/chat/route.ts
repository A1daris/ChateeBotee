import { generateChatReply, type ChatInputMessage } from "@/lib/gemini";

function isChatInputMessage(value: unknown): value is ChatInputMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.text === "string"
  );
}

/**
 * Handles POST /api/chat by forwarding messages to Gemini and returning a plain-text reply.
 */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: { code: "INVALID_REQUEST", message: "Invalid JSON body." } },
      { status: 400 },
    );
  }

  const rawMessages =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>).messages
      : undefined;

  if (
    !Array.isArray(rawMessages) ||
    rawMessages.length === 0 ||
    !rawMessages.every(isChatInputMessage)
  ) {
    return Response.json(
      {
        error: {
          code: "INVALID_REQUEST",
          message: "messages must be a non-empty array of { role, text }.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const reply = await generateChatReply(rawMessages);
    return Response.json({ reply });
  } catch (error) {
    console.error("Chat generation failed:", error);
    return Response.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Something went wrong. Try again.",
        },
      },
      { status: 500 },
    );
  }
}
