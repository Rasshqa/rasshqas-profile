import { beforeEach, describe, expect, it } from 'vitest';
import { useLabStore } from '../src/lib/lab/store';

describe('useLabStore', () => {
  beforeEach(() => {
    useLabStore.getState().resetLab();
  });

  it('starts on L1 in idle state with default audio and spiral state', () => {
    const state = useLabStore.getState();
    expect(state.floor).toBe('L1');
    expect(state.transition).toBe('idle');
    expect(state.targetFloor).toBeNull();
    expect(state.pointerLocked).toBe(false);
    expect(state.isMuted).toBe(false);
    expect(state.audioUnlocked).toBe(false);
    expect(state.nearbyStation).toBeNull();
    expect(state.activeStation).toBeNull();
    expect(state.spiralFilter).toBe('ALL');
    expect(state.spiralPage).toBe(1);
    expect(state.spiralAngle).toBe(0);
    expect(state.selectedItemId).toBeNull();
  });

  it('runs full elevator sequence and swaps floor strictly when advancing through swapping', () => {
    const store = useLabStore.getState();
    store.setNearbyStation('elevator_l1');
    store.enterStation('reactor');
    store.setPointerLocked(true);
    store.setSelectedItemId('item-1');

    store.startElevatorTransition('B1');

    let state = useLabStore.getState();
    expect(state.transition).toBe('closing');
    expect(state.targetFloor).toBe('B1');
    expect(state.floor).toBe('L1');
    expect(state.activeStation).toBeNull();
    expect(state.selectedItemId).toBeNull();
    expect(state.pointerLocked).toBe(false);

    // closing -> flicker (floor must remain L1)
    store.advanceTransition();
    state = useLabStore.getState();
    expect(state.transition).toBe('flicker');
    expect(state.floor).toBe('L1');

    // flicker -> subliminal (floor must remain L1)
    store.advanceTransition();
    state = useLabStore.getState();
    expect(state.transition).toBe('subliminal');
    expect(state.floor).toBe('L1');

    // subliminal -> swapping (floor must STILL remain L1 until swapping advances)
    store.advanceTransition();
    state = useLabStore.getState();
    expect(state.transition).toBe('swapping');
    expect(state.floor).toBe('L1');

    // swapping -> opening (floor flips strictly here!)
    store.advanceTransition();
    state = useLabStore.getState();
    expect(state.transition).toBe('opening');
    expect(state.floor).toBe('B1');
    expect(state.nearbyStation).toBeNull();
    expect(state.activeStation).toBeNull();

    // opening -> idle (clears targetFloor)
    store.advanceTransition();
    state = useLabStore.getState();
    expect(state.transition).toBe('idle');
    expect(state.floor).toBe('B1');
    expect(state.targetFloor).toBeNull();
  });

  it('supports returning from B1 to L1 and ignores invalid elevator calls', () => {
    const store = useLabStore.getState();

    // Targeting current floor is a no-op
    store.startElevatorTransition('L1');
    expect(useLabStore.getState().transition).toBe('idle');

    // Advancing while idle is a no-op
    store.advanceTransition();
    expect(useLabStore.getState().transition).toBe('idle');

    // Complete L1 -> B1
    store.startElevatorTransition('B1');
    store.advanceTransition(); // flicker
    store.startElevatorTransition('L1'); // ignored mid-transition
    expect(useLabStore.getState().targetFloor).toBe('B1');
    store.advanceTransition(); // subliminal
    store.advanceTransition(); // swapping
    store.advanceTransition(); // opening (B1)
    store.advanceTransition(); // idle (B1)
    expect(useLabStore.getState().floor).toBe('B1');

    // Return B1 -> L1
    store.startElevatorTransition('L1');
    store.advanceTransition(); // flicker
    store.advanceTransition(); // subliminal
    store.advanceTransition(); // swapping
    store.advanceTransition(); // opening (L1)
    store.advanceTransition(); // idle (L1)
    expect(useLabStore.getState().floor).toBe('L1');
  });

  it('locks and unlocks stations cleanly and clears pointer lock & selectedItemId', () => {
    const store = useLabStore.getState();
    store.setPointerLocked(true);
    store.enterStation('reactor');

    expect(useLabStore.getState().activeStation).toBe('reactor');
    expect(useLabStore.getState().pointerLocked).toBe(false);

    store.setSelectedItemId('proj-42');
    expect(useLabStore.getState().selectedItemId).toBe('proj-42');

    store.exitStation();
    expect(useLabStore.getState().activeStation).toBeNull();
    expect(useLabStore.getState().selectedItemId).toBeNull();

    // Cannot enter station during elevator transition
    store.startElevatorTransition('B1');
    store.enterStation('periodic');
    expect(useLabStore.getState().activeStation).toBeNull();
  });

  it('resets spiralPage to 1, angle to 0, and selectedItemId when filter changes', () => {
    const store = useLabStore.getState();
    store.setSpiralPage(3);
    store.setSpiralAngle(1.75);
    store.setSelectedItemId('cert-9');

    store.setSpiralFilter('CERTIFICATE');

    const state = useLabStore.getState();
    expect(state.spiralFilter).toBe('CERTIFICATE');
    expect(state.spiralPage).toBe(1);
    expect(state.spiralAngle).toBe(0);
    expect(state.selectedItemId).toBeNull();

    // Clamps page >= 1
    store.setSpiralPage(0);
    expect(useLabStore.getState().spiralPage).toBe(1);
    store.setSpiralPage(-4);
    expect(useLabStore.getState().spiralPage).toBe(1);
  });

  it('toggles mute and unlocks audio cleanly', () => {
    const store = useLabStore.getState();
    expect(useLabStore.getState().isMuted).toBe(false);
    expect(useLabStore.getState().audioUnlocked).toBe(false);

    store.toggleMute();
    expect(useLabStore.getState().isMuted).toBe(true);

    store.toggleMute();
    expect(useLabStore.getState().isMuted).toBe(false);

    store.unlockAudio();
    expect(useLabStore.getState().audioUnlocked).toBe(true);
  });
});
