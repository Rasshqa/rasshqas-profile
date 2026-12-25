import { ROOM_HEIGHT } from '../../../lib/lab/constants';
import type { LabWorldData } from '../LabExperience';

export interface SuperlabFloorProps {
  data?: LabWorldData;
}

/**
 * Placeholder room shell for L1 - Superlab (20m x 20m).
 * Wave 2 Ticket 05 replaces this module with the full procedural Superlab geometry,
 * Reactor Core hologram, Spiral Carousel, Periodic Board, Experiment Desk, and Lab Terminal.
 */
export default function SuperlabFloor(_props: SuperlabFloorProps) {
  const height = ROOM_HEIGHT.L1;

  return (
    <group name="superlab-floor-root">
      <color attach="background" args={['#dfe7ea']} />
      <fog attach="fog" args={['#dfe7ea', 12, 28]} />

      <ambientLight intensity={0.78} color="#f1f7fa" />
      <directionalLight position={[4, 5, 6]} intensity={0.85} color="#ffffff" />
      <pointLight position={[0, 2.8, 0]} intensity={1.8} distance={10} color="#38bdf8" />

      {/* Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        frustumCulled={false}
      >
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#cfd9de" roughness={0.65} metalness={0.08} />
      </mesh>

      {/* Ceiling */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, height, 0]}
        frustumCulled={false}
      >
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#e6ecef" roughness={0.85} />
      </mesh>

      {/* Walls (frustumCulled={false} prevents pop-in on fast turns) */}
      <mesh position={[0, height / 2, -10]} frustumCulled={false}>
        <planeGeometry args={[20, height]} />
        <meshStandardMaterial color="#d9e2e6" roughness={0.78} />
      </mesh>
      <mesh position={[0, height / 2, 10]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
        <planeGeometry args={[20, height]} />
        <meshStandardMaterial color="#d9e2e6" roughness={0.78} />
      </mesh>
      <mesh position={[-10, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20, height]} />
        <meshStandardMaterial color="#d2dce0" roughness={0.78} />
      </mesh>
      <mesh position={[10, height / 2, 0]} rotation={[0, -Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20, height]} />
        <meshStandardMaterial color="#d2dce0" roughness={0.78} />
      </mesh>

      {/* Station stand-ins matching src/lib/lab/constants.ts */}
      {/* Reactor Core (0, 0) */}
      <mesh position={[0, 2.2, 0]} frustumCulled={false}>
        <cylinderGeometry args={[1.65, 1.65, 4.4, 24]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={0.45}
          transparent
          opacity={0.42}
          roughness={0.2}
          metalness={0.15}
        />
      </mesh>
      <mesh position={[0, 0.25, 0]} frustumCulled={false}>
        <cylinderGeometry args={[1.85, 1.85, 0.5, 24]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Periodic Board (0, -9) */}
      <mesh position={[0, 2.0, -9.2]} frustumCulled={false}>
        <boxGeometry args={[6.2, 2.6, 0.35]} />
        <meshStandardMaterial color="#1f2937" roughness={0.45} metalness={0.3} />
      </mesh>

      {/* Experiment Desk (8, 0) */}
      <mesh position={[8.1, 0.5, 0]} frustumCulled={false}>
        <boxGeometry args={[2.0, 1.0, 3.6]} />
        <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.4} />
      </mesh>

      {/* Lab Terminal (-8, 0) */}
      <mesh position={[-8.1, 0.9, 0]} frustumCulled={false}>
        <boxGeometry args={[1.9, 1.8, 3.0]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.5} />
      </mesh>

      {/* Industrial Elevator (-8, 8) */}
      <mesh position={[-8.25, 1.5, 8.25]} frustumCulled={false}>
        <boxGeometry args={[2.2, 3.0, 2.2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.65} />
      </mesh>
    </group>
  );
}
