interface MessageInputProps {
  isLoading: boolean;
  onSend?: (text: string) => void;
  defaultValue?: string;
}

export default function MessageInput({ isLoading }: MessageInputProps) {
  return (
    <form className="flex gap-2 items-end">
      <label htmlFor="chat-input" className="sr-only">
        Message
      </label>
      <textarea
        id="chat-input"
        name="message"
        rows={1}
        placeholder="Type a message…"
        disabled={isLoading}
        className="flex-1 resize-none rounded-xl border border-zinc-300 dark:border-zinc-700
          bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100
          placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900
          dark:focus:ring-zinc-100 disabled:opacity-50"
      />
      <button
        type="submit"
        disabled={isLoading}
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
