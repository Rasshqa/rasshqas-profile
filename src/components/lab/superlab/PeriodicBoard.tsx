import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { UnifiedSkillRecord } from '../../../data/portfolio';
import { useLabStore } from '../../../lib/lab/store';

export interface PeriodicBoardProps {
  skills: UnifiedSkillRecord[];
}

function getCategoryAccent(categoryEn: string): string {
  const key = categoryEn.toLowerCase();
  if (key.includes('lang')) return '#22C55E';
  if (key.includes('frame') || key.includes('web') || key.includes('front')) return '#38BDF8';
  if (key.includes('mobile') || key.includes('app')) return '#A855F7';
  if (key.includes('data') || key.includes('db') || key.includes('back')) return '#EAB308';
  if (key.includes('tool') || key.includes('dev') || key.includes('cloud')) return '#F97316';
  return '#14B8A6';
}

function createPeriodicBoardTexture(skills: UnifiedSkillRecord[]): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background plate
  ctx.fillStyle = '#0E1517';
  ctx.fillRect(0, 0, 2048, 960);

  // Subtle recessed border
  ctx.strokeStyle = 'rgba(134, 158, 168, 0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 2008, 920);

  // Header bar styled like Breaking Bad elemental title
  ctx.fillStyle = '#1B3A26';
  ctx.fillRect(48, 48, 66, 66);
  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, 66, 66);
  ctx.fillStyle = '#E6FBF0';
  ctx.font = '700 32px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Sk', 81, 82);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#E7F0F3';
  ctx.font = '700 42px "Chakra Petch", sans-serif';
  ctx.fillText('PERIODIC TABLE OF STACK', 136, 82);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9FB1B8';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(`${skills.length} ELEMENTS`, 1996, 82);

  // Tile grid layout
  const cols = Math.min(8, Math.max(4, Math.ceil(Math.sqrt(skills.length * 2.2))));
  const rows = Math.max(1, Math.ceil(skills.length / cols));
  const areaX = 48;
  const areaY = 148;
  const areaW = 1952;
  const areaH = 760;
  const gap = 20;
  const tileW = (areaW - gap * (cols - 1)) / cols;
  const tileH = Math.min(230, (areaH - gap * (rows - 1)) / rows);

  skills.forEach((skill, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = areaX + col * (tileW + gap);
    const y = areaY + row * (tileH + gap);
    const accent = getCategoryAccent(skill.categoryEn);

    // Tile fill
    ctx.fillStyle = '#141E22';
    ctx.fillRect(x, y, tileW, tileH);

    // Top color accent strip
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, tileW, 8);

    // Tile border
    ctx.strokeStyle = 'rgba(220, 232, 238, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, tileW, tileH);

    // Atomic number
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#9FB1B8';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(String(skill.atomicNumber), x + 16, y + 18);

    // Level indicator ONLY when level !== null
    if (skill.level !== null) {
      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      ctx.fillText(`${skill.level}%`, x + tileW - 16, y + 18);
    }

    // Symbol
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F2F7F9';
    ctx.font = `700 ${Math.min(72, Math.floor(tileH * 0.36))}px "Chakra Petch", sans-serif`;
    ctx.fillText(skill.symbol, x + tileW / 2, y + tileH * 0.52);

    // Name
    ctx.fillStyle = '#B8CAD1';
    ctx.font = '600 21px "IBM Plex Sans", sans-serif';
    ctx.fillText(skill.name.slice(0, 16), x + tileW / 2, y + tileH - 30);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export default function PeriodicBoard({ skills }: PeriodicBoardProps) {
  const enterStation = useLabStore((s) => s.enterStation);
  const rivetsRef = useRef<THREE.InstancedMesh | null>(null);

  const boardTexture = useMemo(() => createPeriodicBoardTexture(skills), [skills]);

  useEffect(() => {
    return () => {
      boardTexture?.dispose();
    };
  }, [boardTexture]);

  useEffect(() => {
    if (!rivetsRef.current) return;
    const dummy = new THREE.Object3D();
    const positions: Array<[number, number]> = [
      [-3.05, 1.32],
      [3.05, 1.32],
      [-3.05, -1.32],
      [3.05, -1.32],
      [0, 1.32],
      [0, -1.32],
    ];
    positions.forEach(([px, py], i) => {
      dummy.position.set(px, py, 0.2);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      rivetsRef.current?.setMatrixAt(i, dummy.matrix);
    });
    rivetsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group name="periodic-board" position={[0, 2.25, -9.65]}>
      {/* Outer brushed steel cabinet */}
      <mesh frustumCulled={false}>
        <boxGeometry args={[6.4, 2.95, 0.34]} />
        <meshStandardMaterial color="#37444B" roughness={0.42} metalness={0.72} />
      </mesh>

      {/* Chemical Yellow accent hood bar */}
      <mesh position={[0, 1.56, 0.24]} frustumCulled={false}>
        <boxGeometry args={[6.5, 0.14, 0.56]} />
        <meshStandardMaterial color="#D4A017" roughness={0.48} metalness={0.32} />
      </mesh>
      {/* Cool light bar underneath hood */}
      <mesh position={[0, 1.48, 0.36]} frustumCulled={false}>
        <boxGeometry args={[5.9, 0.035, 0.08]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive="#DCFCE7"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* Instanced frame rivets */}
      <instancedMesh ref={rivetsRef} args={[undefined, undefined, 6]} frustumCulled={false}>
        <cylinderGeometry args={[0.04, 0.04, 0.06, 6]} />
        <meshStandardMaterial color="#9BAAB0" roughness={0.3} metalness={0.85} />
      </instancedMesh>

      {/* High-res interactive Periodic Board display face */}
      <mesh
        position={[0, 0, 0.18]}
        frustumCulled={false}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          enterStation('periodic');
        }}
      >
        <planeGeometry args={[6.08, 2.66]} />
        <meshBasicMaterial map={boardTexture ?? undefined} color="#FFFFFF" toneMapped={false} />
      </mesh>
    </group>
  );
}
