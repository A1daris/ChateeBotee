"use client";

import { MAX_TEXT_LENGTH } from "@/lib/validate";
import { useRef, useState } from "react";

interface MessageInputProps {
  isLoading: boolean;
  onSend: (text: string) => void;
}

export default function MessageInput({ isLoading, onSend }: MessageInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const trimmed = value.trim();
  const tooLong = trimmed.length > MAX_TEXT_LENGTH;
  const canSend = !isLoading && trimmed.length > 0 && !tooLong;

  function submit() {
    if (!canSend) return;
    onSend(trimmed);
    setValue("");
    textareaRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex gap-2 items-end"
    >
      <label htmlFor="chat-input" className="sr-only">
        Message
      </label>
      <div className="flex-1 flex flex-col gap-1">
        <textarea
          ref={textareaRef}
          id="chat-input"
          rows={1}
          placeholder="Type a message…"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          className="resize-none rounded-xl border border-zinc-300 dark:border-zinc-700
            bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100
            placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900
            dark:focus:ring-zinc-100 disabled:opacity-50 w-full"
        />
        {tooLong && (
          <p className="text-xs text-red-500">
            Message is too long ({trimmed.length}/{MAX_TEXT_LENGTH} characters).
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={!canSend}
        aria-label="Send message"
        className="rounded-xl bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium
          text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300
          disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        Send
      </button>
    </form>
  );
}
