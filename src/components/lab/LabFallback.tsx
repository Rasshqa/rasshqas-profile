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
        ? 'Browser menghentikan sementara tampilan 3D untuk memulihkan memori GPU. Coba muat ulang Lab, atau kembali ke halaman utama.'
        : 'Your browser paused 3D rendering to free up GPU memory. Reload the Lab or head back to the main page.'
      : isId
        ? 'Ruang 3D ini butuh WebGL. Semua proyek, sertifikat, dan CV tetap bisa dibuka dari halaman utama.'
        : 'This 3D space needs WebGL. All projects, certificates, and the printable CV are still available on the main page.';

  const steps =
    reason === 'context-lost'
      ? isId
        ? [
            'Tutup tab browser lain yang memakai 3D atau video berat untuk membebaskan memori GPU.',
            'Tekan tombol "Muat Ulang WebGL" di bawah untuk memulai ulang ruang 3D.',
            'Jika tetap terputus, buka halaman utama Pro untuk melihat semua proyek dan CV.',
          ]
        : [
            'Close other heavy 3D or video tabs to free up GPU memory.',
            'Click "Retry WebGL" below to reinitialize the 3D scene.',
            'If it stays unavailable, return to the Pro Page for all projects and the CV.',
          ]
      : isId
        ? [
            'Aktifkan Hardware Acceleration di pengaturan browser (Settings -> System -> Graphics acceleration).',
            'Muat ulang halaman atau coba browser modern seperti Chrome, Edge, atau Firefox terbaru.',
            'Atau langsung kembali ke halaman utama Pro untuk membaca seluruh portofolio dan CV.',
          ]
        : [
            'Enable Hardware Acceleration in browser settings (Settings -> System -> Graphics acceleration).',
            'Reload this page or switch to an up-to-date Chrome, Edge, or Firefox browser.',
            'Or head back to the Pro Page to browse all projects, certificates, and the CV.',
          ];

  return (
    <div
      role="alert"
      className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#0B0D0C] px-6 py-12 text-[#E4E2D0]"
    >
      <div className="closure-frame w-full max-w-lg border border-[#6B787B] bg-[#141819] p-8 shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#B3192B] bg-[#B3192B] text-[#F5F3E6]">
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

        <div className="mt-6 border-t border-[#6B787B]/35 pt-5">
          <h2 className="font-mono-code text-xs font-semibold tracking-wider uppercase text-[#E4E2D0]">
            {isId ? 'Cara memperbaiki' : 'How to fix this'}
          </h2>
          <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#E4E2D0]">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="font-mono-code mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center bg-[#B3192B] text-[11px] font-bold tabular-nums text-[#F5F3E6]">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B3192B] px-6 text-sm font-semibold text-[#F5F3E6] transition-opacity hover:opacity-90"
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
