import { useEffect, useState } from 'react';
import { FLOOR_META, type FloorId, type TransitionPhase } from '../../../lib/lab/constants';
import { usePreferences } from '../../../lib/preferences';
import { getElevatorDoorProgress, getSubliminalVisualMode } from './elevatorHelpers';

export interface ElevatorTransitionOverlayProps {
  transition: TransitionPhase;
  floor: FloorId;
  targetFloor: FloorId | null;
  subliminalImageUrl?: string | null;
}

const RIVET_POSITIONS = [
  'top-5 left-5',
  'top-5 right-5',
  'bottom-5 left-5',
  'bottom-5 right-5',
  'top-1/2 left-5 -translate-y-1/2',
  'top-1/2 right-5 -translate-y-1/2',
] as const;

function ProceduralSoapReelGraphic() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0E090A]">
      {/* 35mm film sprocket borders */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 flex w-9 flex-col justify-between border-r border-[#E4E2D0]/20 bg-[#070606] px-2 py-3 sm:w-12"
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="block h-5 w-full rounded-[2px] border border-[#E4E2D0]/25 bg-[#1B1214]"
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 flex w-9 flex-col justify-between border-l border-[#E4E2D0]/20 bg-[#070606] px-2 py-3 sm:w-12"
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="block h-5 w-full rounded-[2px] border border-[#E4E2D0]/25 bg-[#1B1214]"
          />
        ))}
      </div>

      {/* Registration crosshairs & splice flash */}
      <svg
        aria-hidden="true"
        viewBox="0 0 800 450"
        className="h-full max-h-[85vh] w-full max-w-[90vw]"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Background splice band */}
        <rect x="0" y="182" width="800" height="86" fill="#C96478" fillOpacity="0.18" />
        <line x1="0" y1="225" x2="800" y2="225" stroke="#E4E2D0" strokeOpacity="0.22" strokeWidth="1" />
        <line x1="400" y1="0" x2="400" y2="450" stroke="#E4E2D0" strokeOpacity="0.16" strokeWidth="1" />

        {/* Corner crop marks */}
        <path d="M90 80 H135 M90 80 V125" stroke="#E4E2D0" strokeOpacity="0.55" strokeWidth="2" />
        <path d="M710 80 H665 M710 80 V125" stroke="#E4E2D0" strokeOpacity="0.55" strokeWidth="2" />
        <path d="M90 370 H135 M90 370 V325" stroke="#E4E2D0" strokeOpacity="0.55" strokeWidth="2" />
        <path d="M710 370 H665 M710 370 V325" stroke="#E4E2D0" strokeOpacity="0.55" strokeWidth="2" />

        {/* Tilted geometric Soap Pink bar silhouette */}
        <g transform="translate(400 225) rotate(-8)">
          <rect
            x="-190"
            y="-88"
            width="380"
            height="176"
            rx="34"
            fill="#DC7D91"
            stroke="#F4C3CD"
            strokeWidth="5"
          />
          <rect
            x="-162"
            y="-60"
            width="324"
            height="120"
            rx="22"
            fill="none"
            stroke="#8A1C2B"
            strokeOpacity="0.65"
            strokeWidth="4"
          />
          <rect
            x="-150"
            y="-48"
            width="300"
            height="96"
            rx="16"
            fill="#C96478"
            fillOpacity="0.4"
          />
          {/* Minimal 35mm reel splice slash */}
          <line x1="-220" y1="115" x2="220" y2="-115" stroke="#E4E2D0" strokeOpacity="0.45" strokeWidth="2" />
          <text
            x="0"
            y="14"
            textAnchor="middle"
            fill="#F5F3E6"
            fontFamily="Chakra Petch, sans-serif"
            fontSize="44"
            fontWeight="700"
            letterSpacing="12"
          >
            B1 // 24FPS
          </text>
        </g>

        {/* Small frame cue index */}
        <text
          x="105"
          y="404"
          fill="#E4E2D0"
          fillOpacity="0.65"
          fontFamily="JetBrains Mono, monospace"
          fontSize="14"
          letterSpacing="3"
        >
          SPLICE 00:00:00:01
        </text>
        <text
          x="695"
          y="404"
          textAnchor="end"
          fill="#DC7D91"
          fontFamily="JetBrains Mono, monospace"
          fontSize="14"
          letterSpacing="3"
        >
          FRAME 01/24
        </text>
      </svg>
    </div>
  );
}

export default function ElevatorTransitionOverlay({
  transition,
  floor,
  targetFloor,
  subliminalImageUrl,
}: ElevatorTransitionOverlayProps) {
  const { locale } = usePreferences();
  const isId = locale === 'id';
  const [reducedMotion, setReducedMotion] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [shut, setShut] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (transition === 'closing') {
      if (reducedMotion) {
        setShut(true);
        return;
      }
      setShut(false);
      const rafId = window.requestAnimationFrame(() => {
        setShut(true);
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    if (transition === 'flicker' || transition === 'subliminal' || transition === 'swapping') {
      setShut(true);
      return;
    }

    setShut(false);
  }, [transition, reducedMotion]);

  useEffect(() => {
    setImageError(false);
  }, [subliminalImageUrl]);

  if (transition === 'idle') return null;

  const doorProgress = getElevatorDoorProgress(transition);
  const isClosed = transition === 'closing' ? shut : doorProgress >= 1;
  const subliminalMode = getSubliminalVisualMode(reducedMotion);
  const destination = targetFloor ?? floor;
  const goingUp = destination === 'L1';
  const label = FLOOR_META[destination].badge;
  const validImageUrl =
    subliminalImageUrl && subliminalImageUrl.trim().length > 0 && !imageError
      ? subliminalImageUrl.trim()
      : null;

  const showTungstenFlicker = transition === 'flicker';
  const showSubliminal = transition === 'subliminal';

  return (
    <div
      aria-live="assertive"
      data-transition-phase={transition}
      className="pointer-events-auto fixed inset-0 z-50 overflow-hidden select-none"
    >
      <style>{`
        @keyframes labTungstenFlicker {
          0% { opacity: 0.25; }
          14% { opacity: 0.9; }
          26% { opacity: 0.12; }
          41% { opacity: 0.72; }
          55% { opacity: 0.08; }
          68% { opacity: 0.96; }
          84% { opacity: 0.35; }
          100% { opacity: 0.78; }
        }
        .elevator-tungsten-flicker {
          animation: labTungstenFlicker 420ms steps(2, end) infinite;
        }
      `}</style>

      {/* Left industrial steel door */}
      <div
        className={`absolute inset-y-0 left-0 w-1/2 border-r-2 border-[#050606] bg-[#161918] transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] ${
          reducedMotion ? 'duration-150' : 'duration-500'
        } ${isClosed ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Recessed panel */}
        <div className="absolute inset-6 border border-[#6B787B]/28 bg-[#121514] sm:inset-10">
          <div className="absolute inset-x-4 top-1/3 h-px bg-[#6B787B]/25" />
          <div className="absolute inset-x-4 bottom-1/3 h-px bg-[#6B787B]/25" />
        </div>
        {/* Edge seam shadow & steel bumper */}
        <div className="absolute inset-y-0 right-0 w-3 border-l border-[#6B787B]/35 bg-[#0C0E0D]" />
        {/* Rivets */}
        {RIVET_POSITIONS.map((pos) => (
          <span
            key={pos}
            aria-hidden="true"
            className={`absolute h-2 w-2 rounded-full border border-[#6B787B]/45 bg-[#2A2F2E] ${pos}`}
          />
        ))}
      </div>

      {/* Right industrial steel door */}
      <div
        className={`absolute inset-y-0 right-0 w-1/2 border-l-2 border-[#050606] bg-[#161918] transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] ${
          reducedMotion ? 'duration-150' : 'duration-500'
        } ${isClosed ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Recessed panel */}
        <div className="absolute inset-6 border border-[#6B787B]/28 bg-[#121514] sm:inset-10">
          <div className="absolute inset-x-4 top-1/3 h-px bg-[#6B787B]/25" />
          <div className="absolute inset-x-4 bottom-1/3 h-px bg-[#6B787B]/25" />
        </div>
        {/* Edge seam shadow & steel bumper */}
        <div className="absolute inset-y-0 left-0 w-3 border-r border-[#6B787B]/35 bg-[#0C0E0D]" />
        {/* Rivets */}
        {RIVET_POSITIONS.map((pos) => (
          <span
            key={pos}
            aria-hidden="true"
            className={`absolute h-2 w-2 rounded-full border border-[#6B787B]/45 bg-[#2A2F2E] ${pos}`}
          />
        ))}
      </div>

      {/* Warm tungsten flicker illumination */}
      {showTungstenFlicker && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(232,184,104,0.34)_0%,rgba(232,184,104,0.08)_46%,rgba(11,13,12,0.55)_100%)] ${
            reducedMotion ? 'opacity-45' : 'elevator-tungsten-flicker'
          }`}
        />
      )}

      {/* Center door seam & floor LED indicator */}
      {!showSubliminal && (
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4">
          <div className="flex flex-col items-center gap-3 border border-[#6B787B]/65 bg-[#0B0D0C]/95 px-7 py-5 shadow-[0_18px_48px_rgba(0,0,0,0.65)]">
            <div className="flex items-center gap-3">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={goingUp ? 'text-[#5BC8E8]' : 'text-[#DC7D91]'}
              >
                {goingUp ? (
                  <>
                    <path d="M12 19V5" />
                    <path d="m5 12 7-7 7 7" />
                  </>
                ) : (
                  <>
                    <path d="M12 5v14" />
                    <path d="m19 12-7 7-7-7" />
                  </>
                )}
              </svg>
              <span
                className={`font-mono-code text-2xl font-bold tracking-[0.2em] tabular-nums ${
                  goingUp ? 'text-[#5BC8E8]' : 'text-[#DC7D91]'
                }`}
              >
                {destination}
              </span>
            </div>

            <div className="h-px w-full bg-[#6B787B]/35" />

            <span className="font-mono-code text-xs font-semibold tracking-[0.18em] text-[#E4E2D0]">
              {label}
            </span>

            <span className="text-xs text-[#A4ACA9]">
              {transition === 'opening'
                ? isId
                  ? 'Pintu terbuka...'
                  : 'Doors opening...'
                : transition === 'swapping'
                  ? isId
                    ? 'Tiba di lantai...'
                    : 'Arriving...'
                  : isId
                    ? 'Lift sedang bergerak...'
                    : 'Elevator in transit...'}
            </span>
          </div>
        </div>
      )}

      {/* Subliminal frame (~50ms flash, or safe dim fade under reduced motion) */}
      {showSubliminal && (
        <div
          data-subliminal-mode={subliminalMode}
          className="absolute inset-0 z-20 flex items-center justify-center bg-[#0B0D0C]"
        >
          {subliminalMode === 'dim-fade' ? (
            <div className="flex h-full w-full items-center justify-center bg-[#0B0D0C]/95 transition-opacity duration-150">
              <span className="font-mono-code text-xs tracking-[0.25em] text-[#A4ACA9]">
                {label}
              </span>
            </div>
          ) : validImageUrl ? (
            <div className="relative h-full w-full overflow-hidden bg-[#0E090A]">
              <img
                src={validImageUrl}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover opacity-90 contrast-125"
                onError={() => setImageError(true)}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#DC7D91]/20 mix-blend-screen"
              />
            </div>
          ) : (
            <ProceduralSoapReelGraphic />
          )}
        </div>
      )}
    </div>
  );
}
