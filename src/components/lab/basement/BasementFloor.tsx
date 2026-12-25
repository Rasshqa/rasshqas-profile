import { ROOM_HEIGHT } from '../../../lib/lab/constants';
import type { LabWorldData } from '../LabExperience';

export interface BasementFloorProps {
  data?: LabWorldData;
}

/**
 * Placeholder room shell for B1 - Basement (14m x 14m).
 * Wave 2 Ticket 06 replaces this module with the full brutalist Fight Club Basement
 * geometry, Rules Wall, Retro Corner (CRT TV & Radio), Contact Booth, and Elevator.
 */
export default function BasementFloor(_props: BasementFloorProps) {
  const height = ROOM_HEIGHT.B1;

  return (
    <group name="basement-floor-root">
      <color attach="background" args={['#141514']} />
      <fog attach="fog" args={['#141514', 6, 19]} />

      <ambientLight intensity={0.28} color="#d6c5a3" />
      <pointLight position={[0, 3.2, 0]} intensity={1.9} distance={13} color="#e5b869" />
      <pointLight position={[-5, 2.2, -1]} intensity={0.85} distance={7} color="#c75d6d" />

      {/* Concrete Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        frustumCulled={false}
      >
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#272926" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Ceiling */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, height, 0]}
        frustumCulled={false}
      >
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#1d1f1d" roughness={0.95} />
      </mesh>

      {/* Walls (frustumCulled={false} prevents pop-in on fast turns) */}
      <mesh position={[0, height / 2, -7]} frustumCulled={false}>
        <planeGeometry args={[14, height]} />
        <meshStandardMaterial color="#2f322e" roughness={0.92} />
      </mesh>
      <mesh position={[0, height / 2, 7]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
        <planeGeometry args={[14, height]} />
        <meshStandardMaterial color="#2b2e2a" roughness={0.92} />
      </mesh>
      <mesh position={[-7, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[14, height]} />
        <meshStandardMaterial color="#2a2d29" roughness={0.92} />
      </mesh>
      <mesh position={[7, height / 2, 0]} rotation={[0, -Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[14, height]} />
        <meshStandardMaterial color="#2a2d29" roughness={0.92} />
      </mesh>

      {/* Station stand-ins matching src/lib/lab/constants.ts */}
      {/* Industrial Elevator (-6, 6) */}
      <mesh position={[-6.05, 1.45, 6.05]} frustumCulled={false}>
        <boxGeometry args={[1.9, 2.9, 1.9]} />
        <meshStandardMaterial color="#2a2220" roughness={0.75} metalness={0.55} />
      </mesh>

      {/* Rules Wall (0, -6) */}
      <mesh position={[0, 1.8, -6.3]} frustumCulled={false}>
        <boxGeometry args={[5.4, 2.4, 0.3]} />
        <meshStandardMaterial color="#3c2f2d" roughness={0.85} />
      </mesh>

      {/* Retro Corner (5, -1) */}
      <mesh position={[5.1, 0.7, -1]} frustumCulled={false}>
        <boxGeometry args={[1.9, 1.4, 2.8]} />
        <meshStandardMaterial color="#3e3a32" roughness={0.8} />
      </mesh>

      {/* Contact Booth (-5, -1) */}
      <mesh position={[-5.1, 0.95, -1]} frustumCulled={false}>
        <boxGeometry args={[1.9, 1.9, 2.4]} />
        <meshStandardMaterial color="#422a2d" roughness={0.78} />
      </mesh>
    </group>
  );
}
