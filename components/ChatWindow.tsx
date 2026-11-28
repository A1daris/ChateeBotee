"use client";

import type { Message } from "@/lib/types";
import MessageInput from "./MessageInput";
import MessageList from "./MessageList";

interface ChatWindowProps {
  messages: Message[];
}

export default function ChatWindow({ messages }: ChatWindowProps) {
  return (
    <div className="flex flex-col flex-1 w-full max-w-2xl mx-auto">
      {/* Scrollable message area */}
      <MessageList messages={messages} />

      {/* Sticky footer: input + privacy notice */}
      <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-3 space-y-2">
        <MessageInput isLoading={false} />
        <p className="text-xs text-center text-zinc-400">
          Messages are sent to Google&rsquo;s Gemini API. Don&rsquo;t enter
          personal data.
        </p>
      </div>
    </div>
  );
}
