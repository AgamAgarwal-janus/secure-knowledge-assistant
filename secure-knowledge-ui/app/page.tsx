'use client';

import { useState, FormEvent } from 'react';
import Chat from '../src/components/Chat';

type Team = 'employee' | 'hr' | 'finance';

export default function Home() {
  const [apiKey, setApiKey] = useState('');
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/me`,
        {
          headers: {
            'x-api-key': apiKey.trim(),
          },
        },
      );

      if (response.status === 401) {
        throw new Error('Invalid API key');
      }

      if (!response.ok) {
        throw new Error('Unable to authenticate');
      }

      const data = await response.json();

      setTeam(data.team);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    setApiKey('');
    setTeam(null);
    setError('');
  }

  // Successful login: Show chatbot
  if (team) {
    return <Chat apiKey={apiKey} team={team} onLogout={handleLogout} />;
  }

  // Not authenticated: Show login page
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8">
        <h1 className="text-2xl font-bold">Secure Knowledge Assistant</h1>

        <p className="mt-2 text-sm text-slate-400">
          Enter your API key to access company knowledge.
        </p>

        <form onSubmit={handleLogin} className="mt-8">
          <label className="mb-2 block text-sm font-medium">API Key</label>

          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter your API key"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 outline-none focus:border-blue-500"
            required
          />

          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading || !apiKey.trim()}
            className="mt-6 w-full rounded-lg bg-blue-600 p-3 font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
    </main>
  );
}
