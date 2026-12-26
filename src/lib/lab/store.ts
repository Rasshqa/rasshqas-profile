import { create } from 'zustand';
import {
  STATION_VIEWPOINTS,
  type FloorId,
  type ItemFilter,
  type StationId,
  type TransitionPhase,
  type Vec2XZ,
} from './constants';

export interface CameraGlideTarget {
  position: Vec2XZ;
  yaw: number;
  pitch: number;
  openStation?: StationId;
}

export interface LabState {
  floor: FloorId;
  transition: TransitionPhase;
  targetFloor: FloorId | null;
  pointerLocked: boolean;
  isMuted: boolean;
  audioUnlocked: boolean;
  nearbyStation: StationId | null;
  activeStation: StationId | null;
  visitedStations: StationId[];
  glideTarget: CameraGlideTarget | null;
  hoveredLabel: string | null;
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
  markStationVisited: (station: StationId) => void;
  startGlideToStation: (station: StationId, openOnArrive?: boolean) => void;
  clearGlideTarget: () => void;
  setHoveredLabel: (label: string | null) => void;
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
  visitedStations: [],
  glideTarget: null,
  hoveredLabel: null,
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
      const visited = state.visitedStations.includes(station)
        ? state.visitedStations
        : [...state.visitedStations, station];
      return {
        activeStation: station,
        visitedStations: visited,
        glideTarget: null,
        hoveredLabel: null,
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
      const elevId: StationId = state.floor === 'L1' ? 'elevator_l1' : 'elevator_b1';
      const visited = state.visitedStations.includes(elevId)
        ? state.visitedStations
        : [...state.visitedStations, elevId];
      return {
        transition: 'closing',
        targetFloor: target,
        activeStation: null,
        selectedItemId: null,
        visitedStations: visited,
        glideTarget: null,
        hoveredLabel: null,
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

  markStationVisited: (station) =>
    set((state) =>
      state.visitedStations.includes(station)
        ? state
        : { visitedStations: [...state.visitedStations, station] },
    ),

  startGlideToStation: (station, openOnArrive = true) =>
    set((state) => {
      if (state.transition !== 'idle') return state;
      const vp = STATION_VIEWPOINTS[station];
      if (!vp) return state;
      return {
        activeStation: null,
        selectedItemId: null,
        glideTarget: {
          position: { x: vp.position.x, z: vp.position.z },
          yaw: vp.yaw,
          pitch: vp.pitch ?? 0,
          openStation: openOnArrive ? station : undefined,
        },
      };
    }),

  clearGlideTarget: () =>
    set((state) => (state.glideTarget === null ? state : { glideTarget: null })),

  setHoveredLabel: (label) =>
    set((state) => (state.hoveredLabel === label ? state : { hoveredLabel: label })),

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
