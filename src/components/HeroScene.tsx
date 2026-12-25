import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ProfileData } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import { triggerLabGateway } from './LabGateways';
import { GitHubIcon, InstagramIcon, LinkedInIcon, MailIcon } from './SocialIcons';

interface HeroSceneProps {
  profile: ProfileData;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexDefault;
  uniform sampler2D uTexMask;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 aspect = vec2(1.0, 1.46);
    vec2 diff = (vUv - uMouse) * aspect;
    float dist = length(diff);

    float wave =
      sin(vUv.x * 18.0 + uTime * 3.4) * 0.018 +
      cos(vUv.y * 16.0 - uTime * 2.8) * 0.018;

    float radius = 0.48 * uHover;
    float edge = smoothstep(radius + 0.04, radius - 0.04, dist + wave * uHover);

    vec4 baseCol = texture2D(uTexDefault, vUv);
    vec4 maskCol = texture2D(uTexMask, vUv);
    vec3 mixed = mix(baseCol.rgb, maskCol.rgb, edge);

    gl_FragColor = vec4(min(mixed * 1.12, vec3(1.0)), 1.0);
    #include <colorspace_fragment>
  }
`;

function createStrapTexture(symbol: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b0d0c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#8a1c2b';
  ctx.fillRect(0, 0, canvas.width, 14);
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);

  ctx.fillStyle = '#e4e2d0';
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`RASHQA  //  ${symbol}  //  FULL STACK  //  FLUTTER`, 512, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(3, 1);
  texture.anisotropy = 4;
  return texture;
}

function createLanyardFaceTexture(
  profile: ProfileData,
  photoImg: HTMLImageElement | null,
  options: {
    variant: 'noir' | 'maroon';
    heading: string;
    sublabel: string;
    isCutout: boolean;
    verticalAlign?: number;
  }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d')!;

  const isMaroon = options.variant === 'maroon';
  ctx.fillStyle = isMaroon ? '#16090c' : '#101415';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = isMaroon ? '#8a1c2b' : '#263033';
  ctx.fillRect(0, 0, canvas.width, 94);

  ctx.strokeStyle = isMaroon ? '#e05a6d' : '#6b787b';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  ctx.fillStyle = '#070808';
  ctx.beginPath();
  ctx.roundRect(canvas.width / 2 - 74, 34, 148, 26, 13);
  ctx.fill();

  ctx.fillStyle = '#e4e2d0';
  ctx.font = 'italic 900 78px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(options.heading, 54, 190);

  ctx.fillStyle = isMaroon ? '#e05a6d' : '#a4aca9';
  ctx.font = 'bold 23px monospace';
  ctx.fillText(options.sublabel, 56, 228);

  const imgX = 54;
  const imgY = 258;
  const imgW = 556;
  const imgH = 594;

  // Unified clean dark studio backdrop behind all 4 lanyard photos
  ctx.fillStyle = '#0e1011';
  ctx.fillRect(imgX, imgY, imgW, imgH);

  if (photoImg) {
    const scale = Math.max(imgW / photoImg.width, imgH / photoImg.height);
    const drawW = photoImg.width * scale;
    const drawH = photoImg.height * scale;
    const offsetX = imgX + (imgW - drawW) / 2;
    const vAlign = options.verticalAlign ?? 0.35;
    const offsetY = imgY + (imgH - drawH) * vAlign;

    ctx.save();
    ctx.beginPath();
    ctx.rect(imgX + 5, imgY + 5, imgW - 10, imgH - 10);
    ctx.clip();
    ctx.drawImage(photoImg, offsetX, offsetY, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle = '#e4e2d0';
    ctx.font = 'italic 900 100px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(profile.elementSymbol, imgX + imgW / 2, imgY + imgH / 2);
  }

  ctx.strokeStyle = isMaroon ? '#8a1c2b' : '#6b787b';
  ctx.lineWidth = 4;
  ctx.strokeRect(imgX, imgY, imgW, imgH);

  ctx.save();
  ctx.translate(678, 845);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#e4e2d0';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('FULL STACK // MOBILE DEVELOPER', 0, 0);
  ctx.restore();

  ctx.fillStyle = '#8a1c2b';
  ctx.fillRect(54, 882, 660, 76);

  ctx.fillStyle = '#f5f3e6';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(profile.fullName.toUpperCase(), 74, 930, 620);

  ctx.fillStyle = '#e4e2d0';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(
    `${profile.contacts.githubHandle.toUpperCase()}  |  TOEIC ${profile.toeicScore}`,
    54,
    1020
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

interface HeroLanyardRigProps {
  profile: ProfileData;
  frontImg1: HTMLImageElement | null;
  frontImg2: HTMLImageElement | null;
  backImg1: HTMLImageElement | null;
  backImg2: HTMLImageElement | null;
  flipCount: number;
  isCompactViewport: boolean;
  onFlipSide: () => void;
}

function HeroLanyardRig({
  profile,
  frontImg1,
  frontImg2,
  backImg1,
  backImg2,
  flipCount,
  isCompactViewport,
  onFlipSide,
}: HeroLanyardRigProps) {
  const { viewport } = useThree();
  const cardGroupRef = useRef<THREE.Group | null>(null);
  const strapGeometryRef = useRef<THREE.BufferGeometry | null>(null);

  // On mobile (< md), route the upper strap down the right corridor, then curve smoothly below the CTA buttons to a centered card.
  const segmentCount = isCompactViewport ? 4 : 7;
  const segmentLength = isCompactViewport ? 0.18 : 0.34;
  const anchor = useMemo(
    () => new THREE.Vector3(isCompactViewport ? 0 : 0.05, isCompactViewport ? 0.08 : 3.25, 0),
    [isCompactViewport]
  );

  const nodes = useRef(
    Array.from({ length: 8 }, (_, i) => ({
      pos: new THREE.Vector3(
        (isCompactViewport ? 0 : 0.05) + i * 0.02,
        (isCompactViewport ? 0.08 : 3.25) - i * (isCompactViewport ? 0.18 : 0.34),
        0
      ),
      prev: new THREE.Vector3(
        (isCompactViewport ? 0 : 0.05) + i * 0.02 - 0.008,
        (isCompactViewport ? 0.08 : 3.25) - i * (isCompactViewport ? 0.18 : 0.34),
        0
      ),
    }))
  );

  const draggingRef = useRef(false);
  const pointerDownPos = useRef({ x: 0, y: 0 });
  const dragTarget = useRef(new THREE.Vector3());
  const flipAngleRef = useRef(0);

  const frontHoverRef = useRef(0);
  const frontMouseRef = useRef(new THREE.Vector2(0.5, 0.55));
  const backHoverRef = useRef(0);
  const backMouseRef = useRef(new THREE.Vector2(0.5, 0.55));

  const frontSwapped = Math.floor(flipCount / 2) % 2 === 1;
  const backSwapped = flipCount >= 1 && Math.floor((flipCount - 1) / 2) % 2 === 1;

  const strapTexture = useMemo(() => createStrapTexture(profile.elementSymbol), [profile.elementSymbol]);

  const frontTexDefault = useMemo(
    () =>
      createLanyardFaceTexture(profile, frontImg1, {
        variant: 'noir',
        heading: 'DEVELOPER',
        sublabel: 'SIDE A // ID PORTRAIT',
        isCutout: true,
        verticalAlign: 0.45,
      }),
    [profile, frontImg1]
  );

  const frontTexMask = useMemo(
    () =>
      createLanyardFaceTexture(profile, frontImg2, {
        variant: 'maroon',
        heading: 'WAKIL MPK',
        sublabel: 'SIDE A // ALTER MASK',
        isCutout: true,
        verticalAlign: 0.2,
      }),
    [profile, frontImg2]
  );

  const backTexDefault = useMemo(
    () =>
      createLanyardFaceTexture(profile, backImg1, {
        variant: 'noir',
        heading: 'NARRATOR',
        sublabel: 'SIDE B // BACK PASS',
        isCutout: false,
        verticalAlign: 0.62,
      }),
    [profile, backImg1]
  );

  const backTexMask = useMemo(
    () =>
      createLanyardFaceTexture(profile, backImg2, {
        variant: 'maroon',
        heading: 'TYLER CUT',
        sublabel: 'SIDE B // ALTER MASK',
        isCutout: false,
        verticalAlign: 0.62,
      }),
    [profile, backImg2]
  );

  // Larger, bolder 3D lanyard badge proportions
  const cardBodyGeometry = useMemo(() => new RoundedBoxGeometry(2.14, 3.1, 0.07, 4, 0.09), []);

  const frontMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        toneMapped: false,
        uniforms: {
          uTexDefault: { value: frontTexDefault },
          uTexMask: { value: frontTexMask },
          uMouse: { value: new THREE.Vector2(0.5, 0.55) },
          uHover: { value: 0 },
          uTime: { value: 0 },
        },
      }),
    []
  );

  const backMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        toneMapped: false,
        uniforms: {
          uTexDefault: { value: backTexDefault },
          uTexMask: { value: backTexMask },
          uMouse: { value: new THREE.Vector2(0.5, 0.55) },
          uHover: { value: 0 },
          uTime: { value: 0 },
        },
      }),
    []
  );

  useEffect(() => {
    frontMaterial.uniforms.uTexDefault.value = frontSwapped ? frontTexMask : frontTexDefault;
    frontMaterial.uniforms.uTexMask.value = frontSwapped ? frontTexDefault : frontTexMask;
  }, [frontSwapped, frontTexDefault, frontTexMask, frontMaterial]);

  useEffect(() => {
    backMaterial.uniforms.uTexDefault.value = backSwapped ? backTexMask : backTexDefault;
    backMaterial.uniforms.uTexMask.value = backSwapped ? backTexDefault : backTexMask;
  }, [backSwapped, backTexDefault, backTexMask, backMaterial]);

  useEffect(() => {
    return () => {
      strapTexture.dispose();
      frontTexDefault.dispose();
      frontTexMask.dispose();
      backTexDefault.dispose();
      backTexMask.dispose();
      cardBodyGeometry.dispose();
      frontMaterial.dispose();
      backMaterial.dispose();
    };
  }, [
    strapTexture,
    frontTexDefault,
    frontTexMask,
    backTexDefault,
    backTexMask,
    cardBodyGeometry,
    frontMaterial,
    backMaterial,
  ]);

  const updateStrapRibbon = () => {
    const geom = strapGeometryRef.current;
    if (!geom) return;

    const corridorPts = isCompactViewport
      ? [
          new THREE.Vector3(1.16, 4.1, -0.02),
          new THREE.Vector3(1.16, 2.2, -0.02),
          new THREE.Vector3(1.15, 0.72, -0.01),
          new THREE.Vector3(0.62, 0.24, 0),
        ]
      : [];
    const pts = [...corridorPts, ...nodes.current.slice(0, segmentCount).map((n) => n.pos)];
    const curve = new THREE.CatmullRomCurve3(pts);
    const samples = isCompactViewport ? 48 : 36;
    const halfWidth = 0.11;

    const positions = new Float32Array((samples + 1) * 2 * 3);
    const uvs = new Float32Array((samples + 1) * 2 * 2);
    const indices: number[] = [];

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const point = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 0, 1));
      if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
      side.normalize().multiplyScalar(halfWidth);

      const left = point.clone().sub(side);
      const right = point.clone().add(side);

      const vIdx = i * 6;
      positions[vIdx] = left.x;
      positions[vIdx + 1] = left.y;
      positions[vIdx + 2] = left.z;
      positions[vIdx + 3] = right.x;
      positions[vIdx + 4] = right.y;
      positions[vIdx + 5] = right.z;

      const uIdx = i * 4;
      uvs[uIdx] = t;
      uvs[uIdx + 1] = 0;
      uvs[uIdx + 2] = t;
      uvs[uIdx + 3] = 1;

      if (i < samples) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
  };

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.032);
    const chain = nodes.current;
    const gravity = -15.5 * dt * dt;
    const damping = 0.985;

    for (let i = 1; i < segmentCount; i++) {
      const node = chain[i];
      const vx = (node.pos.x - node.prev.x) * damping;
      const vy = (node.pos.y - node.prev.y) * damping;
      const vz = (node.pos.z - node.prev.z) * damping;

      node.prev.copy(node.pos);
      node.pos.x += vx;
      node.pos.y += vy + gravity;
      node.pos.z += vz;
    }

    if (draggingRef.current) {
      chain[segmentCount - 1].pos.lerp(dragTarget.current, 0.45);
    }

    for (let iter = 0; iter < 12; iter++) {
      chain[0].pos.copy(anchor);
      for (let i = 0; i < segmentCount - 1; i++) {
        const a = chain[i].pos;
        const b = chain[i + 1].pos;
        const diff = b.clone().sub(a);
        const dist = diff.length() || 0.0001;
        const corr = (dist - segmentLength) / dist;

        if (i === 0) {
          b.sub(diff.multiplyScalar(corr));
        } else {
          const half = diff.multiplyScalar(corr * 0.5);
          a.add(half);
          b.sub(half);
        }
      }
    }

    updateStrapRibbon();

    const t = state.clock.elapsedTime;
    frontMaterial.uniforms.uTime.value = t;
    frontMaterial.uniforms.uHover.value = THREE.MathUtils.lerp(
      frontMaterial.uniforms.uHover.value,
      frontHoverRef.current,
      0.14
    );
    frontMaterial.uniforms.uMouse.value.lerp(frontMouseRef.current, 0.18);

    backMaterial.uniforms.uTime.value = t;
    backMaterial.uniforms.uHover.value = THREE.MathUtils.lerp(
      backMaterial.uniforms.uHover.value,
      backHoverRef.current,
      0.14
    );
    backMaterial.uniforms.uMouse.value.lerp(backMouseRef.current, 0.18);

    const tip = chain[segmentCount - 1];
    const prevNode = chain[segmentCount - 2];

    if (cardGroupRef.current) {
      cardGroupRef.current.position.copy(tip.pos);
      const dx = tip.pos.x - prevNode.pos.x;
      const dy = tip.pos.y - prevNode.pos.y;
      const swingZ = Math.atan2(dx, Math.max(0.15, -dy)) * 0.56;

      const targetFlip = flipCount * Math.PI;
      flipAngleRef.current = THREE.MathUtils.lerp(flipAngleRef.current, targetFlip, 0.12);

      cardGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        cardGroupRef.current.rotation.z,
        swingZ,
        0.22
      );
      cardGroupRef.current.rotation.y = flipAngleRef.current + dx * 0.32;
      cardGroupRef.current.rotation.x = THREE.MathUtils.clamp(
        (tip.pos.z - prevNode.pos.z) * 0.45,
        -0.3,
        0.3
      );
    }
  });

  const pointerToWorld = (event: ThreeEvent<PointerEvent>) => {
    const vec = new THREE.Vector3(
      (event.pointer.x * viewport.width) / 2,
      (event.pointer.y * viewport.height) / 2 + 1.45,
      0.15
    );
    vec.x = THREE.MathUtils.clamp(vec.x, -2.1, 2.1);
    vec.y = THREE.MathUtils.clamp(vec.y, -1.2, 2.2);
    return vec;
  };

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    (event.target as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    draggingRef.current = true;
    pointerDownPos.current = { x: event.clientX, y: event.clientY };
    dragTarget.current.copy(pointerToWorld(event));
    document.body.style.cursor = 'grabbing';
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!draggingRef.current) return;
    event.stopPropagation();
    dragTarget.current.copy(pointerToWorld(event));
  };

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    document.body.style.cursor = '';
    const moved = Math.hypot(
      event.clientX - pointerDownPos.current.x,
      event.clientY - pointerDownPos.current.y
    );
    if (moved < 8) {
      onFlipSide();
    }
  };

  return (
    <group>
      <mesh>
        <bufferGeometry ref={strapGeometryRef} />
        <meshStandardMaterial
          map={strapTexture}
          side={THREE.DoubleSide}
          roughness={0.75}
          metalness={0.08}
        />
      </mesh>

      <group
        ref={cardGroupRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.18, 16]} />
          <meshStandardMaterial color="#b5bcbe" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.05, 0]}>
          <torusGeometry args={[0.09, 0.02, 12, 24]} />
          <meshStandardMaterial color="#9aa3a6" metalness={0.88} roughness={0.2} />
        </mesh>

        <group position={[0, -1.62, 0]}>
          <mesh geometry={cardBodyGeometry}>
            <meshPhysicalMaterial
              color="#171d1f"
              roughness={0.22}
              metalness={0.18}
              clearcoat={0.7}
              clearcoatRoughness={0.18}
            />
          </mesh>

          <mesh
            position={[0, 0, 0.038]}
            material={frontMaterial}
            onPointerOver={(e) => {
              e.stopPropagation();
              frontHoverRef.current = 1;
              if (e.uv) frontMouseRef.current.copy(e.uv);
              if (!draggingRef.current) document.body.style.cursor = 'grab';
            }}
            onPointerMove={(e) => {
              if (e.uv) frontMouseRef.current.copy(e.uv);
            }}
            onPointerOut={() => {
              frontHoverRef.current = 0;
              if (!draggingRef.current) document.body.style.cursor = '';
            }}
          >
            <planeGeometry args={[2.0, 2.94]} />
          </mesh>

          <mesh
            position={[0, 0, -0.038]}
            rotation={[0, Math.PI, 0]}
            material={backMaterial}
            onPointerOver={(e) => {
              e.stopPropagation();
              backHoverRef.current = 1;
              if (e.uv) backMouseRef.current.copy(e.uv);
              if (!draggingRef.current) document.body.style.cursor = 'grab';
            }}
            onPointerMove={(e) => {
              if (e.uv) backMouseRef.current.copy(e.uv);
            }}
            onPointerOut={() => {
              backHoverRef.current = 0;
              if (!draggingRef.current) document.body.style.cursor = '';
            }}
          >
            <planeGeometry args={[2.0, 2.94]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function HeroScene({ profile }: HeroSceneProps) {
  const { locale } = usePreferences();
  const [flipCount, setFlipCount] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [inView, setInView] = useState(true);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  const [frontImg1, setFrontImg1] = useState<HTMLImageElement | null>(null);
  const [frontImg2, setFrontImg2] = useState<HTMLImageElement | null>(null);
  const [backImg1, setBackImg1] = useState<HTMLImageElement | null>(null);
  const [backImg2, setBackImg2] = useState<HTMLImageElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia('(max-width: 767px)');
    const syncViewport = () => setIsCompactViewport(mq.matches);
    syncViewport();
    mq.addEventListener('change', syncViewport);

    const loadImg = (src: string, setter: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => setter(img);
      img.src = src;
    };

    loadImg(profile.photoFrontDefaultUrl || '/images/lanyard-front-1.png', setFrontImg1);
    loadImg(profile.photoFrontMaskUrl || '/images/lanyard-front-2.png', setFrontImg2);
    loadImg(profile.photoBackDefaultUrl || '/images/profile-1.webp', setBackImg1);
    loadImg(profile.photoBackMaskUrl || '/images/profile-2.webp', setBackImg2);

    return () => mq.removeEventListener('change', syncViewport);
  }, [
    profile.photoFrontDefaultUrl,
    profile.photoFrontMaskUrl,
    profile.photoBackDefaultUrl,
    profile.photoBackMaskUrl,
  ]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '160px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="intro"
      className="relative overflow-hidden border-b border-[var(--border-subtle)] pt-6 pb-12 md:pt-0 md:pb-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-x-8 md:gap-y-0 lg:gap-x-10">
          {/* 1. Mobile: Left lane with right corridor (pr-16) so strap never touches text | Tablet/Desktop: Left column */}
          <div className="relative z-20 order-1 pr-16 md:col-span-6 md:col-start-1 md:row-start-1 md:self-end md:pt-10 md:pr-0 lg:col-span-5">
            <p className="font-mono-code mb-3 text-xs text-[var(--text-muted)]">
              01 // {profile.location[locale]}
            </p>

            <h1 className="leading-[0.94] text-[var(--text-primary)]">
              <span className="font-poster poster-slant block text-[clamp(2.1rem,4.8vw,4.35rem)] uppercase">
                {profile.fullName}
              </span>
              <span className="font-industrial mt-2 block text-[clamp(1.15rem,2.4vw,2.1rem)] font-bold tracking-wider uppercase italic text-[var(--accent)]">
                {profile.role[locale]}
              </span>
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--text-primary)] sm:text-base">
              {profile.tagline[locale]}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#contact"
                className="tactile-lift inline-flex min-h-[46px] items-center gap-2 border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-5 py-2.5 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)] sm:px-6"
              >
                <span>{locale === 'id' ? 'Mulai Proyek' : 'Start Project'}</span>
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M3 8H13M9 4L13 8L9 12" />
                </svg>
              </a>

              <a
                href="/cv"
                className="tactile-lift inline-flex min-h-[46px] items-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold tracking-wider uppercase text-[var(--text-primary)] hover:border-[var(--accent)] sm:px-5"
              >
                CV (PDF)
              </a>

              <button
                type="button"
                onClick={() => triggerLabGateway('vault')}
                className="tactile-lift inline-flex min-h-[46px] cursor-pointer items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 py-2.5 text-xs font-bold tracking-wider uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] sm:px-5"
              >
                <svg
                  aria-hidden="true"
                  width="15"
                  height="15"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <circle cx="10" cy="10" r="7" />
                  <circle cx="10" cy="10" r="2.2" />
                  <path d="M10 3v4.8M10 12.2V17M3 10h4.8M12.2 10H17" />
                </svg>
                <span>{locale === 'id' ? 'Masuk ke Lab' : 'Enter the Lab'}</span>
              </button>
            </div>
          </div>

          {/* 2. Mobile: Middle (strap hangs cleanly in right corridor from header) | Tablet/Desktop: Right column */}
          <div className="relative z-0 order-2 pt-4 md:col-span-6 md:col-start-7 md:row-start-1 md:row-span-2 md:pt-0 lg:col-span-7 lg:col-start-6">
            <div className="relative h-[480px] w-full sm:h-[510px] md:h-[580px] lg:h-[620px]">
              <div className="absolute inset-x-0 -top-[380px] bottom-0 md:inset-0">
                {mounted ? (
                  <Canvas
                    key={isCompactViewport ? 'compact' : 'desktop'}
                    frameloop={inView ? 'always' : 'never'}
                    dpr={[1, 1.75]}
                    camera={{
                      position: [0, isCompactViewport ? 0.0 : 0.05, isCompactViewport ? 9.2 : 6.2],
                      fov: isCompactViewport ? 44 : 42,
                    }}
                    gl={{ alpha: true, antialias: true }}
                  >
                    <ambientLight intensity={1.45} />
                    <directionalLight position={[3, 5, 4]} intensity={1.85} />
                    <directionalLight position={[-3, 2, -2]} intensity={0.65} color="#8a1c2b" />
                    <HeroLanyardRig
                      profile={profile}
                      frontImg1={frontImg1}
                      frontImg2={frontImg2}
                      backImg1={backImg1}
                      backImg2={backImg2}
                      flipCount={flipCount}
                      isCompactViewport={isCompactViewport}
                      onFlipSide={() => setFlipCount((prev) => prev + 1)}
                    />
                  </Canvas>
                ) : (
                  <div role="status" className="flex h-full w-full items-center justify-center p-6">
                    <p className="font-mono-code text-xs text-[var(--text-muted)]">
                      Loading 3D Lanyard...
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Mobile: Bottom (Social Links) | Tablet/Desktop: Left column bottom */}
          <div className="relative z-20 order-3 md:col-span-6 md:col-start-1 md:row-start-2 md:self-start lg:col-span-5">
            <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2 lg:mt-7">
              <a
                href={profile.contacts.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-lift group flex min-h-[60px] items-center gap-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 hover:border-[var(--accent)]"
              >
                <InstagramIcon className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                <span className="min-w-0">
                  <span className="font-mono-code block text-[10px] uppercase text-[var(--text-muted)]">
                    Instagram
                  </span>
                  <span className="font-mono-code block truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {profile.contacts.instagramHandle}
                  </span>
                </span>
              </a>

              <a
                href={profile.contacts.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-lift group flex min-h-[60px] items-center gap-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 hover:border-[var(--accent)]"
              >
                <GitHubIcon className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                <span className="min-w-0">
                  <span className="font-mono-code block text-[10px] uppercase text-[var(--text-muted)]">
                    GitHub
                  </span>
                  <span className="font-mono-code block truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {profile.contacts.githubHandle}
                  </span>
                </span>
              </a>

              <a
                href={profile.contacts.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-lift group flex min-h-[48px] items-center gap-2.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 hover:border-[var(--accent)]"
              >
                <LinkedInIcon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="font-mono-code truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                  LinkedIn
                </span>
              </a>

              <a
                href={`mailto:${profile.contacts.email}`}
                className="tactile-lift group flex min-h-[48px] items-center gap-2.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 hover:border-[var(--accent)]"
              >
                <MailIcon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="font-mono-code truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                  Email
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
