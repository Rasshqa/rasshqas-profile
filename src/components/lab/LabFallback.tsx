import { usePreferences } from '../../lib/preferences';

interface LabFallbackProps {
  reason: 'unsupported' | 'context-lost';
  onRetry?: () => void;
}

export default function LabFallback({ reason, onRetry }: LabFallbackProps) {
  const { locale, toggleLocale } = usePreferences();
  const isId = locale === 'id';

  const heading =
    reason === 'context-lost'
      ? isId
        ? 'Koneksi WebGL terputus'
        : 'WebGL context was lost'
      : isId
        ? 'Perangkat ini tidak mendukung WebGL'
        : 'WebGL is unavailable on this device';

  const body =
    reason === 'context-lost'
      ? isId
        ? 'Browser menghentikan sementara rendering 3D untuk menghemat memori atau memulihkan GPU. Anda dapat mencoba memuat ulang Lab World atau kembali ke halaman utama.'
        : 'Your browser paused 3D rendering to recover GPU memory or resources. Retry loading the Lab World or return to the Pro Page.'
      : isId
        ? 'Lab World memerlukan akselerasi WebGL untuk merender Superlab dan Basement 3D. Seluruh proyek, sertifikat, dan CV tetap tersedia penuh di halaman utama.'
        : 'The Lab World requires WebGL acceleration to render the 3D Superlab and Basement. All projects, certificates, and the printable CV remain fully available on the Pro Page.';

  return (
    <div
      role="alert"
      className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#0B0D0C] px-6 py-12 text-[#E4E2D0]"
    >
      <div className="w-full max-w-lg border border-[#6B787B] bg-[#141819] p-8 shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#E05A6D]/60 bg-[#8A1C2B]/25 text-[#E05A6D]">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
            </svg>
          </div>

          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex min-h-[44px] min-w-[56px] items-center justify-center rounded-full border border-[#6B787B] px-3.5 text-xs font-semibold tracking-wider text-[#E4E2D0] transition-colors hover:border-[#E4E2D0]"
            aria-label={isId ? 'Switch language to English' : 'Ganti bahasa ke Indonesia'}
          >
            <span className="font-mono-code">{isId ? 'ID' : 'EN'}</span>
          </button>
        </div>

        <h1 className="font-industrial text-2xl font-bold tracking-tight text-[#E4E2D0] sm:text-3xl">
          {heading}
        </h1>
        <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[#A4ACA9] sm:text-base">
          {body}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#8A1C2B] px-6 text-sm font-semibold text-[#F5F3E6] transition-colors hover:bg-[#a32234]"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
            {isId ? 'Kembali ke Halaman Pro' : 'Return to Pro Page'}
          </a>

          {reason === 'context-lost' && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#6B787B] px-5 text-sm font-semibold text-[#E4E2D0] transition-colors hover:border-[#E4E2D0]"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
              {isId ? 'Muat Ulang WebGL' : 'Retry WebGL'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
