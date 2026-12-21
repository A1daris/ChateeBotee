import {
  AiEmptyError,
  AiTimeoutError,
  AiUnavailableError,
  generateChatReply,
} from "@/lib/claude";
import { validateChatRequest } from "@/lib/validate";

type ErrorCode =
  | "INVALID_REQUEST"
  | "AI_UNAVAILABLE"
  | "AI_EMPTY"
  | "AI_TIMEOUT"
  | "INTERNAL_ERROR";

function logRequest(params: {
  status: number;
  code?: ErrorCode;
  startedAt: number;
  messageCount: number;
}) {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      status: params.status,
      ...(params.code ? { code: params.code } : {}),
      latencyMs: Date.now() - params.startedAt,
      messageCount: params.messageCount,
    }),
  );
}

function errorResponse(params: {
  status: number;
  code: ErrorCode;
  message: string;
  startedAt: number;
  messageCount: number;
}): Response {
  logRequest({
    status: params.status,
    code: params.code,
    startedAt: params.startedAt,
    messageCount: params.messageCount,
  });

  return Response.json(
    { error: { code: params.code, message: params.message } },
    { status: params.status },
  );
}

function getRawMessageCount(body: unknown): number {
  if (typeof body !== "object" || body === null) {
    return 0;
  }
  const messages = (body as Record<string, unknown>).messages;
  return Array.isArray(messages) ? messages.length : 0;
}

/**
 * Handles POST /api/chat per spec §5: validation, 25 s timeout, error mapping, and privacy-safe logging.
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse({
      status: 400,
      code: "INVALID_REQUEST",
      message: "Invalid JSON body.",
      startedAt,
      messageCount: 0,
    });
  }

  const rawCount = getRawMessageCount(body);
  const validation = validateChatRequest(body);
  if (!validation.ok) {
    return errorResponse({
      status: 400,
      code: "INVALID_REQUEST",
      message: validation.message,
      startedAt,
      messageCount: rawCount,
    });
  }

  const messageCount = validation.messages.length;

  try {
    const reply = await generateChatReply(validation.messages);
    logRequest({ status: 200, startedAt, messageCount });
    return Response.json({ reply });
  } catch (error) {
    if (error instanceof AiTimeoutError) {
      return errorResponse({
        status: 504,
        code: "AI_TIMEOUT",
        message: "This is taking too long. Try again.",
        startedAt,
        messageCount,
      });
    }

    if (error instanceof AiEmptyError) {
      return errorResponse({
        status: 502,
        code: "AI_EMPTY",
        message: "The AI couldn't answer this. Try rephrasing.",
        startedAt,
        messageCount,
      });
    }

    if (error instanceof AiUnavailableError) {
      console.error("AI provider error:", error.cause ?? error.message);
      return errorResponse({
        status: 502,
        code: "AI_UNAVAILABLE",
        message: "The AI is busy right now. Try again in a minute.",
        startedAt,
        messageCount,
      });
    }

    console.error("Unexpected chat error:", error);
    return errorResponse({
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Something went wrong. Try again.",
      startedAt,
      messageCount,
    });
  }
}
