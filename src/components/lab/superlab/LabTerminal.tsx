import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { BookWork, TrackRecordItem } from '../../../data/portfolio';
import { useLabStore } from '../../../lib/lab/store';
import { usePreferences } from '../../../lib/preferences';

export interface LabTerminalProps {
  records: TrackRecordItem[];
  books: BookWork[];
  header?: { id: string; en: string };
}

function createTerminalScreenTexture(
  records: TrackRecordItem[],
  books: BookWork[],
  locale: 'en' | 'id',
  header?: { id: string; en: string },
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#091214';
  ctx.fillRect(0, 0, 768, 512);

  // Subtle top bar
  ctx.fillStyle = '#11252B';
  ctx.fillRect(0, 0, 768, 52);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(0, 48, 768, 4);

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    header?.[locale] || (locale === 'id' ? 'TERMINAL LAB // ARSIP' : 'LAB TERMINAL // DOSSIER'),
    24,
    26,
  );

  // Summary counts
  ctx.fillStyle = '#E6F4F9';
  ctx.font = '700 30px "Chakra Petch", sans-serif';
  ctx.fillText(
    locale === 'id'
      ? `${records.length} Rekam Jejak · ${books.length} Buku`
      : `${records.length} Track Records · ${books.length} Books`,
    24,
    98,
  );

  // First 4 track record rows
  ctx.font = '600 18px "JetBrains Mono", monospace';
  records.slice(0, 4).forEach((rec, i) => {
    const y = 160 + i * 56;
    ctx.fillStyle = '#132126';
    ctx.fillRect(24, y - 16, 720, 44);
    ctx.fillStyle = '#38BDF8';
    ctx.fillText(rec.year, 40, y + 6);
    ctx.fillStyle = '#DCE8EC';
    const title = (locale === 'id' ? rec.title.id : rec.title.en).slice(0, 42);
    ctx.fillText(title, 120, y + 6);
  });

  // Published book footer strip
  if (books.length > 0) {
    ctx.fillStyle = '#38BDF8';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(
      `${locale === 'id' ? 'BUKU' : 'BOOK'}: ${books[0].title.slice(0, 44)}`,
      24,
      442,
    );
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 764, 508);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export default function LabTerminal({ records, books, header }: LabTerminalProps) {
  const { locale } = usePreferences();
  const enterStation = useLabStore((s) => s.enterStation);
  const setHoveredLabel = useLabStore((s) => s.setHoveredLabel);

  const screenTexture = useMemo(
    () => createTerminalScreenTexture(records, books, locale, header),
    [records, books, locale, header],
  );

  useEffect(() => {
    return () => {
      screenTexture?.dispose();
    };
  }, [screenTexture]);

  return (
    <group name="lab-terminal" position={[-8.1, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      {/* Main retro-industrial console pedestal (matches collider x∈[-9.2,-7.0], z∈[-1.6,1.6]) */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[2.8, 1.12, 1.35]} />
        <meshStandardMaterial color="#344047" roughness={0.46} metalness={0.68} />
      </mesh>
      {/* Front recessed steel kickplate */}
      <mesh position={[0, 0.09, 0.69]} frustumCulled={false}>
        <boxGeometry args={[2.6, 0.16, 0.04]} />
        <meshStandardMaterial color="#1F282C" roughness={0.6} metalness={0.55} />
      </mesh>

      {/* Keyboard tray */}
      <mesh position={[-0.3, 1.0, 0.56]} rotation={[0.25, 0, 0]} frustumCulled={false}>
        <boxGeometry args={[0.92, 0.08, 0.34]} />
        <meshStandardMaterial color="#232D32" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Status LED dots */}
      <mesh position={[-0.95, 1.14, 0.56]} frustumCulled={false}>
        <boxGeometry args={[0.06, 0.04, 0.06]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[-0.82, 1.14, 0.56]} frustumCulled={false}>
        <boxGeometry args={[0.06, 0.04, 0.06]} />
        <meshStandardMaterial
          color="#EEF3F5"
          emissive="#38BDF8"
          emissiveIntensity={1.2}
          toneMapped={false}
        />
      </mesh>

      {/* Main terminal monitor hood */}
      <group position={[-0.3, 1.62, -0.08]} rotation={[-0.08, 0, 0]}>
        <mesh frustumCulled={false}>
          <boxGeometry args={[1.64, 1.1, 0.58]} />
          <meshStandardMaterial color="#273238" roughness={0.44} metalness={0.7} />
        </mesh>
        <mesh
          position={[0, 0, 0.3]}
          frustumCulled={false}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
            setHoveredLabel(locale === 'id' ? 'Terminal Lab · Arsip & Buku' : 'Lab Terminal · Dossier & Books');
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
            setHoveredLabel(null);
          }}
          onClick={(e) => {
            e.stopPropagation();
            enterStation('terminal');
          }}
        >
          <planeGeometry args={[1.48, 0.96]} />
          <meshBasicMaterial
            map={screenTexture ?? undefined}
            color="#FFFFFF"
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Side bulletin panel displaying A5 book ratio placeholders */}
      <group position={[0.98, 1.66, -0.18]}>
        <mesh frustumCulled={false}>
          <boxGeometry args={[0.78, 1.06, 0.14]} />
          <meshStandardMaterial color="#4A5860" roughness={0.55} metalness={0.5} />
        </mesh>
        {/* A5 mini cover silhouettes (148:210 ratio) */}
        <mesh position={[-0.17, 0.12, 0.08]} frustumCulled={false}>
          <planeGeometry args={[0.28, 0.397]} />
          <meshStandardMaterial color="#E4E2D0" roughness={0.85} />
        </mesh>
        <mesh position={[0.17, -0.12, 0.08]} frustumCulled={false}>
          <planeGeometry args={[0.28, 0.397]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}
