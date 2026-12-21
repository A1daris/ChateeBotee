"use client";

import type { Message } from "@/lib/types";
import { MAX_MESSAGES } from "@/lib/validate";
import { useCallback, useState } from "react";
import MessageInput from "./MessageInput";
import MessageList from "./MessageList";

const CLIENT_TIMEOUT_MS = 30_000;

export default function ChatWindow() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = useCallback(
    async (text: string) => {
      // Append user message immediately
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        text,
      };
      setMessages((prev) => [...prev, userMsg]);
      setError(null);
      setIsLoading(true);

      // We capture after setState — use functional form via local variable
      // (setMessages is async so we work with the value we have)
      const history = [...messages, userMsg];
      const payload = history
        .slice(-MAX_MESSAGES)
        .map(({ role, text }) => ({ role, text }));

      // Client-side 30 s timeout
      const controller = new AbortController();
      const timerId = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: payload }),
          signal: controller.signal,
        });

        clearTimeout(timerId);

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          const code = body?.error?.code ?? "INTERNAL_ERROR";
          setError(errorMessageFor(code, res.status));
          return;
        }

        const data = await res.json();
        const assistantMsg: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply ?? "",
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        clearTimeout(timerId);
        if (err instanceof DOMException && err.name === "AbortError") {
          setError("This is taking too long. Try again.");
        } else {
          setError("No connection. Check your internet and send again.");
        }
      } finally {
        setIsLoading(false);
      }
    },
    [messages],
  );

  return (
    <div className="flex flex-col flex-1 w-full max-w-2xl mx-auto">
      <MessageList messages={messages} isLoading={isLoading} error={error} />
      <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-3 space-y-2">
        <MessageInput isLoading={isLoading} onSend={handleSend} />
        <p className="text-xs text-center text-zinc-400">
          Messages are sent to Anthropic&rsquo;s Claude API. Don&rsquo;t enter
          personal data.
        </p>
      </div>
    </div>
  );
}

function errorMessageFor(code: string, status: number): string {
  if (code === "AI_TIMEOUT" || status === 504)
    return "This is taking too long. Try again.";
  if (code === "AI_EMPTY")
    return "The AI couldn't answer this. Try rephrasing.";
  if (code === "AI_UNAVAILABLE" || status === 502)
    return "The AI is busy right now. Try again in a minute.";
  return "Something went wrong. Try again.";
}
