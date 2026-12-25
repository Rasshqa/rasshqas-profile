import { beforeEach, describe, expect, it } from 'vitest';
import {
  getElevatorDoorProgress,
  getMountedFloorForTransition,
  getSubliminalVisualMode,
} from '../src/components/lab/basement/elevatorHelpers';
import { useLabStore } from '../src/lib/lab/store';
import type { FloorId, TransitionPhase } from '../src/lib/lab/constants';

const VALID_FLOORS = new Set<FloorId>(['L1', 'B1']);

describe('elevatorHelpers', () => {
  it('switches subliminal visual mode safely for reduced motion', () => {
    expect(getSubliminalVisualMode(true)).toBe('dim-fade');
    expect(getSubliminalVisualMode(false)).toBe('flash');
  });

  it('reports door closure progress accurately for every transition phase', () => {
    expect(getElevatorDoorProgress('idle')).toBe(0);
    expect(getElevatorDoorProgress('closing')).toBe(1);
    expect(getElevatorDoorProgress('flicker')).toBe(1);
    expect(getElevatorDoorProgress('subliminal')).toBe(1);
    expect(getElevatorDoorProgress('swapping')).toBe(1);
    expect(getElevatorDoorProgress('opening')).toBe(0);
  });
});

describe('elevator transition & single-floor mounting invariant', () => {
  beforeEach(() => {
    useLabStore.getState().resetLab();
  });

  function runTripAndAssert(from: FloorId, to: FloorId) {
    const store = useLabStore.getState();
    expect(store.floor).toBe(from);
    expect(store.transition).toBe('idle');

    const observedPhases: Array<{
      transition: TransitionPhase;
      floor: FloorId;
      mounted: FloorId;
      doorProgress: number;
    }> = [];

    const record = () => {
      const s = useLabStore.getState();
      const mounted = getMountedFloorForTransition(s.floor, s.transition);
      expect(VALID_FLOORS.has(mounted)).toBe(true);
      observedPhases.push({
        transition: s.transition,
        floor: s.floor,
        mounted,
        doorProgress: getElevatorDoorProgress(s.transition),
      });
    };

    store.startElevatorTransition(to);
    record(); // closing

    store.advanceTransition();
    record(); // flicker

    store.advanceTransition();
    record(); // subliminal

    store.advanceTransition();
    record(); // swapping

    // Verify floor has NOT swapped yet while doors seal and subliminal flashes
    for (const step of observedPhases) {
      expect(step.floor).toBe(from);
      expect(step.mounted).toBe(from);
      expect(step.doorProgress).toBe(1);
    }

    // Floor flips ONLY when advancing through `swapping` with doors completely closed
    const swapPhase = observedPhases[observedPhases.length - 1];
    expect(swapPhase.transition).toBe('swapping');
    expect(swapPhase.doorProgress).toBe(1);

    store.advanceTransition();
    record(); // opening

    store.advanceTransition();
    record(); // idle

    expect(observedPhases.map((p) => p.transition)).toEqual([
      'closing',
      'flicker',
      'subliminal',
      'swapping',
      'opening',
      'idle',
    ]);

    expect(observedPhases[4].floor).toBe(to);
    expect(observedPhases[4].mounted).toBe(to);
    expect(observedPhases[4].doorProgress).toBe(0);

    expect(observedPhases[5].floor).toBe(to);
    expect(observedPhases[5].mounted).toBe(to);
    expect(observedPhases[5].doorProgress).toBe(0);
    expect(useLabStore.getState().targetFloor).toBeNull();
  }

  it('completes L1 -> B1 and B1 -> L1 round-trips while keeping one floor mounted', () => {
    runTripAndAssert('L1', 'B1');
    runTripAndAssert('B1', 'L1');
  });
});
