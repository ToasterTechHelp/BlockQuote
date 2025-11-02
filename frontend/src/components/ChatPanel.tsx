import { useState, useRef, useEffect } from 'react';
import type { Message } from '../types';

type Props = {
  title: string;
  subtitle?: string;
  messages: Message[];
  onSend: (message: string) => Promise<void>;
  disabled?: boolean;
};

export function ChatPanel({ title, subtitle, messages, onSend, disabled }: Props) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setIsSending(true);
    try {
      await onSend(trimmed);
      setInput('');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col rounded-xl border border-neutral-200 bg-white shadow-sm">
      <header className="border-b border-neutral-200 px-4 py-3">
        <h3 className="text-base font-semibold text-neutral-900">{title}</h3>
        {subtitle ? <p className="text-sm text-neutral-500">{subtitle}</p> : null}
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <p className="text-sm text-neutral-400">No messages yet. Ask a question to get started.</p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm shadow-sm ${
                message.sender_type === 'user'
                  ? 'ml-auto bg-primary-600 text-white'
                  : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              <p className="whitespace-pre-wrap">{message.content}</p>
              <p className={`mt-1 text-[10px] uppercase tracking-wide ${message.sender_type === 'user' ? 'text-white/70' : 'text-neutral-500'}`}>
                {message.sender_type}
              </p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={handleSubmit} className="border-t border-neutral-200 p-3">
        <label htmlFor={`${title}-message`} className="sr-only">
          {title} message
        </label>
        <textarea
          id={`${title}-message`}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask a follow-up question..."
          rows={3}
          disabled={disabled || isSending}
          className="w-full resize-none rounded-lg border border-neutral-300 p-2 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:bg-neutral-100"
        />
        <div className="mt-2 flex justify-end">
          <button
            type="submit"
            disabled={disabled || isSending}
            className="rounded-md bg-primary-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  );
}
