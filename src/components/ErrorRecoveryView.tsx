import { useEffect, useState } from 'react';
import { usePreferences } from '../lib/preferences';
import { SITE_ROUTES, suggestClosestRoute, type RecoverableRoute } from '../lib/route-recovery';

interface ErrorRecoveryViewProps {
  mode: '404' | '500';
}

const PREF_KEYS = ['rashqa_theme', 'rashqa_locale', 'rashqa_explored_sections'];

export default function ErrorRecoveryView({ mode }: ErrorRecoveryViewProps) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const [requestedPath, setRequestedPath] = useState('/');
  const [suggested, setSuggested] = useState<RecoverableRoute | null>(null);
  const [copiedDiagnostic, setCopiedDiagnostic] = useState(false);

  useEffect(() => {
    const path = window.location.pathname || '/';
    setRequestedPath(path);
    if (mode === '404') {
      setSuggested(suggestClosestRoute(path));
    }
  }, [mode]);

  const handleResetAndReload = () => {
    try {
      for (const key of PREF_KEYS) {
        window.localStorage.removeItem(key);
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  const handleCopyDiagnostic = async () => {
    const summary = [
      `Error: HTTP ${mode}`,
      `Path: ${requestedPath}`,
      `Locale: ${locale}`,
      `Time: ${new Date().toISOString()}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedDiagnostic(true);
      window.setTimeout(() => setCopiedDiagnostic(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const steps404 = suggested
    ? isId
      ? [
          `Sepertinya Anda mencari ${suggested.label.id} (${suggested.href}). Tekan tombol "Buka ${suggested.label.id}" di bawah.`,
          'Periksa kembali ejaan alamat URL jika Anda mengetiknya secara manual.',
          'Atau kembali ke Halaman Pro, Lab World, atau buka Kontak jika tautan dari luar rusak.',
        ]
      : [
          `It looks like you meant ${suggested.label.en} (${suggested.href}). Click "Go to ${suggested.label.en}" below.`,
          'Check the URL spelling if you typed this address manually.',
          'Or jump back to the Pro Page, Lab World, or Contact section if an external link is broken.',
        ]
    : isId
      ? [
          'Periksa ejaan alamat URL (pastikan tidak ada huruf kurang atau garis miring berlebih).',
          'Pilih salah satu tujuan utama di bawah seperti Halaman Pro, Lab World, atau CV.',
          'Jika Anda sampai sini dari tautan situs ini, kabari lewat bagian Kontak agar bisa segera diperbaiki.',
        ]
      : [
          'Check the URL spelling for missing characters or extra trailing segments.',
          'Choose one of the verified destinations below: Pro Page, Lab World, or CV.',
          'If a link on this site sent you here, let me know via Contact so I can fix it.',
        ];

  const steps500 = isId
    ? [
        'Tekan "Coba Muat Ulang" untuk memuat kembali halaman ini dari server.',
        'Jika masalah berlanjut, tekan "Reset Preferensi Lokal & Muat Ulang" untuk membersihkan data tema/bahasa/sesi yang mungkin korup.',
        'Salin ringkasan diagnostik di bawah dan kirim lewat email jika kesalahan terus berulang.',
      ]
    : [
        'Click "Retry Page" to request a fresh render from the server.',
        'If the issue repeats, click "Reset Local Preferences & Reload" to clear cached theme, locale, and session keys.',
        'Copy the diagnostic summary below and email it if the error persists.',
      ];

  const steps = mode === '404' ? steps404 : steps500;

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[calc(100dvh-76px)] max-w-4xl flex-col justify-center px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="closure-frame closure-frame-accent border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <h1 className="font-poster poster-slant text-[clamp(3rem,8vw,5.5rem)] leading-[0.88] text-[var(--text-primary)]">
            {mode}
          </h1>
          <span className="font-mono-code bg-[var(--accent-fill)] px-3 py-1 text-xs font-bold uppercase text-[var(--accent-contrast)]">
            {mode === '404'
              ? isId
                ? 'HALAMAN TIDAK DITEMUKAN'
                : 'ROUTE NOT FOUND'
              : isId
                ? 'GANGGUAN SERVER'
                : 'SERVER ERROR'}
          </span>
        </div>

        <h2 className="font-industrial mt-6 text-2xl font-bold uppercase text-[var(--text-primary)] sm:text-3xl">
          {mode === '404'
            ? isId
              ? 'Alamat ini tidak ada di situs ini.'
              : 'This route does not exist on this site.'
            : isId
              ? 'Halaman mengalami gangguan saat dimuat.'
              : 'Something went wrong while rendering this page.'}
        </h2>

        <p className="font-mono-code mt-2 break-all text-xs text-[var(--text-muted)]">
          {requestedPath}
        </p>

        <section className="mt-7 border-t border-[var(--border-subtle)] pt-6">
          <h3 className="font-mono-code text-xs font-semibold tracking-wider uppercase text-[var(--text-primary)]">
            {isId ? 'Cara memperbaiki' : 'How to fix this'}
          </h3>
          <ol className="mt-3.5 space-y-3 text-sm leading-relaxed text-[var(--text-primary)]">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="font-mono-code mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center bg-[var(--accent-fill)] text-[11px] font-bold tabular-nums text-[var(--accent-contrast)]">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {mode === '404' ? (
            <>
              {suggested && (
                <a
                  href={suggested.href}
                  className="inline-flex min-h-[46px] items-center bg-[var(--accent-fill)] px-5 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)] hover:opacity-90"
                >
                  {isId ? `Buka ${suggested.label.id}` : `Go to ${suggested.label.en}`}
                </a>
              )}
              <a
                href="/"
                className={`inline-flex min-h-[46px] items-center px-5 text-xs font-bold tracking-wider uppercase ${
                  suggested
                    ? 'border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                    : 'bg-[var(--accent-fill)] text-[var(--accent-contrast)] hover:opacity-90'
                }`}
              >
                {isId ? 'Ke Halaman Pro' : 'Go to Pro Page'}
              </a>
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex min-h-[46px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-5 text-xs font-bold tracking-wider uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {isId ? 'Kembali' : 'Go Back'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[46px] cursor-pointer items-center bg-[var(--accent-fill)] px-5 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)] hover:opacity-90"
              >
                {isId ? 'Coba Muat Ulang' : 'Retry Page'}
              </button>
              <button
                type="button"
                onClick={handleResetAndReload}
                className="inline-flex min-h-[46px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-5 text-xs font-bold tracking-wider uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {isId ? 'Reset Preferensi Lokal & Muat Ulang' : 'Reset Local Preferences & Reload'}
              </button>
              <button
                type="button"
                onClick={handleCopyDiagnostic}
                className="inline-flex min-h-[46px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-5 text-xs font-bold tracking-wider uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {copiedDiagnostic
                  ? isId
                    ? 'Diagnostik Tersalin'
                    : 'Diagnostics Copied'
                  : isId
                    ? 'Salin Diagnostik'
                    : 'Copy Diagnostics'}
              </button>
            </>
          )}
        </div>

        <div className="mt-10 border-t border-[var(--border-subtle)] pt-6">
          <p className="font-mono-code text-xs uppercase text-[var(--text-muted)]">
            {isId ? 'Tujuan Terverifikasi' : 'Verified Destinations'}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {SITE_ROUTES.slice(0, 4).map((route) => (
              <a
                key={route.key}
                href={route.href}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5 transition-colors hover:border-[var(--accent)]"
              >
                <span className="font-industrial block text-sm font-bold uppercase text-[var(--text-primary)]">
                  {route.label[locale]}
                </span>
                <span className="font-mono-code mt-1 block text-[11px] text-[var(--text-muted)]">
                  {route.href}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
