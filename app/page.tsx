"use client";

import ChatWindow from "@/components/ChatWindow";

export default function Home() {
  return (
    <main className="flex flex-col flex-1 bg-zinc-50 dark:bg-zinc-950">
      <ChatWindow />
    </main>
  );
}
