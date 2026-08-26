import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';

type AdminLoginScreenProps = {
  onLoginSuccess: () => void;
  onNavigate: (path: string) => void;
};

export function AdminLoginScreen({
  onLoginSuccess,
  onNavigate,
}: AdminLoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setLoading(true);
    setError('');

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    setLoading(false);

    if (loginError || !data.user) {
      setError(
        loginError?.message ||
          'Invalid admin credentials.'
      );
      return;
    }

    onLoginSuccess();
    onNavigate('/admin');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#08050e] px-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md border border-slate-800 bg-[#0d0915] p-8"
      >
        <h1 className="mb-2 text-2xl font-bold text-white">
          ADMIN LOGIN
        </h1>

        <p className="mb-6 text-sm text-slate-500">
          TECHQUIZ ARENA OPERATOR ACCESS
        </p>

        {error && (
          <div className="mb-4 border border-red-900 bg-red-950/30 p-3 text-sm text-red-400">
            {error}
          </div>
        )}

        <label className="mb-2 block text-sm text-slate-400">
          Email
        </label>

        <input
          type="email"
          value={email}
          onChange={(event) =>
            setEmail(event.target.value)
          }
          required
          autoComplete="email"
          className="mb-4 w-full border border-slate-700 bg-black px-4 py-3 text-white outline-none"
          placeholder="admin@example.com"
        />

        <label className="mb-2 block text-sm text-slate-400">
          Password
        </label>

        <input
          type="password"
          value={password}
          onChange={(event) =>
            setPassword(event.target.value)
          }
          required
          autoComplete="current-password"
          className="mb-6 w-full border border-slate-700 bg-black px-4 py-3 text-white outline-none"
          placeholder="••••••••"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full border border-[#ff007f] bg-[#ff007f] px-4 py-3 font-bold text-white disabled:opacity-50"
        >
          {loading ? 'AUTHENTICATING...' : 'ADMIN LOGIN'}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mt-4 w-full px-4 py-2 text-sm text-slate-500"
        >
          BACK
        </button>
      </form>
    </div>
  );
}
