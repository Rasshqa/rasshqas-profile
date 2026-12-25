import { create } from 'zustand';
import type { FloorId, ItemFilter, StationId, TransitionPhase } from './constants';

export interface LabState {
  floor: FloorId;
  transition: TransitionPhase;
  targetFloor: FloorId | null;
  pointerLocked: boolean;
  isMuted: boolean;
  audioUnlocked: boolean;
  nearbyStation: StationId | null;
  activeStation: StationId | null;
  spiralFilter: ItemFilter;
  spiralPage: number;
  spiralAngle: number;
  selectedItemId: string | null;
}

export interface LabActions {
  enterStation: (station: StationId) => void;
  exitStation: () => void;
  startElevatorTransition: (target: FloorId) => void;
  advanceTransition: () => void;
  setNearbyStation: (station: StationId | null) => void;
  setSpiralFilter: (filter: ItemFilter) => void;
  setSpiralPage: (page: number) => void;
  setSpiralAngle: (angle: number) => void;
  setSelectedItemId: (id: string | null) => void;
  toggleMute: () => void;
  unlockAudio: () => void;
  setPointerLocked: (locked: boolean) => void;
  resetLab: () => void;
}

export type LabStore = LabState & LabActions;

const INITIAL_STATE: LabState = {
  floor: 'L1',
  transition: 'idle',
  targetFloor: null,
  pointerLocked: false,
  isMuted: false,
  audioUnlocked: false,
  nearbyStation: null,
  activeStation: null,
  spiralFilter: 'ALL',
  spiralPage: 1,
  spiralAngle: 0,
  selectedItemId: null,
};

export const useLabStore = create<LabStore>((set) => ({
  ...INITIAL_STATE,

  enterStation: (station) =>
    set((state) => {
      if (state.transition !== 'idle') return state;
      return {
        activeStation: station,
        pointerLocked: false,
      };
    }),

  exitStation: () =>
    set({
      activeStation: null,
      selectedItemId: null,
    }),

  startElevatorTransition: (target) =>
    set((state) => {
      if (state.transition !== 'idle' || target === state.floor) {
        return state;
      }
      return {
        transition: 'closing',
        targetFloor: target,
        activeStation: null,
        selectedItemId: null,
        pointerLocked: false,
      };
    }),

  advanceTransition: () =>
    set((state) => {
      switch (state.transition) {
        case 'idle':
          return state;
        case 'closing':
          return { transition: 'flicker' };
        case 'flicker':
          return { transition: 'subliminal' };
        case 'subliminal':
          return { transition: 'swapping' };
        case 'swapping':
          // Floor swaps strictly while hidden behind closed elevator doors
          return {
            floor: state.targetFloor ?? state.floor,
            transition: 'opening',
            nearbyStation: null,
            activeStation: null,
            selectedItemId: null,
          };
        case 'opening':
          return {
            transition: 'idle',
            targetFloor: null,
          };
      }
    }),

  setNearbyStation: (station) =>
    set((state) => (state.nearbyStation === station ? state : { nearbyStation: station })),

  setSpiralFilter: (filter) =>
    set({
      spiralFilter: filter,
      spiralPage: 1,
      spiralAngle: 0,
      selectedItemId: null,
    }),

  setSpiralPage: (page) =>
    set({
      spiralPage: Math.max(1, Math.floor(Number.isFinite(page) ? page : 1)),
      spiralAngle: 0,
      selectedItemId: null,
    }),

  setSpiralAngle: (angle) =>
    set({
      spiralAngle: Number.isFinite(angle) ? angle : 0,
    }),

  setSelectedItemId: (id) =>
    set({
      selectedItemId: id,
    }),

  toggleMute: () =>
    set((state) => ({
      isMuted: !state.isMuted,
    })),

  unlockAudio: () =>
    set((state) => (state.audioUnlocked ? state : { audioUnlocked: true })),

  setPointerLocked: (locked) =>
    set((state) => (state.pointerLocked === locked ? state : { pointerLocked: locked })),

  resetLab: () => set({ ...INITIAL_STATE }),
}));
