import { useEffect, useRef, useState } from 'react';
import type { PortfolioItemRecord } from '../../../data/portfolio';
import { usePreferences } from '../../../lib/preferences';

export interface DetailModalProps {
  item: PortfolioItemRecord;
  onClose: () => void;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

export default function DetailModal({ item, onClose }: DetailModalProps) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const title = isId ? item.titleId : item.titleEn;
  const role = isId ? item.roleId : item.roleEn;
  const description = isId ? item.descId : item.descEn;
  const isCert = item.type === 'CERTIFICATE';
  const showImage = Boolean(item.imageUrl) && !imageFailed;

  useEffect(() => {
    setImageFailed(false);
  }, [item.id, item.imageUrl]);

  // Accessible focus trap + restore previous focus on unmount.
  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    closeButtonRef.current?.focus();

    const handleTrapKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusables = getFocusableElements(dialogRef.current);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialogRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialogRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleTrapKeyDown);
    return () => {
      window.removeEventListener('keydown', handleTrapKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, []);

  const formattedDate = item.issuedDate
    ? (() => {
        const parsed = new Date(item.issuedDate);
        if (Number.isNaN(parsed.getTime())) return item.issuedDate;
        return parsed.toLocaleDateString(isId ? 'id-ID' : 'en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      })()
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090B]/82 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#5B727D] bg-[#0F1518] text-[#EEF3F5] shadow-[0_28px_80px_rgba(0,0,0,0.72)]"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 border-b border-[#2B3A42] bg-[#131C20] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`font-mono-code inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wider ${
                isCert
                  ? 'border border-[#EAB308]/60 bg-[#EAB308]/14 text-[#FDE047]'
                  : 'border border-[#38BDF8]/60 bg-[#38BDF8]/14 text-[#7DD3FC]'
              }`}
            >
              {isCert
                ? isId
                  ? 'SERTIFIKAT'
                  : 'CERTIFICATE'
                : isId
                  ? 'PROYEK'
                  : 'PROJECT'}
            </span>
            {formattedDate && (
              <span className="font-mono-code text-xs text-[#9FB1B8] tabular-nums">
                {formattedDate}
              </span>
            )}
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={isId ? 'Tutup detail (Esc)' : 'Close detail (Esc)'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#445861] bg-[#192429] text-[#EEF3F5] transition-colors hover:border-[#7DD3FC] hover:text-[#7DD3FC]"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto">
          {showImage ? (
            <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#2B3A42] bg-[#0B1012]">
              <img
                src={item.imageUrl ?? ''}
                alt={title}
                onError={() => setImageFailed(true)}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="border-b border-[#2B3A42] bg-[#121A1E] px-6 py-7">
              <h2 className="font-industrial text-2xl font-bold tracking-tight text-[#EEF3F5] sm:text-3xl">
                {title}
              </h2>
              <p className="mt-1.5 text-sm font-medium text-[#9FC5D4]">{role}</p>
            </div>
          )}

          <div className="space-y-5 p-6">
            {showImage && (
              <div>
                <h2 className="font-industrial text-2xl font-bold tracking-tight text-[#EEF3F5] sm:text-3xl">
                  {title}
                </h2>
                <p className="mt-1 text-sm font-medium text-[#9FC5D4]">{role}</p>
              </div>
            )}

            <p className="max-w-[68ch] text-sm leading-relaxed text-[#D2DFE4] sm:text-[15px]">
              {description}
            </p>

            {item.techStack.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {item.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="font-mono-code inline-flex items-center rounded-full border border-[#3B4E57] bg-[#172126] px-3 py-1 text-xs font-medium text-[#D6E3E8]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}

            {(item.liveUrl || item.repoUrl) && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {item.liveUrl && (
                  <a
                    href={item.liveUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0284C7] px-5 text-sm font-semibold text-[#F4FAFD] transition-colors hover:bg-[#0369A1]"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                    <span>{isId ? 'Buka Tautan' : 'Open Live'}</span>
                  </a>
                )}

                {item.repoUrl && (
                  <a
                    href={item.repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#5B727D] bg-[#162025] px-5 text-sm font-semibold text-[#EEF3F5] transition-colors hover:border-[#7DD3FC]"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="16 18 22 12 16 6" />
                      <polyline points="8 6 2 12 8 18" />
                    </svg>
                    <span>{isId ? 'Kode Sumber' : 'Source Code'}</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
