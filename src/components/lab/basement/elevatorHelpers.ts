import type { FloorId, TransitionPhase } from '../../../lib/lab/constants';

export type SubliminalVisualMode = 'flash' | 'dim-fade';

/**
 * Selects the visual presentation for the ~50ms Fight Club subliminal frame.
 * Photosensitive / reduced-motion visitors receive a calm dim fade instead of a flash.
 */
export function getSubliminalVisualMode(reducedMotion: boolean): SubliminalVisualMode {
  return reducedMotion ? 'dim-fade' : 'flash';
}

/**
 * Returns the single floor component tree that should remain mounted at a given transition phase.
 * `useLabStore` swaps `floor` strictly while advancing out of `swapping` behind closed doors,
 * so only one floor is ever mounted in the WebGL scene.
 */
export function getMountedFloorForTransition(
  floor: FloorId,
  _transition: TransitionPhase,
): FloorId {
  return floor === 'B1' ? 'B1' : 'L1';
}

/**
 * Normalized elevator door closure target (`0` = open, `1` = fully shut).
 * Doors target fully shut during `closing`, remain sealed through `flicker`, `subliminal`,
 * and `swapping`, and open again during `opening` / `idle`.
 */
export function getElevatorDoorProgress(transition: TransitionPhase): number {
  switch (transition) {
    case 'closing':
    case 'flicker':
    case 'subliminal':
    case 'swapping':
      return 1;
    case 'opening':
    case 'idle':
      return 0;
  }
}
