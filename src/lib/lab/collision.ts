import {
  PLAYER_RADIUS,
  ROOM_BOUNDS,
  getStationsForFloor,
  type AabbCollider,
  type CylinderCollider,
  type FloorId,
  type StationId,
  type Vec2XZ,
} from './constants';

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function clampToRoom(pos: Vec2XZ, floor: FloorId, radius: number): Vec2XZ {
  const bounds = ROOM_BOUNDS[floor];
  return {
    x: clamp(pos.x, bounds.minX + radius, bounds.maxX - radius),
    z: clamp(pos.z, bounds.minZ + radius, bounds.maxZ - radius),
  };
}

function resolveCylinder(pos: Vec2XZ, col: CylinderCollider, radius: number): Vec2XZ {
  const dx = pos.x - col.x;
  const dz = pos.z - col.z;
  const minDist = col.radius + radius;
  const distSq = dx * dx + dz * dz;

  if (distSq >= minDist * minDist) {
    return pos;
  }

  if (distSq < 1e-8) {
    return { x: col.x, z: col.z + minDist };
  }

  const dist = Math.sqrt(distSq);
  const scale = minDist / dist;
  return {
    x: col.x + dx * scale,
    z: col.z + dz * scale,
  };
}

function resolveAabb(pos: Vec2XZ, box: AabbCollider, radius: number): Vec2XZ {
  const closestX = clamp(pos.x, box.minX, box.maxX);
  const closestZ = clamp(pos.z, box.minZ, box.maxZ);
  const dx = pos.x - closestX;
  const dz = pos.z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return pos;
  }

  // Player center is strictly inside the AABB: push out along nearest face.
  if (distSq < 1e-8) {
    const distLeft = pos.x - box.minX;
    const distRight = box.maxX - pos.x;
    const distBack = pos.z - box.minZ;
    const distFront = box.maxZ - pos.z;
    const minFace = Math.min(distLeft, distRight, distBack, distFront);

    if (minFace === distLeft) return { x: box.minX - radius, z: pos.z };
    if (minFace === distRight) return { x: box.maxX + radius, z: pos.z };
    if (minFace === distBack) return { x: pos.x, z: box.minZ - radius };
    return { x: pos.x, z: box.maxZ + radius };
  }

  const dist = Math.sqrt(distSq);
  const scale = radius / dist;
  return {
    x: closestX + dx * scale,
    z: closestZ + dz * scale,
  };
}

/**
 * Pure deterministic movement resolver that clamps the player inside room bounds
 * and slides cleanly around the Reactor Core cylinder and station AABBs.
 */
export function resolvePlayerMovement(
  floor: FloorId,
  currentPos: Vec2XZ,
  deltaXZ: Vec2XZ,
  radius: number = PLAYER_RADIUS,
): Vec2XZ {
  const stations = getStationsForFloor(floor);
  let next: Vec2XZ = {
    x: currentPos.x + deltaXZ.x,
    z: currentPos.z + deltaXZ.z,
  };

  // Run two projection passes so corner sliding stays accurate against walls and props.
  for (let pass = 0; pass < 2; pass++) {
    for (const station of stations) {
      const col = station.collider;
      if (col.kind === 'cylinder') {
        next = resolveCylinder(next, col, radius);
      } else {
        next = resolveAabb(next, col, radius);
      }
    }
    next = clampToRoom(next, floor, radius);
  }

  return next;
}

/**
 * Returns the nearest interactive station on `floor` whose center lies within its
 * configured `interactRadius`, or `null` when out of range.
 */
export function findNearbyStation(floor: FloorId, pos: Vec2XZ): StationId | null {
  const stations = getStationsForFloor(floor);
  let closestId: StationId | null = null;
  let closestDistSq = Infinity;

  for (const station of stations) {
    const dx = pos.x - station.position.x;
    const dz = pos.z - station.position.z;
    const distSq = dx * dx + dz * dz;
    const maxSq = station.interactRadius * station.interactRadius;
    if (distSq <= maxSq && distSq < closestDistSq) {
      closestDistSq = distSq;
      closestId = station.id;
    }
  }

  return closestId;
}
