import { FLOOR_META, STATIONS_BY_ID } from '../../lib/lab/constants';
import { useLabStore } from '../../lib/lab/store';
import { usePreferences } from '../../lib/preferences';

interface LabHudProps {
  onToggleMute: () => void;
  onUserGesture: () => void;
}

export default function LabHud({ onToggleMute, onUserGesture }: LabHudProps) {
  const { locale, toggleLocale } = usePreferences();
  const isId = locale === 'id';

  const floor = useLabStore((s) => s.floor);
  const transition = useLabStore((s) => s.transition);
  const isMuted = useLabStore((s) => s.isMuted);
  const nearbyStation = useLabStore((s) => s.nearbyStation);
  const activeStation = useLabStore((s) => s.activeStation);

  const floorMeta = FLOOR_META[floor];
  const nearbyMeta = nearbyStation ? STATIONS_BY_ID[nearbyStation] : null;
  const showCrosshair = activeStation === null && transition === 'idle';
  const showPrompt = nearbyMeta !== null && activeStation === null && transition === 'idle';

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Floor indicator */}
        <div
          aria-live="polite"
          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-[#6B787B]/65 bg-[#0B0D0C]/85 px-4 text-xs font-semibold tracking-wider text-[#E4E2D0]"
        >
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 rounded-full ${
              floor === 'L1' ? 'bg-[#38BDF8]' : 'bg-[#E05A6D]'
            }`}
          />
          <span className="font-mono-code whitespace-nowrap">{floorMeta.badge}</span>
        </div>

        {/* Right Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              onUserGesture();
              toggleLocale();
            }}
            className="inline-flex min-h-[44px] min-w-[56px] items-center justify-center rounded-full border border-[#6B787B]/65 bg-[#0B0D0C]/85 px-3.5 text-xs font-semibold tracking-wider text-[#E4E2D0] transition-colors hover:border-[#E4E2D0]"
            aria-label={isId ? 'Switch language to English' : 'Ganti bahasa ke Indonesia'}
          >
            <span className="font-mono-code">{isId ? 'ID' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onUserGesture();
              onToggleMute();
            }}
            aria-pressed={isMuted}
            aria-label={
              isMuted
                ? isId
                  ? 'Nyalakan suara'
                  : 'Unmute audio'
                : isId
                  ? 'Bisukan suara'
                  : 'Mute audio'
            }
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-[#6B787B]/65 bg-[#0B0D0C]/85 px-3.5 text-xs font-semibold text-[#E4E2D0] transition-colors hover:border-[#E4E2D0]"
          >
            {isMuted ? (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                <line x1="22" y1="9" x2="16" y2="15" />
                <line x1="16" y1="9" x2="22" y2="15" />
              </svg>
            ) : (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
            <span className="hidden sm:inline">
              {isMuted ? (isId ? 'Bisu' : 'Muted') : isId ? 'Suara' : 'Sound'}
            </span>
          </button>

          <a
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#E05A6D]/70 bg-[#8A1C2B]/90 px-4 text-xs font-semibold text-[#F5F3E6] transition-colors hover:bg-[#a32234]"
          >
            <svg
              width="15"
              height="15"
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
            <span className="whitespace-nowrap">
              {isId ? 'Keluar ke Mode Pro' : 'Exit to Pro Mode'}
            </span>
          </a>
        </div>
      </div>

      {/* Center Crosshair */}
      {showCrosshair && (
        <div
          aria-hidden="true"
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <div
            className={`flex items-center justify-center rounded-full transition-all duration-150 ${
              nearbyMeta
                ? 'h-5 w-5 border border-[#E05A6D] bg-[#E05A6D]/15'
                : 'h-2.5 w-2.5 border border-[#E4E2D0]/75'
            }`}
          >
            <span className="h-1 w-1 rounded-full bg-[#E4E2D0]" />
          </div>
        </div>
      )}

      {/* Contextual Interaction Prompt */}
      <div className="mb-36 flex min-h-[48px] items-end justify-center sm:mb-14">
        {showPrompt && nearbyMeta && (
          <div
            aria-live="polite"
            className="inline-flex items-center gap-3 rounded-full border border-[#6B787B]/80 bg-[#0B0D0C]/90 px-4 py-2.5 text-sm text-[#E4E2D0] shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
          >
            <span className="font-mono-code inline-flex h-6 min-w-6 items-center justify-center rounded border border-[#E4E2D0]/60 px-1.5 text-xs font-semibold text-[#E4E2D0]">
              E
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-semibold text-[#E4E2D0]">
                {nearbyMeta.label[locale]}
              </span>
              <span className="text-xs text-[#A4ACA9]">
                <span className="sm:hidden">{isId ? 'Ketuk Periksa' : 'Tap Inspect'}</span>
                <span className="hidden sm:inline">{isId ? 'Tekan E' : 'Press E'}</span> ·{' '}
                {nearbyMeta.actionHint[locale]}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
