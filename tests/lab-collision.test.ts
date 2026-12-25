import { describe, expect, it } from 'vitest';
import {
  PLAYER_RADIUS,
  ROOM_BOUNDS,
  STATIONS_BY_ID,
} from '../src/lib/lab/constants';
import { findNearbyStation, resolvePlayerMovement } from '../src/lib/lab/collision';

describe('lab collision and proximity math', () => {
  it('clamps player inside L1 20m x 20m walls accounting for player radius', () => {
    const maxCoord = ROOM_BOUNDS.L1.maxX - PLAYER_RADIUS;
    const minCoord = ROOM_BOUNDS.L1.minX + PLAYER_RADIUS;

    const east = resolvePlayerMovement('L1', { x: 9.2, z: 5 }, { x: 5, z: 0 });
    expect(east.x).toBeCloseTo(maxCoord, 5);
    expect(east.z).toBeCloseTo(5, 5);

    const west = resolvePlayerMovement('L1', { x: -9.2, z: 5 }, { x: -5, z: 0 });
    expect(west.x).toBeCloseTo(minCoord, 5);

    const south = resolvePlayerMovement('L1', { x: 4, z: 9.1 }, { x: 0, z: 5 });
    expect(south.z).toBeCloseTo(maxCoord, 5);

    const north = resolvePlayerMovement('L1', { x: 5, z: -9.2 }, { x: 0, z: -5 });
    expect(north.z).toBeCloseTo(minCoord, 5);
  });

  it('clamps player inside B1 14m x 14m walls accounting for player radius', () => {
    const maxCoord = ROOM_BOUNDS.B1.maxX - PLAYER_RADIUS;
    const minCoord = ROOM_BOUNDS.B1.minX + PLAYER_RADIUS;

    const east = resolvePlayerMovement('B1', { x: 6.2, z: 4 }, { x: 3, z: 0 });
    expect(east.x).toBeCloseTo(maxCoord, 5);

    const west = resolvePlayerMovement('B1', { x: -6.2, z: 3 }, { x: -3, z: 0 });
    expect(west.x).toBeCloseTo(minCoord, 5);

    const south = resolvePlayerMovement('B1', { x: 2, z: 6.1 }, { x: 0, z: 3 });
    expect(south.z).toBeCloseTo(maxCoord, 5);

    const north = resolvePlayerMovement('B1', { x: 4, z: -6.2 }, { x: 0, z: -3 });
    expect(north.z).toBeCloseTo(minCoord, 5);
  });

  it('blocks penetration into the Reactor Core cylinder and slides around it', () => {
    const reactor = STATIONS_BY_ID.reactor.collider;
    if (reactor.kind !== 'cylinder') {
      throw new Error('Expected reactor collider to be a cylinder');
    }
    const minAllowedDist = reactor.radius + PLAYER_RADIUS;

    // Straight walk toward center stops outside radius + player radius
    const blocked = resolvePlayerMovement('L1', { x: 0, z: 3.0 }, { x: 0, z: -2.0 });
    expect(Math.hypot(blocked.x, blocked.z)).toBeGreaterThanOrEqual(minAllowedDist - 1e-5);
    expect(blocked.x).toBeCloseTo(0, 5);
    expect(blocked.z).toBeCloseTo(minAllowedDist, 5);

    // Diagonal walk slides tangentially around the cylinder
    const slid = resolvePlayerMovement('L1', { x: 1.0, z: 2.3 }, { x: 0.4, z: -0.9 });
    expect(Math.hypot(slid.x, slid.z)).toBeGreaterThanOrEqual(minAllowedDist - 1e-5);
    expect(slid.x).toBeGreaterThan(1.0);

    // Exact center edge case resolves safely outside cylinder
    const ejected = resolvePlayerMovement('L1', { x: 0, z: 0 }, { x: 0, z: 0 });
    expect(Math.hypot(ejected.x, ejected.z)).toBeCloseTo(minAllowedDist, 5);
  });

  it('blocks penetration into L1 and B1 station AABB colliders', () => {
    // Periodic Board (L1) AABB: x[-3.2, 3.2], z[-10, -8.3]
    const periodicHit = resolvePlayerMovement('L1', { x: 0, z: -7.5 }, { x: 0, z: -1.5 });
    expect(periodicHit.z).toBeGreaterThanOrEqual(-8.3 + PLAYER_RADIUS - 1e-5);

    // Experiment Desk (L1) AABB: x[7.0, 9.2], z[-1.9, 1.9]
    const deskHit = resolvePlayerMovement('L1', { x: 6.2, z: 0 }, { x: 1.5, z: 0 });
    expect(deskHit.x).toBeLessThanOrEqual(7.0 - PLAYER_RADIUS + 1e-5);

    // Rules Wall (B1) AABB: x[-2.8, 2.8], z[-7.0, -5.5]
    const rulesHit = resolvePlayerMovement('B1', { x: 0, z: -4.8 }, { x: 0, z: -1.2 });
    expect(rulesHit.z).toBeGreaterThanOrEqual(-5.5 + PLAYER_RADIUS - 1e-5);

    // Contact Booth (B1) AABB: x[-6.2, -4.1], z[-2.3, 0.3]
    const contactHit = resolvePlayerMovement('B1', { x: -3.4, z: -1 }, { x: -1.2, z: 0 });
    expect(contactHit.x).toBeGreaterThanOrEqual(-4.1 + PLAYER_RADIUS - 1e-5);
  });

  it('finds nearby stations accurately per floor and returns null when far away', () => {
    expect(findNearbyStation('L1', { x: 0, z: 2.8 })).toBe('reactor');
    expect(findNearbyStation('L1', { x: 0, z: -7.0 })).toBe('periodic');
    expect(findNearbyStation('L1', { x: 6.1, z: 0 })).toBe('desk');
    expect(findNearbyStation('L1', { x: -6.1, z: 0 })).toBe('terminal');
    expect(findNearbyStation('L1', { x: -6.5, z: 6.8 })).toBe('elevator_l1');
    expect(findNearbyStation('L1', { x: 0, z: 7.2 })).toBeNull();

    expect(findNearbyStation('B1', { x: -4.2, z: 5.2 })).toBe('elevator_b1');
    expect(findNearbyStation('B1', { x: 0, z: -4.5 })).toBe('rules');
    expect(findNearbyStation('B1', { x: 3.3, z: -1 })).toBe('retro');
    expect(findNearbyStation('B1', { x: -3.3, z: -1 })).toBe('contact');
    expect(findNearbyStation('B1', { x: 0, z: 3.0 })).toBeNull();
  });
});
