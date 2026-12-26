import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BookWork } from '../data/portfolio';

export interface DossierBooks3DProps {
  books: BookWork[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  scrollProgressRef: MutableRefObject<number>;
  availableCovers?: Record<string, boolean>;
}

const BOOK_W = 1.48;
const BOOK_H = 2.1;
const BOOK_D = 0.24;
const COVER_T = 0.028;

function createFallbackBookCoverTexture(book: BookWork, index: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 726;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isPrimary = index % 2 === 0;
  const bg = isPrimary ? '#0B0D0C' : '#DFDEC9';
  const fg = isPrimary ? '#E4E2D0' : '#0E100F';
  const muted = isPrimary ? '#A4ACA9' : '#3D4648';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 726);

  // Exact single-hue #B3192B spine band + top/bottom registration rule
  ctx.fillStyle = '#B3192B';
  ctx.fillRect(0, 0, 32, 726);
  ctx.fillRect(56, 68, 408, 8);
  ctx.fillRect(56, 646, 408, 4);

  // Minimal outer frame
  ctx.strokeStyle = isPrimary ? 'rgba(228, 226, 208, 0.28)' : 'rgba(14, 16, 15, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 44, 408, 636);

  ctx.fillStyle = '#B3192B';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`0${index + 1} // ${book.year}`, 78, 122);

  // Word-wrapped book title
  ctx.fillStyle = fg;
  ctx.font = '700 50px "Chakra Petch", sans-serif';
  const words = book.title.toUpperCase().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width <= 360) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, 5).forEach((text, i) => {
    ctx.fillText(text, 78, 260 + i * 58);
  });

  ctx.fillStyle = muted;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(book.program.toUpperCase().slice(0, 28), 78, 594);
  ctx.fillText('ISO A5  //  148 x 210 MM', 78, 626);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface BookMeshProps {
  book: BookWork;
  index: number;
  xPos: number;
  isSelected: boolean;
  onSelect: () => void;
  hasCoverImage: boolean;
}

function PhysicalBookA5({
  book,
  index,
  xPos,
  isSelected,
  onSelect,
  hasCoverImage,
}: BookMeshProps) {
  const rootRef = useRef<THREE.Group | null>(null);
  const frontCoverPivotRef = useRef<THREE.Group | null>(null);
  const [hovered, setHovered] = useState(false);

  const fallbackTex = useMemo(() => createFallbackBookCoverTexture(book, index), [book, index]);
  const [loadedCover, setLoadedCover] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!hasCoverImage || !book.coverUrl) {
      setLoadedCover(null);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      book.coverUrl,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        setLoadedCover(tex);
      },
      undefined,
      () => {
        if (!cancelled) setLoadedCover(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [book.coverUrl, hasCoverImage]);

  useEffect(() => {
    return () => {
      fallbackTex?.dispose();
    };
  }, [fallbackTex]);

  useEffect(() => {
    return () => {
      loadedCover?.dispose();
    };
  }, [loadedCover]);

  const activeTex = loadedCover ?? fallbackTex;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-8.5 * dt);

    if (rootRef.current) {
      const targetZ = isSelected ? 0.55 : hovered ? 0.24 : 0;
      const targetY = isSelected ? 0.14 : hovered ? 0.06 : 0;
      const targetRotY = isSelected ? -0.18 : hovered ? -0.1 : index === 0 ? 0.22 : -0.22;
      const targetRotX = isSelected ? -0.06 : hovered ? -0.04 : 0;

      rootRef.current.position.z += (targetZ - rootRef.current.position.z) * k;
      rootRef.current.position.y += (targetY - rootRef.current.position.y) * k;
      rootRef.current.rotation.y += (targetRotY - rootRef.current.rotation.y) * k;
      rootRef.current.rotation.x += (targetRotX - rootRef.current.rotation.x) * k;
    }

    if (frontCoverPivotRef.current) {
      const targetOpen = isSelected ? -0.32 : hovered ? -0.16 : 0;
      frontCoverPivotRef.current.rotation.y +=
        (targetOpen - frontCoverPivotRef.current.rotation.y) * k;
    }
  });

  const spineColor = index % 2 === 0 ? '#141819' : '#c6c5ac';

  return (
    <group
      ref={rootRef}
      position={[xPos, 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Back cover board */}
      <mesh position={[0, 0, -BOOK_D / 2 + COVER_T / 2]} castShadow receiveShadow>
        <boxGeometry args={[BOOK_W, BOOK_H, COVER_T]} />
        <meshStandardMaterial color={spineColor} roughness={0.62} metalness={0.08} />
      </mesh>

      {/* Cream ISO A5 paper block */}
      <mesh position={[0.02, 0, 0]} receiveShadow>
        <boxGeometry args={[BOOK_W - 0.06, BOOK_H - 0.08, BOOK_D - COVER_T * 2]} />
        <meshStandardMaterial color="#E4E2D0" roughness={0.92} metalness={0.02} />
      </mesh>

      {/* Spine board with exact #B3192B band */}
      <mesh position={[-BOOK_W / 2 + COVER_T / 2, 0, 0]} castShadow>
        <boxGeometry args={[COVER_T, BOOK_H, BOOK_D]} />
        <meshStandardMaterial color="#B3192B" roughness={0.55} metalness={0.12} />
      </mesh>

      {/* Hinged front cover pivoted along spine edge */}
      <group ref={frontCoverPivotRef} position={[-BOOK_W / 2, 0, BOOK_D / 2 - COVER_T / 2]}>
        <mesh position={[BOOK_W / 2, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[BOOK_W, BOOK_H, COVER_T]} />
          <meshStandardMaterial color={spineColor} roughness={0.48} metalness={0.1} />
        </mesh>
        <mesh position={[BOOK_W / 2, 0, COVER_T / 2 + 0.002]}>
          <planeGeometry args={[BOOK_W - 0.02, BOOK_H - 0.02]} />
          <meshStandardMaterial
            map={activeTex ?? undefined}
            color="#FFFFFF"
            roughness={0.42}
            metalness={0.06}
          />
        </mesh>
      </group>
    </group>
  );
}

function ShelfRig({
  books,
  selectedIndex,
  onSelectIndex,
  scrollProgressRef,
  availableCovers = {},
}: DossierBooks3DProps) {
  const shelfRef = useRef<THREE.Group | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  useFrame((_, rawDelta) => {
    if (!shelfRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const k = 1 - Math.exp(-6.0 * dt);
    const p = reducedMotionRef.current ? 0.5 : scrollProgressRef.current;
    const centered = (p - 0.5) * 2; // -1..1

    const targetRotX = 0.08 + centered * 0.1;
    const targetRotY = centered * 0.16;
    const targetY = -centered * 0.12;

    shelfRef.current.rotation.x += (targetRotX - shelfRef.current.rotation.x) * k;
    shelfRef.current.rotation.y += (targetRotY - shelfRef.current.rotation.y) * k;
    shelfRef.current.position.y += (targetY - shelfRef.current.position.y) * k;
  });

  const spacing = 1.98;
  const startX = -((books.length - 1) * spacing) / 2;

  return (
    <group ref={shelfRef}>
      {books.map((book, idx) => {
        const hasCoverImage = Boolean(
          book.coverUrl && (availableCovers[book.title] || book.coverUrl.startsWith('http')),
        );
        return (
          <PhysicalBookA5
            key={`${book.title}-${book.year}`}
            book={book}
            index={idx}
            xPos={startX + idx * spacing}
            isSelected={idx === selectedIndex}
            onSelect={() => onSelectIndex(idx)}
            hasCoverImage={hasCoverImage}
          />
        );
      })}
    </group>
  );
}

export default function DossierBooks3D(props: DossierBooks3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '180px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="closure-frame relative h-[320px] w-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)] sm:h-[360px]"
    >
      {mounted ? (
        <Canvas
          frameloop={inView ? 'always' : 'never'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.25, 4.95], fov: 36 }}
          gl={{ alpha: true, antialias: true }}
        >
          <ambientLight intensity={1.35} />
          <directionalLight position={[4, 6, 5]} intensity={1.75} color="#f5f3e6" />
          <directionalLight position={[-4, 2, -2]} intensity={0.65} color="#b3192b" />
          <ShelfRig {...props} />
        </Canvas>
      ) : (
        <div role="status" className="flex h-full w-full items-center justify-center p-6">
          <div className="flex gap-6">
            <div className="skeleton-block aspect-[148/210] w-28" />
            <div className="skeleton-block aspect-[148/210] w-28" />
          </div>
        </div>
      )}
    </div>
  );
}
