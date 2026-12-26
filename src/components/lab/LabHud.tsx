import { useState } from 'react';
import {
  LuArrowLeft,
  LuCheck,
  LuChevronDown,
  LuChevronUp,
  LuCompass,
  LuVolume2,
  LuVolumeX,
} from 'react-icons/lu';
import {
  FLOOR_META,
  STATIONS_BY_ID,
  getStationsForFloor,
  type StationId,
} from '../../lib/lab/constants';
import type { LabWorldContentPayload } from '../../data/portfolio';
import { useLabStore } from '../../lib/lab/store';
import { usePreferences } from '../../lib/preferences';

interface LabHudProps {
  onToggleMute: () => void;
  onUserGesture: () => void;
  labContent?: LabWorldContentPayload;
}

export default function LabHud({ onToggleMute, onUserGesture, labContent }: LabHudProps) {
  const { locale, toggleLocale } = usePreferences();
  const isId = locale === 'id';

  const floor = useLabStore((s) => s.floor);
  const transition = useLabStore((s) => s.transition);
  const isMuted = useLabStore((s) => s.isMuted);
  const nearbyStation = useLabStore((s) => s.nearbyStation);
  const activeStation = useLabStore((s) => s.activeStation);
  const visitedStations = useLabStore((s) => s.visitedStations);
  const hoveredLabel = useLabStore((s) => s.hoveredLabel);
  const startGlideToStation = useLabStore((s) => s.startGlideToStation);

  const [checklistOpen, setChecklistOpen] = useState(false);

  const floorMeta = FLOOR_META[floor];
  const floorBadge =
    floor === 'L1'
      ? labContent?.superlabBadge || floorMeta.badge
      : labContent?.basementBadge || floorMeta.badge;
  const floorStations = getStationsForFloor(floor);
  const visitedCount = floorStations.filter((st) => visitedStations.includes(st.id)).length;
  const nearbyMeta = nearbyStation ? STATIONS_BY_ID[nearbyStation] : null;
  const getStationLabel = (id: StationId) =>
    labContent?.stations?.[id]?.label?.[locale] || STATIONS_BY_ID[id].label[locale];
  const getStationHint = (id: StationId) =>
    labContent?.stations?.[id]?.actionHint?.[locale] || STATIONS_BY_ID[id].actionHint[locale];
  const showHoverPill = activeStation === null && transition === 'idle' && Boolean(hoveredLabel);
  const showPrompt = nearbyMeta !== null && activeStation === null && transition === 'idle';
  const showTopBar = activeStation === null;

  const handleChecklistClick = (stationId: StationId) => {
    onUserGesture();
    startGlideToStation(stationId, true);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Bar (hidden while Focus Mode or a station modal is open to avoid overlap) */}
      {showTopBar ? (
        <div className="flex items-start justify-between gap-3">
          {/* Left column: Floor indicator + Silencio-inspired Discovery Checklist */}
          <div className="flex flex-col items-start gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <div
                aria-live="polite"
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-[#6B787B]/65 bg-[#0B0D0C]/85 px-4 text-xs font-semibold tracking-wider text-[#E4E2D0] backdrop-blur-xs"
              >
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full ${
                    floor === 'L1' ? 'bg-[#38BDF8]' : 'bg-[#B3192B]'
                  }`}
                />
                <span className="font-mono-code whitespace-nowrap">{floorBadge}</span>
              </div>

              {/* Discovery checklist toggle chip */}
              <button
                type="button"
                aria-expanded={checklistOpen}
                onClick={() => {
                  onUserGesture();
                  setChecklistOpen((prev) => !prev);
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#6B787B]/65 bg-[#0B0D0C]/85 px-3.5 text-xs font-semibold text-[#E4E2D0] backdrop-blur-xs transition-colors hover:border-[#E4E2D0]"
              >
                <LuCompass
                  size={15}
                  className={floor === 'L1' ? 'text-[#38BDF8]' : 'text-[#B3192B]'}
                  aria-hidden="true"
                />
                <span className="font-mono-code tabular-nums">
                  {visitedCount}/{floorStations.length}
                </span>
                <span className="hidden sm:inline">
                  {isId ? 'Tur' : 'Guide'}
                </span>
                {checklistOpen ? (
                  <LuChevronUp size={14} aria-hidden="true" />
                ) : (
                  <LuChevronDown size={14} aria-hidden="true" />
                )}
              </button>
            </div>

            {checklistOpen && (
              <nav
                aria-label={isId ? 'Daftar eksplorasi lantai' : 'Floor discovery checklist'}
                className="pointer-events-auto w-64 rounded-2xl border border-[#6B787B]/65 bg-[#0B0D0C]/90 p-2.5 text-[#E4E2D0] shadow-[0_18px_48px_rgba(0,0,0,0.55)] backdrop-blur-xs"
              >
                <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
                  <span className="font-mono-code text-[11px] font-semibold tracking-wider uppercase text-[#A4ACA9]">
                    {isId ? 'Klik untuk meluncur' : 'Click to glide'}
                  </span>
                  <span className="font-mono-code text-[11px] tabular-nums text-[#38BDF8]">
                    {visitedCount}/{floorStations.length}
                  </span>
                </div>
                <ul className="space-y-1">
                  {floorStations.map((st) => {
                    const visited = visitedStations.includes(st.id);
                    const isElev = st.id === 'elevator_l1' || st.id === 'elevator_b1';
                    return (
                      <li key={st.id}>
                        <button
                          type="button"
                          onClick={() => handleChecklistClick(st.id)}
                          className="flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-[#192226]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                visited
                                  ? floor === 'L1'
                                    ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]'
                                    : 'border-[#B3192B] bg-[#B3192B]/25 text-[#F5F3E6]'
                                  : 'border-[#6B787B]/60 text-transparent'
                              }`}
                            >
                              <LuCheck size={12} aria-hidden="true" />
                            </span>
                            <span className={`truncate font-medium ${visited ? 'text-[#A4ACA9]' : 'text-[#E4E2D0]'}`}>
                              {getStationLabel(st.id)}
                            </span>
                          </div>
                          {isElev && (
                            <span className="font-mono-code shrink-0 rounded bg-[#1F272B] px-1.5 py-0.5 text-[10px] text-[#E4E2D0]">
                              {floor === 'L1' ? 'B1' : 'L1'}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}
          </div>

          {/* Right Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                onUserGesture();
                toggleLocale();
              }}
              className="inline-flex min-h-[44px] min-w-[56px] cursor-pointer items-center justify-center rounded-full border border-[#6B787B]/65 bg-[#0B0D0C]/85 px-3.5 text-xs font-semibold tracking-wider text-[#E4E2D0] backdrop-blur-xs transition-colors hover:border-[#E4E2D0]"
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
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#6B787B]/65 bg-[#0B0D0C]/85 px-3.5 text-xs font-semibold text-[#E4E2D0] backdrop-blur-xs transition-colors hover:border-[#E4E2D0]"
            >
              {isMuted ? (
                <LuVolumeX size={17} aria-hidden="true" />
              ) : (
                <LuVolume2 size={17} aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isMuted ? (isId ? 'Bisu' : 'Muted') : isId ? 'Suara' : 'Sound'}
              </span>
            </button>

            <a
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#B3192B] bg-[#B3192B] px-4 text-xs font-semibold text-[#F5F3E6] transition-opacity hover:opacity-90"
            >
              <LuArrowLeft size={15} aria-hidden="true" />
              <span className="whitespace-nowrap">
                {isId ? 'Keluar ke Mode Pro' : 'Exit to Pro Mode'}
              </span>
            </a>
          </div>
        </div>
      ) : (
        <div />
      )}

      {/* Floating hover pill (kept out of center so Karen stays unobstructed) */}
      {showHoverPill && (
        <div
          aria-hidden="true"
          className="fixed top-20 left-1/2 -translate-x-1/2"
        >
          <span className="font-mono-code whitespace-nowrap rounded-full border border-[#E4E2D0]/45 bg-[#0B0D0C]/90 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-[#F5F3E6] shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
            {hoveredLabel}
          </span>
        </div>
      )}

      {/* Contextual Interaction Prompt */}
      <div className="mb-36 flex min-h-[48px] items-end justify-center sm:mb-14">
        {showPrompt && nearbyMeta && (
          <button
            type="button"
            onClick={() => handleChecklistClick(nearbyMeta.id)}
            aria-live="polite"
            className="pointer-events-auto inline-flex cursor-pointer items-center gap-3 rounded-full border border-[#6B787B]/80 bg-[#0B0D0C]/90 px-4 py-2.5 text-left text-sm text-[#E4E2D0] shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition-colors hover:border-[#E4E2D0]"
          >
            <span className="font-mono-code inline-flex h-6 min-w-6 items-center justify-center rounded border border-[#E4E2D0]/60 px-1.5 text-xs font-semibold text-[#E4E2D0]">
              E
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-semibold text-[#E4E2D0]">
                {getStationLabel(nearbyMeta.id)}
              </span>
              <span className="text-xs text-[#A4ACA9]">
                <span className="sm:hidden">{isId ? 'Ketuk Periksa' : 'Tap Inspect'}</span>
                <span className="hidden sm:inline">{isId ? 'Tekan E atau klik' : 'Press E or click'}</span> ·{' '}
                {getStationHint(nearbyMeta.id)}
              </span>
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
