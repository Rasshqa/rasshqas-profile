import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ProfileData } from '../data/portfolio';

export interface HeroLanyardCanvasProps {
  profile: ProfileData;
  inView: boolean;
  isCompactViewport: boolean;
  scrollProgressRef: MutableRefObject<number>;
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

const Z_AXIS = new THREE.Vector3(0, 0, 1);

function createStrapTexture(symbol: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b0d0c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#b3192b';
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

  ctx.fillStyle = isMaroon ? '#b3192b' : '#263033';
  ctx.fillRect(0, 0, canvas.width, 94);

  ctx.strokeStyle = isMaroon ? '#b3192b' : '#6b787b';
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

  ctx.fillStyle = '#a4aca9';
  ctx.font = 'bold 23px monospace';
  ctx.fillText(options.sublabel, 56, 228);

  const imgX = 54;
  const imgY = 258;
  const imgW = 556;
  const imgH = 594;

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

  ctx.strokeStyle = isMaroon ? '#b3192b' : '#6b787b';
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

  ctx.fillStyle = '#b3192b';
  ctx.fillRect(54, 882, 660, 76);

  ctx.fillStyle = '#f5f3e6';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(profile.fullName.toUpperCase(), 74, 930, 620);

  ctx.fillStyle = '#e4e2d0';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(
    `${profile.contacts.githubHandle.toUpperCase()}  |  SOFTWARE ENGINEER`,
    54,
    1020,
    660
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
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
  scrollProgressRef: MutableRefObject<number>;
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
  scrollProgressRef,
  onFlipSide,
}: HeroLanyardRigProps) {
  const { viewport, camera } = useThree();
  const cardGroupRef = useRef<THREE.Group | null>(null);
  const strapGeometryRef = useRef<THREE.BufferGeometry | null>(null);
  const lastScrollRef = useRef(0);

  const segmentCount = isCompactViewport ? 4 : 7;
  const segmentLength = isCompactViewport ? 0.18 : 0.36;
  const samples = isCompactViewport ? 48 : 32;

  const anchorX = isCompactViewport ? 0 : Math.min(viewport.width * 0.24, 3.35);
  const anchorY = isCompactViewport ? 0.08 : viewport.height * 0.5 + 0.55;
  const anchorVecRef = useRef(new THREE.Vector3(anchorX, anchorY, 0));

  const nodes = useRef(
    Array.from({ length: 8 }, (_, i) => ({
      pos: new THREE.Vector3(anchorX + i * 0.02, anchorY - i * segmentLength, 0),
      prev: new THREE.Vector3(anchorX + i * 0.02 - 0.006, anchorY - i * segmentLength, 0),
    }))
  );

  // Re-seat Verlet chain cleanly whenever viewport anchor changes
  useEffect(() => {
    anchorVecRef.current.set(anchorX, anchorY, 0);
    for (let i = 0; i < nodes.current.length; i++) {
      const node = nodes.current[i];
      node.pos.set(anchorX + i * 0.02, anchorY - i * segmentLength, 0);
      node.prev.set(anchorX + i * 0.02 - 0.006, anchorY - i * segmentLength, 0);
    }
  }, [anchorX, anchorY, segmentLength]);

  // Pre-allocated ribbon geometry buffers & scratch vectors (zero per-frame allocations)
  const ribbonBuffers = useMemo(() => {
    const vertCount = (samples + 1) * 2;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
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
    return { positions, uvs, indices };
  }, [samples]);

  const posAttrRef = useRef<THREE.BufferAttribute | null>(null);
  const scratchRef = useRef({
    diff: new THREE.Vector3(),
    half: new THREE.Vector3(),
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    side: new THREE.Vector3(),
    left: new THREE.Vector3(),
    right: new THREE.Vector3(),
    corridorPts: [
      new THREE.Vector3(1.16, 5.4, -0.02),
      new THREE.Vector3(1.16, 2.2, -0.02),
      new THREE.Vector3(1.15, 0.72, -0.01),
      new THREE.Vector3(0.62, 0.24, 0),
    ],
    curvePts: [] as THREE.Vector3[],
  });

  useEffect(() => {
    const geom = strapGeometryRef.current;
    if (!geom) return;
    const posAttr = new THREE.BufferAttribute(ribbonBuffers.positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    posAttrRef.current = posAttr;
    geom.setAttribute('position', posAttr);
    geom.setAttribute('uv', new THREE.BufferAttribute(ribbonBuffers.uvs, 2));
    geom.setIndex(ribbonBuffers.indices);
    return () => {
      posAttrRef.current = null;
    };
  }, [ribbonBuffers]);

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
        verticalAlign: 0.62,
      }),
    [profile, backImg1]
  );

  const backTexMask = useMemo(
    () =>
      createLanyardFaceTexture(profile, backImg2, {
        variant: 'maroon',
        heading: 'STUDENT',
        sublabel: 'SIDE B // ALTER MASK',
        verticalAlign: 0.62,
      }),
    [profile, backImg2]
  );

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
    const posAttr = posAttrRef.current;
    if (!geom || !posAttr) return;

    const s = scratchRef.current;
    const curvePts = s.curvePts;
    curvePts.length = 0;

    if (isCompactViewport) {
      for (let i = 0; i < s.corridorPts.length; i++) {
        curvePts.push(s.corridorPts[i]);
      }
    }
    for (let i = 0; i < segmentCount; i++) {
      curvePts.push(nodes.current[i].pos);
    }

    const curve = new THREE.CatmullRomCurve3(curvePts);
    const halfWidth = 0.11;
    const positions = ribbonBuffers.positions;

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      curve.getPoint(t, s.point);
      curve.getTangent(t, s.tangent).normalize();
      s.side.crossVectors(s.tangent, Z_AXIS);
      if (s.side.lengthSq() < 0.0001) s.side.set(1, 0, 0);
      s.side.normalize().multiplyScalar(halfWidth);

      s.left.copy(s.point).sub(s.side);
      s.right.copy(s.point).add(s.side);

      const vIdx = i * 6;
      positions[vIdx] = s.left.x;
      positions[vIdx + 1] = s.left.y;
      positions[vIdx + 2] = s.left.z;
      positions[vIdx + 3] = s.right.x;
      positions[vIdx + 4] = s.right.y;
      positions[vIdx + 5] = s.right.z;
    }

    posAttr.needsUpdate = true;
    geom.computeVertexNormals();
  };

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.032);
    const chain = nodes.current;
    const s = scratchRef.current;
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
    } else {
      const sp = scrollProgressRef.current;
      const ds = sp - lastScrollRef.current;
      lastScrollRef.current = sp;
      if (Math.abs(ds) > 0.0002) {
        const impulse = THREE.MathUtils.clamp(ds * 1.4, -0.06, 0.06);
        chain[segmentCount - 1].pos.x += impulse;
        chain[segmentCount - 1].pos.z += Math.abs(impulse) * 0.45;
      }
      const baseZ = isCompactViewport ? 9.2 : 7.8;
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, -sp * 0.35, 0.08);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, baseZ + sp * 0.55, 0.08);
    }

    for (let iter = 0; iter < 12; iter++) {
      chain[0].pos.copy(anchorVecRef.current);
      for (let i = 0; i < segmentCount - 1; i++) {
        const a = chain[i].pos;
        const b = chain[i + 1].pos;
        s.diff.subVectors(b, a);
        const dist = s.diff.length() || 0.0001;
        const corr = (dist - segmentLength) / dist;

        if (i === 0) {
          b.sub(s.diff.multiplyScalar(corr));
        } else {
          s.half.copy(s.diff).multiplyScalar(corr * 0.5);
          a.add(s.half);
          b.sub(s.half);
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
      (event.pointer.y * viewport.height) / 2 + 1.55,
      0.15
    );
    const maxX = viewport.width * 0.46;
    const maxY = viewport.height * 0.45;
    vec.x = THREE.MathUtils.clamp(vec.x, -maxX, maxX);
    vec.y = THREE.MathUtils.clamp(vec.y, -maxY, maxY);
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
      <mesh frustumCulled={false}>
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

export default function HeroLanyardCanvas({
  profile,
  inView,
  isCompactViewport,
  scrollProgressRef,
}: HeroLanyardCanvasProps) {
  const [flipCount, setFlipCount] = useState(0);
  const [frontImg1, setFrontImg1] = useState<HTMLImageElement | null>(null);
  const [frontImg2, setFrontImg2] = useState<HTMLImageElement | null>(null);
  const [backImg1, setBackImg1] = useState<HTMLImageElement | null>(null);
  const [backImg2, setBackImg2] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadImg = (src: string, setter: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cancelled) setter(img);
      };
      img.src = src;
    };

    // Load visible front portrait immediately; defer alternate/back faces until idle
    loadImg(profile.photoFrontDefaultUrl || '/images/lanyard-front-1.webp', setFrontImg1);

    const loadSecondary = () => {
      if (cancelled) return;
      loadImg(profile.photoFrontMaskUrl || '/images/lanyard-front-2.webp', setFrontImg2);
      loadImg(profile.photoBackDefaultUrl || '/images/profile-1.webp', setBackImg1);
      loadImg(profile.photoBackMaskUrl || '/images/profile-2.webp', setBackImg2);
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(loadSecondary, { timeout: 600 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(id);
      };
    }

    const timer = window.setTimeout(loadSecondary, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    profile.photoFrontDefaultUrl,
    profile.photoFrontMaskUrl,
    profile.photoBackDefaultUrl,
    profile.photoBackMaskUrl,
  ]);

  return (
    <Canvas
      key={isCompactViewport ? 'compact' : 'desktop'}
      frameloop={inView ? 'always' : 'never'}
      dpr={[1, 1.5]}
      camera={{
        position: [0, 0, isCompactViewport ? 9.2 : 7.8],
        fov: isCompactViewport ? 44 : 42,
      }}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={1.45} />
      <directionalLight position={[3, 5, 4]} intensity={1.85} />
      <directionalLight position={[-3, 2, -2]} intensity={0.65} color="#b3192b" />
      <HeroLanyardRig
        profile={profile}
        frontImg1={frontImg1}
        frontImg2={frontImg2}
        backImg1={backImg1}
        backImg2={backImg2}
        flipCount={flipCount}
        isCompactViewport={isCompactViewport}
        scrollProgressRef={scrollProgressRef}
        onFlipSide={() => setFlipCount((prev) => prev + 1)}
      />
    </Canvas>
  );
}
