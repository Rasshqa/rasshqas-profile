import { useEffect, useState } from 'react';
import { FLOOR_META, type FloorId, type TransitionPhase } from '../../../lib/lab/constants';
import { usePreferences } from '../../../lib/preferences';

export interface ElevatorTransitionOverlayProps {
  transition: TransitionPhase;
  floor: FloorId;
  targetFloor: FloorId | null;
  subliminalImageUrl?: string | null;
}

/**
 * Industrial Elevator transition stub overlay.
 * Wave 2 Ticket 06 replaces/enriches this with the full tungsten flicker and
 * customizable Subliminal Frame texture while preserving the store state machine.
 */
export default function ElevatorTransitionOverlay({
  transition,
  floor,
  targetFloor,
  subliminalImageUrl: _subliminalImageUrl,
}: ElevatorTransitionOverlayProps) {
  const { locale } = usePreferences();
  const isId = locale === 'id';
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  if (transition === 'idle') return null;

  const isClosed =
    transition === 'closing' ||
    transition === 'flicker' ||
    transition === 'subliminal' ||
    transition === 'swapping';

  const destination = targetFloor ?? floor;
  const label = FLOOR_META[destination].badge;

  return (
    <div
      aria-live="assertive"
      className="pointer-events-auto fixed inset-0 z-50 overflow-hidden"
    >
      {/* Left steel door */}
      <div
        className={`absolute inset-y-0 left-0 w-1/2 border-r border-[#6B787B]/50 bg-[#111415] transition-transform duration-500 ease-out ${
          isClosed ? 'translate-x-0' : '-translate-x-full'
        }`}
      />
      {/* Right steel door */}
      <div
        className={`absolute inset-y-0 right-0 w-1/2 border-l border-[#6B787B]/50 bg-[#111415] transition-transform duration-500 ease-out ${
          isClosed ? 'translate-x-0' : 'translate-x-full'
        }`}
      />

      {/* Tungsten flicker / brief subliminal dim frame */}
      {transition === 'flicker' && !reducedMotion && (
        <div className="absolute inset-0 bg-[#e5b869]/12 animate-pulse" />
      )}
      {transition === 'subliminal' && (
        <div
          className={`absolute inset-0 ${
            reducedMotion ? 'bg-[#0B0D0C]' : 'bg-[#8A1C2B]/80'
          }`}
        />
      )}

      {/* Elevator floor indicator */}
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-2 text-[#E4E2D0]">
        <span className="font-mono-code text-lg font-semibold tracking-[0.2em]">
          {label}
        </span>
        <span className="text-xs tracking-wider text-[#A4ACA9]">
          {isId ? 'Lift sedang bergerak...' : 'Elevator in transit...'}
        </span>
      </div>
    </div>
  );
}
