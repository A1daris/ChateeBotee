"use client";

import ChatWindow from "@/components/ChatWindow";
import type { Message } from "@/lib/types";

// Hard-coded demo messages — removed in T5 when real state takes over
const DEMO_MESSAGES: Message[] = [
  { id: "1", role: "user", text: "Hello! What can you do?" },
  {
    id: "2",
    role: "assistant",
    text: "I can answer questions, explain concepts, translate text, and more. Just ask!",
  },
];

export default function Home() {
  return (
    <main className="flex flex-col flex-1 bg-zinc-50 dark:bg-zinc-950">
      <ChatWindow messages={DEMO_MESSAGES} />
    </main>
  );
}
