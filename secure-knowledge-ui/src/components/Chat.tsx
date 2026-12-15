'use client';

import { useState, useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Citation = {
  sourceId: number;
  document: string;
  section: string;
  version: string;
};

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  durationMs?: number;
};

type ChatProps = {
  apiKey: string;
  team: string;
  onLogout: () => void;
};

export default function Chat({ apiKey, team, onLogout }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [messages, loading]);

  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);

  async function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const currentQuestion = question.trim();

    if (!currentQuestion || loading) return;

    setError('');
    setQuestion('');
    setLoading(true);

    const controller = new AbortController();
    requestRef.current = controller;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: currentQuestion,
    };

    setMessages((previous) => [...previous, userMessage]);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/ask`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey.trim(),
          },
          body: JSON.stringify({
            question: currentQuestion,
          }),
          signal: controller.signal,
        },
      );

      if (response.status === 401) {
        throw new Error('Unauthorized. Please sign in again.');
      }

      if (!response.ok) {
        throw new Error('Unable to process your question.');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.answer,
        citations: data.citations,
        durationMs: data.durationMs,
      };

      setMessages((previous) => [...previous, assistantMessage]);
    } catch (error) {
      if (controller.signal.aborted) return;

      setError(
        error instanceof Error ? error.message : 'Something went wrong.',
      );

      setQuestion(currentQuestion);
    } finally {
      requestRef.current = null;
      setLoading(false);
    }
  }

  function handleLogout() {
    requestRef.current?.abort();
    onLogout();
  }

  return (
    <main className="flex h-dvh flex-col bg-slate-950 text-white">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-xl font-bold">Secure Knowledge Assistant</h1>

          <p className="text-sm text-slate-400">Internal company knowledge</p>
        </div>

        <div className="flex items-center gap-4">
          <span className="rounded-full bg-green-950 px-3 py-1 text-sm text-green-400">
            {team.toUpperCase()}
          </span>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Messages */}
      <section className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl space-y-6 p-6">
          {messages.length === 0 && (
            <div className="py-24 text-center">
              <h2 className="text-3xl font-semibold">
                How can I help you today?
              </h2>

              <p className="mt-3 text-slate-400">
                Ask questions about company policies, processes and documents.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {[
                  'What is the probation period?',
                  'What are the office working hours?',
                  'What is the notice period?',
                  'What are the password requirements?',
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setQuestion(suggestion)}
                    className="rounded-xl border border-slate-700 p-4 text-left text-sm hover:bg-slate-800"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl p-4 ${
                  message.role === 'user'
                    ? 'bg-blue-700'
                    : 'border border-slate-800 bg-slate-900'
                }`}
              >
                <p className="mb-2 text-xs font-semibold uppercase text-slate-300">
                  {message.role === 'user' ? 'You' : 'Knowledge Assistant'}
                </p>

                {message.role === 'assistant' ? (
                  <div className="break-words leading-relaxed">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      skipHtml
                      disallowedElements={['img', 'a']}
                      unwrapDisallowed
                      components={{
                        p: ({ children }) => (
                          <p className="mb-3 last:mb-0">{children}</p>
                        ),
                        ul: ({ children }) => (
                          <ul className="my-3 list-disc space-y-2 pl-6">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="my-3 list-decimal space-y-2 pl-6">
                            {children}
                          </ol>
                        ),
                        strong: ({ children }) => (
                          <strong className="font-semibold text-white">
                            {children}
                          </strong>
                        ),
                        h2: ({ children }) => (
                          <h2 className="mb-2 mt-4 text-lg font-semibold">
                            {children}
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="mb-2 mt-3 font-semibold">
                            {children}
                          </h3>
                        ),
                        table: ({ children }) => (
                          <div className="my-3 overflow-x-auto">
                            <table className="w-full border-collapse text-sm">
                              {children}
                            </table>
                          </div>
                        ),
                        th: ({ children }) => (
                          <th className="border border-slate-700 bg-slate-800 p-2 text-left">
                            {children}
                          </th>
                        ),
                        td: ({ children }) => (
                          <td className="border border-slate-700 p-2">
                            {children}
                          </td>
                        ),
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {message.content}
                  </p>
                )}

                {/* Citations */}
                {!!message.citations?.length && (
                  <div className="mt-4 border-t border-slate-700 pt-4">
                    <p className="mb-3 text-sm font-semibold">Sources</p>

                    <div className="space-y-2">
                      {message.citations.map((citation) => (
                        <div
                          key={citation.sourceId}
                          className="rounded-lg border border-slate-700 p-3"
                        >
                          <p className="text-sm text-blue-400">
                            [{citation.sourceId}] {citation.document}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {citation.section}
                            {' · '}
                            Version {citation.version}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {typeof message.durationMs === 'number' && (
                  <p className="mt-3 text-xs text-slate-500">
                    Response time: {(message.durationMs / 1000).toFixed(2)}
                    {' seconds'}
                  </p>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="animate-pulse rounded-xl bg-slate-900 p-4 text-slate-400">
              Searching authorized documents and generating an answer...
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-950 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </section>

      {/* Question input */}
      <footer className="border-t border-slate-800 p-4">
        <form onSubmit={handleSend} className="mx-auto flex max-w-4xl gap-3">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about company knowledge..."
            disabled={loading}
            maxLength={2000}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-900 p-4 outline-none focus:border-blue-500 disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="rounded-xl bg-blue-600 px-6 font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Thinking...' : 'Send'}
          </button>
        </form>

        <p className="mt-3 text-center text-xs text-slate-500">
          Answers are based on documents accessible to your team.
        </p>
      </footer>
    </main>
  );
}
