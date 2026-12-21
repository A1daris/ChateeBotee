import type { Message } from "@/lib/types";

interface MessageListProps {
  messages: Message[];
  isLoading?: boolean;
  error?: string | null;
}

export default function MessageList({
  messages,
  isLoading = false,
  error = null,
}: MessageListProps) {
  return (
    <div
      aria-live="polite"
      aria-label="Chat messages"
      className="flex-1 overflow-y-auto px-4 py-6 space-y-3"
    >
      {messages.length === 0 && !isLoading && (
        <p className="text-sm text-center text-zinc-400 mt-8">
          Ask me anything. I&apos;ll reply in plain text.
        </p>
      )}

      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
        >
          <div
            className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap break-words
              ${
                msg.role === "user"
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
              }`}
          >
            {msg.text}
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex justify-start">
          <div className="bg-zinc-100 dark:bg-zinc-800 rounded-2xl px-4 py-2 text-sm text-zinc-500">
            Thinking…
          </div>
        </div>
      )}
      {error && (
        <div className="flex justify-start">
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-2xl px-4 py-2 text-sm">
            {error}
          </div>
        </div>
      )}
    </div>
  );
}
