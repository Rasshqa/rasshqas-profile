import { useState, type FormEvent } from 'react';
import { usePreferences } from '../lib/preferences';

interface AdminLoginFormProps {
  configured: boolean;
  usingDefaultPassword: boolean;
}

export default function AdminLoginForm({
  configured,
  usingDefaultPassword,
}: AdminLoginFormProps) {
  const { locale } = usePreferences();
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/rashqaaa/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setError(
          payload?.message ||
            (locale === 'id' ? 'Autentikasi gagal. Periksa password.' : 'Sign-in failed. Check password.'),
        );
        setSubmitting(false);
        return;
      }

      window.location.href = '/rashqaaa';
    } catch {
      setError(locale === 'id' ? 'Gagal terhubung ke server.' : 'Network error reaching server.');
      setSubmitting(false);
    }
  };

  return (
    <section className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-8">
      <h1 className="font-poster poster-slant text-3xl uppercase text-[var(--text-primary)]">
        Admin Studio
      </h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">
        {locale === 'id'
          ? 'Masukkan kata sandi pemilik untuk mengelola konten, media, buku tamu, dan brief proyek.'
          : 'Enter the owner password to manage items, skills, content, guestbook, and inquiries.'}
      </p>

      {!configured && (
        <div
          role="alert"
          className="mt-4 border border-[var(--accent)] bg-[var(--bg-primary)] p-3 text-sm text-[var(--accent)]"
        >
          {locale === 'id'
            ? 'ADMIN_PASSWORD dan ADMIN_SESSION_SECRET wajib diatur di lingkungan produksi.'
            : 'ADMIN_PASSWORD and ADMIN_SESSION_SECRET must be set in production.'}
        </div>
      )}

      {configured && usingDefaultPassword && (
        <div className="mt-4 border border-[var(--border-strong)] bg-[var(--bg-primary)] p-3 text-xs text-[var(--text-muted)]">
          {locale === 'id'
            ? 'Mode dev lokal aktif menggunakan password default.'
            : 'Local development mode active with default dev password.'}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="admin-password"
            className="block text-xs font-semibold uppercase tracking-wide text-[var(--text-primary)]"
          >
            {locale === 'id' ? 'Password' : 'Password'}
          </label>
          <input
            id="admin-password"
            type="password"
            required
            autoComplete="current-password"
            disabled={!configured || submitting}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] disabled:opacity-60"
            placeholder="••••••••••••"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="border border-[var(--accent)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--accent)]"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!configured || submitting}
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-4 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? locale === 'id'
              ? 'Memeriksa...'
              : 'Signing in...'
            : locale === 'id'
            ? 'Masuk Studio'
            : 'Sign In'}
        </button>
      </form>
    </section>
  );
}
