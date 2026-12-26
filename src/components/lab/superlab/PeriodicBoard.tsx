import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { UnifiedSkillRecord } from '../../../data/portfolio';
import { useLabStore } from '../../../lib/lab/store';
import { usePreferences } from '../../../lib/preferences';
import { loadReactIconImage } from '../../../lib/tech-icons';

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

function drawPeriodicBoardCanvas(
  ctx: CanvasRenderingContext2D,
  skills: UnifiedSkillRecord[],
  loadedIcons?: Map<string, HTMLImageElement | null>,
): void {
  // Background plate
  ctx.fillStyle = '#0D1417';
  ctx.fillRect(0, 0, 2048, 1024);

  // Subtle recessed border
  ctx.strokeStyle = 'rgba(134, 158, 168, 0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 2008, 984);

  // Header bar styled like Breaking Bad elemental title
  ctx.fillStyle = '#1B3A26';
  ctx.fillRect(48, 48, 68, 68);
  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, 68, 68);
  ctx.fillStyle = '#E6FBF0';
  ctx.font = '700 32px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Sk', 82, 83);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#E7F0F3';
  ctx.font = '700 42px "Chakra Petch", sans-serif';
  ctx.fillText('STACK & LANGUAGES', 138, 83);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9FB1B8';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(`${skills.length} ELEMENTS`, 1996, 83);

  // Tile grid layout
  const cols = Math.min(8, Math.max(4, Math.ceil(Math.sqrt(skills.length * 2.2))));
  const rows = Math.max(1, Math.ceil(skills.length / cols));
  const areaX = 48;
  const areaY = 152;
  const areaW = 1952;
  const areaH = 816;
  const gap = 22;
  const tileW = (areaW - gap * (cols - 1)) / cols;
  const tileH = Math.min(260, (areaH - gap * (rows - 1)) / rows);

  skills.forEach((skill, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = areaX + col * (tileW + gap);
    const y = areaY + row * (tileH + gap);
    const accent = getCategoryAccent(skill.categoryEn);

    // Tile fill
    ctx.fillStyle = '#131D22';
    ctx.fillRect(x, y, tileW, tileH);

    // Top color accent strip
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, tileW, 8);

    // Tile border
    ctx.strokeStyle = 'rgba(220, 232, 238, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, tileW, tileH);

    // Atomic number top-left
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#9FB1B8';
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillText(String(skill.atomicNumber), x + 16, y + 18);

    // Small element symbol badge (and optional level %) top-right
    ctx.textAlign = 'right';
    ctx.fillStyle = skill.level !== null ? accent : 'rgba(184, 202, 209, 0.72)';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText(
      skill.level !== null ? `${skill.symbol} · ${skill.level}%` : skill.symbol,
      x + tileW - 16,
      y + 18,
    );

    // Official react-icons vector logo centered in the tile
    const iconSize = Math.min(tileW, tileH) * 0.42;
    const iconImg = loadedIcons?.get(skill.id);
    if (iconImg) {
      ctx.drawImage(
        iconImg,
        x + tileW / 2 - iconSize / 2,
        y + tileH * 0.51 - iconSize / 2,
        iconSize,
        iconSize,
      );
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = accent;
      ctx.font = '700 44px "Chakra Petch", sans-serif';
      ctx.fillText(skill.symbol, x + tileW / 2, y + tileH * 0.51);
    }

    // Skill name at bottom
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E6F0F4';
    ctx.font = '600 21px "IBM Plex Sans", sans-serif';
    ctx.fillText(skill.name.slice(0, 18), x + tileW / 2, y + tileH - 30);
  });
}

export default function PeriodicBoard({ skills }: PeriodicBoardProps) {
  const { locale } = usePreferences();
  const enterStation = useLabStore((s) => s.enterStation);
  const setHoveredLabel = useLabStore((s) => s.setHoveredLabel);
  const rivetsRef = useRef<THREE.InstancedMesh | null>(null);

  const boardBundle = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    drawPeriodicBoardCanvas(ctx, skills);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return { canvas, ctx, texture };
  }, [skills]);

  // Hydrate official react-icons SVG logos onto the 3D board texture asynchronously
  useEffect(() => {
    if (!boardBundle) return;
    let cancelled = false;

    Promise.all(
      skills.map(async (skill) => {
        const img = await loadReactIconImage(skill.iconKey, skill.name, 128);
        return [skill.id, img] as const;
      }),
    ).then((entries) => {
      if (cancelled) return;
      const loadedMap = new Map<string, HTMLImageElement | null>(entries);
      drawPeriodicBoardCanvas(boardBundle.ctx, skills, loadedMap);
      boardBundle.texture.needsUpdate = true;
    });

    return () => {
      cancelled = true;
    };
  }, [boardBundle, skills]);

  useEffect(() => {
    return () => {
      boardBundle?.texture.dispose();
    };
  }, [boardBundle]);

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
          setHoveredLabel(locale === 'id' ? 'Papan Periodik · Klik' : 'Periodic Board · Click');
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
          setHoveredLabel(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          enterStation('periodic');
        }}
      >
        <planeGeometry args={[6.08, 2.66]} />
        <meshBasicMaterial map={boardBundle?.texture ?? undefined} color="#FFFFFF" toneMapped={false} />
      </mesh>
    </group>
  );
}
