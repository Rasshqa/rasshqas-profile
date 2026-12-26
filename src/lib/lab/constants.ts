export type FloorId = 'L1' | 'B1';

export type TransitionPhase =
  | 'idle'
  | 'closing'
  | 'flicker'
  | 'subliminal'
  | 'swapping'
  | 'opening';

export type StationId =
  | 'reactor'
  | 'periodic'
  | 'desk'
  | 'terminal'
  | 'elevator_l1'
  | 'elevator_b1'
  | 'rules'
  | 'retro'
  | 'contact'
  | 'arcade';

export type ItemFilter = 'ALL' | 'PROJECT' | 'CERTIFICATE';

export interface Vec2XZ {
  x: number;
  z: number;
}

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface AabbCollider {
  kind: 'aabb';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CylinderCollider {
  kind: 'cylinder';
  x: number;
  z: number;
  radius: number;
}

export type StationCollider = AabbCollider | CylinderCollider;

export interface LocalizedText {
  en: string;
  id: string;
}

export interface StationDefinition {
  id: StationId;
  floor: FloorId;
  position: Vec2XZ;
  interactRadius: number;
  label: LocalizedText;
  actionHint: LocalizedText;
  collider: StationCollider;
}

export const PLAYER_RADIUS = 0.45;
export const PLAYER_EYE_HEIGHT = 1.65;
export const PLAYER_WALK_SPEED = 4.6;
export const SPIRAL_BATCH_LIMIT = 16;

export const ROOM_BOUNDS: Record<FloorId, RoomBounds> = {
  L1: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  B1: { minX: -7, maxX: 7, minZ: -7, maxZ: 7 },
};

export const ROOM_HEIGHT: Record<FloorId, number> = {
  L1: 5.5,
  B1: 4.0,
};

/**
 * Initial player spawn points and yaw angles (radians).
 * Three.js Y-up camera with Euler (0, yaw, 0, 'YXZ') looks along (-sin(yaw), 0, -cos(yaw)).
 */
export const SPAWN_POINTS: Record<FloorId, { position: Vec2XZ; yaw: number }> = {
  // Spawn at (0, 7.2) facing Reactor Core at (0, 0) -> forward (0, -1) -> yaw = 0
  L1: {
    position: { x: 0, z: 7.2 },
    yaw: 0,
  },
  // Spawn at (-4.2, 5.2) facing room center (0, 0) -> forward (4.2, -5.2)
  B1: {
    position: { x: -4.2, z: 5.2 },
    yaw: Math.atan2(-4.2, 5.2),
  },
};

export const FLOOR_META: Record<
  FloorId,
  { code: FloorId; badge: string; name: LocalizedText }
> = {
  L1: {
    code: 'L1',
    badge: 'L1 - SUPERLAB',
    name: { en: 'Superlab', id: 'Superlab' },
  },
  B1: {
    code: 'B1',
    badge: 'B1 - BASEMENT',
    name: { en: 'Basement', id: 'Basement' },
  },
};

export const TRANSITION_TIMINGS_MS: Record<Exclude<TransitionPhase, 'idle'>, number> = {
  closing: 520,
  flicker: 420,
  subliminal: 55,
  swapping: 160,
  opening: 560,
};

export const STATIONS: readonly StationDefinition[] = [
  // L1 - Superlab (20m x 20m)
  {
    id: 'reactor',
    floor: 'L1',
    position: { x: 0, z: 0 },
    interactRadius: 3.4,
    label: { en: 'Reactor Core', id: 'Inti Reaktor' },
    actionHint: { en: 'Enter Focus Mode', id: 'Masuk Mode Fokus' },
    collider: { kind: 'cylinder', x: 0, z: 0, radius: 1.85 },
  },
  {
    id: 'periodic',
    floor: 'L1',
    position: { x: 0, z: -9 },
    interactRadius: 2.9,
    label: { en: 'Periodic Board', id: 'Papan Periodik' },
    actionHint: { en: 'Inspect skills', id: 'Lihat keahlian' },
    collider: { kind: 'aabb', minX: -3.2, maxX: 3.2, minZ: -10.0, maxZ: -8.3 },
  },
  {
    id: 'desk',
    floor: 'L1',
    position: { x: 8, z: 0 },
    interactRadius: 2.8,
    label: { en: 'Experiment Desk', id: 'Meja Eksperimen' },
    actionHint: { en: 'Inspect featured work', id: 'Lihat karya unggulan' },
    collider: { kind: 'aabb', minX: 7.0, maxX: 9.2, minZ: -1.9, maxZ: 1.9 },
  },
  {
    id: 'terminal',
    floor: 'L1',
    position: { x: -8, z: 0 },
    interactRadius: 2.8,
    label: { en: 'Lab Terminal', id: 'Terminal Lab' },
    actionHint: { en: 'Read dossier & books', id: 'Baca rekam jejak & buku' },
    collider: { kind: 'aabb', minX: -9.2, maxX: -7.0, minZ: -1.6, maxZ: 1.6 },
  },
  {
    id: 'elevator_l1',
    floor: 'L1',
    position: { x: -8, z: 8 },
    interactRadius: 2.6,
    label: { en: 'Industrial Elevator', id: 'Lift Industri' },
    actionHint: { en: 'Go to B1 - Basement', id: 'Turun ke B1 - Basement' },
    collider: { kind: 'aabb', minX: -9.4, maxX: -7.1, minZ: 7.1, maxZ: 9.4 },
  },

  // B1 - Basement (14m x 14m)
  {
    id: 'elevator_b1',
    floor: 'B1',
    position: { x: -6, z: 6 },
    interactRadius: 2.4,
    label: { en: 'Industrial Elevator', id: 'Lift Industri' },
    actionHint: { en: 'Return to L1 - Superlab', id: 'Naik ke L1 - Superlab' },
    collider: { kind: 'aabb', minX: -7.0, maxX: -5.1, minZ: 5.1, maxZ: 7.0 },
  },
  {
    id: 'rules',
    floor: 'B1',
    position: { x: 0, z: -6 },
    interactRadius: 2.6,
    label: { en: 'Rules Wall', id: 'Dinding Aturan' },
    actionHint: { en: 'Read bio & rules', id: 'Baca bio & aturan' },
    collider: { kind: 'aabb', minX: -2.8, maxX: 2.8, minZ: -7.0, maxZ: -5.5 },
  },
  {
    id: 'retro',
    floor: 'B1',
    position: { x: 5, z: -1 },
    interactRadius: 2.6,
    label: { en: 'Retro Corner', id: 'Sudut Retro' },
    actionHint: { en: 'Inspect hobbies & media', id: 'Lihat hobi & media' },
    collider: { kind: 'aabb', minX: 4.1, maxX: 6.2, minZ: -2.5, maxZ: 0.5 },
  },
  {
    id: 'contact',
    floor: 'B1',
    position: { x: -5, z: -1 },
    interactRadius: 2.6,
    label: { en: 'Contact Booth', id: 'Bilik Kontak' },
    actionHint: { en: 'Links, brief & guestbook', id: 'Tautan, brief & buku tamu' },
    collider: { kind: 'aabb', minX: -6.2, maxX: -4.1, minZ: -2.3, maxZ: 0.3 },
  },
  {
    id: 'arcade',
    floor: 'B1',
    position: { x: 4.9, z: 5.5 },
    interactRadius: 2.3,
    label: { en: 'Arcade Cabinet', id: 'Mesin Arkade' },
    actionHint: { en: 'Play Soap Breaker', id: 'Main Soap Breaker' },
    collider: { kind: 'aabb', minX: 4.3, maxX: 5.6, minZ: 4.9, maxZ: 6.2 },
  },
];

/**
 * Target camera pose when clicking a station in the Discovery Checklist
 * (Silencio Supermarket style smooth autopilot glide).
 */
export const STATION_VIEWPOINTS: Record<
  StationId,
  { position: Vec2XZ; yaw: number; pitch?: number }
> = {
  // L1 - Superlab
  reactor: { position: { x: 0, z: 5.15 }, yaw: 0, pitch: 0.04 },
  periodic: { position: { x: 0, z: -5.35 }, yaw: 0, pitch: 0.06 },
  desk: { position: { x: 5.05, z: 0 }, yaw: -Math.PI / 2, pitch: -0.05 },
  terminal: { position: { x: -5.05, z: 0 }, yaw: Math.PI / 2, pitch: -0.02 },
  elevator_l1: { position: { x: -5.85, z: 5.85 }, yaw: Math.PI / 4, pitch: 0.02 },

  // B1 - Basement
  elevator_b1: { position: { x: -4.75, z: 3.35 }, yaw: Math.atan2(1.3, -1.75), pitch: 0.02 },
  rules: { position: { x: 0, z: -3.15 }, yaw: 0, pitch: 0.05 },
  retro: { position: { x: 2.55, z: -1.0 }, yaw: -Math.PI / 2, pitch: -0.04 },
  contact: { position: { x: -2.65, z: -1.0 }, yaw: Math.PI / 2, pitch: -0.02 },
  arcade: { position: { x: 2.65, z: 3.35 }, yaw: Math.atan2(-2.25, -2.15), pitch: 0.0 },
};

export const STATIONS_BY_ID: Record<StationId, StationDefinition> = STATIONS.reduce(
  (acc, station) => {
    acc[station.id] = station;
    return acc;
  },
  {} as Record<StationId, StationDefinition>,
);

export function getStationsForFloor(floor: FloorId): StationDefinition[] {
  return STATIONS.filter((station) => station.floor === floor);
}
