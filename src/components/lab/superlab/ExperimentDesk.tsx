import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { PortfolioItemRecord } from '../../../data/portfolio';
import { useLabStore } from '../../../lib/lab/store';
import { usePreferences } from '../../../lib/preferences';
import { createProceduralPosterTexture } from './PosterTexture';
import { getFeaturedProjects } from './spiralData';

export interface ExperimentDeskProps {
  items: PortfolioItemRecord[];
}

export default function ExperimentDesk({ items }: ExperimentDeskProps) {
  const { locale } = usePreferences();
  const enterStation = useLabStore((s) => s.enterStation);
  const setSelectedItemId = useLabStore((s) => s.setSelectedItemId);
  const setHoveredLabel = useLabStore((s) => s.setHoveredLabel);

  const featured = useMemo(() => getFeaturedProjects(items, 4), [items]);

  const screenTextures = useMemo(() => {
    return featured.map((item) => createProceduralPosterTexture(item, locale));
  }, [featured, locale]);

  useEffect(() => {
    return () => {
      for (const tex of screenTextures) {
        tex?.dispose();
      }
    };
  }, [screenTextures]);

  // Monitor slots along the Z-axis of the desk facing -X (toward room center).
  const slotPositions = useMemo(() => {
    const count = Math.max(1, featured.length);
    const span = count === 1 ? 0 : Math.min(2.65, (count - 1) * 0.88);
    return featured.map((_, idx) => {
      const z = count === 1 ? 0 : -span / 2 + (idx / (count - 1)) * span;
      const yaw = -Math.PI / 2 + (idx - (count - 1) / 2) * -0.06;
      return { z, yaw };
    });
  }, [featured]);

  return (
    <group name="experiment-desk" position={[8.1, 0, 0]}>
      {/* Main brushed steel tabletop (matches collider x∈[7.0,9.2], z∈[-1.9,1.9]) */}
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[1.65, 0.1, 3.6]} />
        <meshStandardMaterial color="#4D5C64" roughness={0.38} metalness={0.74} />
      </mesh>
      {/* Chemical Yellow safety front trim */}
      <mesh position={[-0.84, 0.9, 0]} frustumCulled={false}>
        <boxGeometry args={[0.04, 0.08, 3.6]} />
        <meshStandardMaterial color="#D4A017" roughness={0.5} metalness={0.25} />
      </mesh>
      {/* Lower shelf */}
      <mesh position={[0.06, 0.34, 0]} frustumCulled={false}>
        <boxGeometry args={[1.38, 0.06, 3.2]} />
        <meshStandardMaterial color="#344047" roughness={0.5} metalness={0.65} />
      </mesh>

      {/* Four tubular steel legs */}
      {(
        [
          [-0.68, -1.62],
          [-0.68, 1.62],
          [0.68, -1.62],
          [0.68, 1.62],
        ] as Array<[number, number]>
      ).map(([lx, lz]) => (
        <mesh key={`leg-${lx}-${lz}`} position={[lx, 0.45, lz]} frustumCulled={false}>
          <boxGeometry args={[0.09, 0.9, 0.09]} />
          <meshStandardMaterial color="#273238" roughness={0.45} metalness={0.75} />
        </mesh>
      ))}

      {/* Low-poly glass lab flask prop on desk corner */}
      <group position={[-0.36, 0.95, 1.48]}>
        <mesh position={[0, 0.12, 0]} frustumCulled={false}>
          <cylinderGeometry args={[0.04, 0.1, 0.24, 12]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.45}
            transparent
            opacity={0.72}
            roughness={0.18}
          />
        </mesh>
      </group>

      {/* Featured PROJECT monitors */}
      {featured.map((item, idx) => {
        const slot = slotPositions[idx];
        const tex = screenTextures[idx];
        return (
          <group
            key={item.id}
            position={[0.15, 0.95, slot.z]}
            rotation={[0, slot.yaw, 0]}
          >
            {/* Stand base */}
            <mesh position={[0, 0.02, 0]} frustumCulled={false}>
              <boxGeometry args={[0.24, 0.04, 0.22]} />
              <meshStandardMaterial color="#273238" roughness={0.45} metalness={0.8} />
            </mesh>
            {/* Stand neck */}
            <mesh position={[0, 0.18, -0.04]} frustumCulled={false}>
              <boxGeometry args={[0.06, 0.3, 0.06]} />
              <meshStandardMaterial color="#37444B" roughness={0.45} metalness={0.8} />
            </mesh>
            {/* Angled monitor chassis */}
            <group position={[0, 0.42, 0.02]} rotation={[-0.14, 0, 0]}>
              <mesh frustumCulled={false}>
                <boxGeometry args={[0.78, 0.5, 0.06]} />
                <meshStandardMaterial color="#1E292E" roughness={0.4} metalness={0.72} />
              </mesh>
              <mesh
                position={[0, 0, 0.036]}
                frustumCulled={false}
                onPointerOver={() => {
                  document.body.style.cursor = 'pointer';
                  setHoveredLabel(locale === 'id' ? item.titleId : item.titleEn);
                }}
                onPointerOut={() => {
                  document.body.style.cursor = '';
                  setHoveredLabel(null);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  enterStation('desk');
                  setSelectedItemId(item.id);
                }}
              >
                <planeGeometry args={[0.72, 0.44]} />
                <meshBasicMaterial map={tex ?? undefined} color="#FFFFFF" toneMapped={false} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
