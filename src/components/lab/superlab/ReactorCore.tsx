import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM_HEIGHT } from '../../../lib/lab/constants';

export interface ReactorCoreProps {
  hologramCutoutUrl?: string;
}

const DEFAULT_HOLOGRAM_URL = '/images/lanyard-front-2.png';

const HOLOGRAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const HOLOGRAM_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uHasTexture;
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vec4 tex = texture2D(uMap, vUv);

    // Subtle hologram flicker & rolling scanlines
    float scanFine = 0.84 + 0.16 * sin(vUv.y * 190.0 - uTime * 4.5);
    float scanSweep = smoothstep(0.0, 0.12, abs(fract(vUv.y - uTime * 0.22) - 0.5));
    float sweepBoost = mix(1.55, 1.0, scanSweep);
    float pulse = 0.92 + 0.08 * sin(uTime * 2.4);

    // Edge fresnel glow on silhouette/plane border
    float ndotv = clamp(abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.2);
    float borderX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float borderY = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
    float softMask = borderX * borderY;

    float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    vec3 baseCyan = vec3(0.18, 0.78, 1.0);
    vec3 highlightCyan = vec3(0.72, 0.95, 1.0);

    vec3 color = mix(baseCyan, highlightCyan, clamp(luma * 1.15 + fresnel * 0.45, 0.0, 1.0));
    color *= scanFine * sweepBoost * pulse;

    // Slight horizontal glitch micro-line every few seconds
    float glitchBar = step(0.992, sin(vUv.y * 42.0 + uTime * 7.3));
    color += highlightCyan * glitchBar * 0.25;

    float alpha = mix(0.0, tex.a * (0.48 + luma * 0.42), uHasTexture) * softMask;
    alpha *= (0.85 + 0.15 * scanFine);

    if (alpha < 0.025) discard;
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.92));
  }
`;

function createFallbackHologramTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 768);

  // Clean geometric human bust silhouette + scientific reticle rings
  ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.beginPath();
  ctx.arc(256, 220, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(96, 650);
  ctx.quadraticCurveTo(108, 368, 256, 368);
  ctx.quadraticCurveTo(404, 368, 416, 650);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 384, 215, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(256, 80);
  ctx.lineTo(256, 690);
  ctx.moveTo(40, 384);
  ctx.lineTo(472, 384);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export default function ReactorCore({ hologramCutoutUrl }: ReactorCoreProps) {
  const { camera } = useThree();
  const height = ROOM_HEIGHT.L1;

  const billboardRef = useRef<THREE.Mesh | null>(null);
  const risingRing1Ref = useRef<THREE.Mesh | null>(null);
  const risingRing2Ref = useRef<THREE.Mesh | null>(null);
  const risingRing3Ref = useRef<THREE.Mesh | null>(null);
  const boltsRef = useRef<THREE.InstancedMesh | null>(null);
  const strutsRef = useRef<THREE.InstancedMesh | null>(null);
  const activeTexRef = useRef<THREE.Texture | null>(null);

  const fallbackTex = useMemo(() => createFallbackHologramTexture(), []);

  const hologramMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: fallbackTex },
          uTime: { value: 0 },
          uHasTexture: { value: fallbackTex ? 1.0 : 0.0 },
        },
        vertexShader: HOLOGRAM_VERTEX_SHADER,
        fragmentShader: HOLOGRAM_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [fallbackTex],
  );

  // Load owner cutout portrait texture (with graceful procedural fallback).
  useEffect(() => {
    const resolvedUrl = hologramCutoutUrl?.trim() || DEFAULT_HOLOGRAM_URL;
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    loader.load(
      resolvedUrl,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.minFilter = THREE.LinearFilter;
        loaded.magFilter = THREE.LinearFilter;
        loaded.needsUpdate = true;

        if (activeTexRef.current && activeTexRef.current !== fallbackTex) {
          activeTexRef.current.dispose();
        }
        activeTexRef.current = loaded;
        hologramMaterial.uniforms.uMap.value = loaded;
        hologramMaterial.uniforms.uHasTexture.value = 1.0;
      },
      undefined,
      () => {
        if (cancelled) return;
        if (fallbackTex) {
          hologramMaterial.uniforms.uMap.value = fallbackTex;
          hologramMaterial.uniforms.uHasTexture.value = 1.0;
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [fallbackTex, hologramCutoutUrl, hologramMaterial]);

  // Dispose GPU shader material & textures on unmount.
  useEffect(() => {
    return () => {
      if (activeTexRef.current && activeTexRef.current !== fallbackTex) {
        activeTexRef.current.dispose();
        activeTexRef.current = null;
      }
      fallbackTex?.dispose();
      hologramMaterial.dispose();
    };
  }, [fallbackTex, hologramMaterial]);

  // Populate instanced pedestal bolts and containment vertical struts.
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (boltsRef.current) {
      const boltCount = 24;
      for (let i = 0; i < boltCount; i += 1) {
        const ring = i < 12 ? 0 : 1;
        const idx = i % 12;
        const angle = (idx / 12) * Math.PI * 2;
        const radius = 1.72;
        const y = ring === 0 ? 0.46 : height - 0.85;
        dummy.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        boltsRef.current.setMatrixAt(i, dummy.matrix);
      }
      boltsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (strutsRef.current) {
      const strutCount = 4;
      for (let i = 0; i < strutCount; i += 1) {
        const angle = (i / strutCount) * Math.PI * 2 + Math.PI / 4;
        const radius = 1.66;
        dummy.position.set(Math.sin(angle) * radius, 2.55, Math.cos(angle) * radius);
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        strutsRef.current.setMatrixAt(i, dummy.matrix);
      }
      strutsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [height]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    hologramMaterial.uniforms.uTime.value = t;

    // Keep Core Hologram billboard upright and always facing the camera.
    if (billboardRef.current) {
      const yaw = Math.atan2(camera.position.x, camera.position.z);
      billboardRef.current.rotation.set(0, yaw, 0);
      billboardRef.current.position.y = 2.28 + Math.sin(t * 1.4) * 0.06;
    }

    // Animate rising containment rings inside the glass cylinder.
    const rings = [risingRing1Ref.current, risingRing2Ref.current, risingRing3Ref.current];
    rings.forEach((ring, i) => {
      if (!ring) return;
      const phase = (t * 0.22 + i / rings.length) % 1;
      ring.position.y = 0.68 + phase * 3.75;
      const s = 0.96 + Math.sin(phase * Math.PI) * 0.04;
      ring.scale.set(s, s, 1);
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(phase * Math.PI) * 0.55;
    });
  });

  return (
    <group name="reactor-core" position={[0, 0, 0]}>
      {/* Base steel pedestal (matches cylinder collider radius 1.85) */}
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow frustumCulled={false}>
        <cylinderGeometry args={[1.82, 1.86, 0.44, 32]} />
        <meshStandardMaterial color="#344047" roughness={0.42} metalness={0.72} />
      </mesh>
      <mesh position={[0, 0.46, 0]} frustumCulled={false}>
        <cylinderGeometry args={[1.64, 1.76, 0.06, 32]} />
        <meshStandardMaterial color="#4C5B63" roughness={0.38} metalness={0.78} />
      </mesh>
      {/* Subtle Chemical Yellow caution ring on base */}
      <mesh position={[0, 0.06, 0]} frustumCulled={false}>
        <cylinderGeometry args={[1.87, 1.87, 0.09, 32]} />
        <meshStandardMaterial color="#D4A017" roughness={0.5} metalness={0.25} />
      </mesh>
      {/* Glowing cyan base emitter ring */}
      <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
        <torusGeometry args={[1.38, 0.055, 12, 48]} />
        <meshStandardMaterial
          color="#7DD3FC"
          emissive="#0EA5E9"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>

      {/* Upper crown anchored cleanly into the ceiling */}
      <mesh position={[0, height - 0.42, 0]} frustumCulled={false}>
        <cylinderGeometry args={[1.86, 1.78, 0.84, 32]} />
        <meshStandardMaterial color="#344047" roughness={0.42} metalness={0.72} />
      </mesh>
      <mesh position={[0, height - 0.86, 0]} rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
        <torusGeometry args={[1.48, 0.05, 12, 48]} />
        <meshStandardMaterial
          color="#7DD3FC"
          emissive="#0EA5E9"
          emissiveIntensity={1.9}
          toneMapped={false}
        />
      </mesh>

      {/* Instanced base & crown anchor bolts */}
      <instancedMesh ref={boltsRef} args={[undefined, undefined, 24]} frustumCulled={false}>
        <cylinderGeometry args={[0.045, 0.045, 0.06, 6]} />
        <meshStandardMaterial color="#8A9BA3" roughness={0.35} metalness={0.85} />
      </instancedMesh>

      {/* Instanced vertical containment tension struts */}
      <instancedMesh ref={strutsRef} args={[undefined, undefined, 4]} frustumCulled={false}>
        <boxGeometry args={[0.08, 4.18, 0.1]} />
        <meshStandardMaterial color="#4C5B63" roughness={0.4} metalness={0.78} />
      </instancedMesh>

      {/* Glass containment cylinder */}
      <mesh position={[0, 2.55, 0]} frustumCulled={false}>
        <cylinderGeometry args={[1.56, 1.56, 4.1, 36, 1, true]} />
        <meshStandardMaterial
          color="#BAE6FD"
          emissive="#0284C7"
          emissiveIntensity={0.22}
          transparent
          opacity={0.18}
          roughness={0.12}
          metalness={0.15}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Inner rising containment rings */}
      <mesh
        ref={risingRing1Ref}
        position={[0, 1.2, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        frustumCulled={false}
      >
        <torusGeometry args={[1.28, 0.018, 8, 48]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <mesh
        ref={risingRing2Ref}
        position={[0, 2.4, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        frustumCulled={false}
      >
        <torusGeometry args={[1.28, 0.018, 8, 48]} />
        <meshBasicMaterial color="#7DD3FC" transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <mesh
        ref={risingRing3Ref}
        position={[0, 3.6, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        frustumCulled={false}
      >
        <torusGeometry args={[1.28, 0.018, 8, 48]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.4} depthWrite={false} />
      </mesh>

      {/* Billboard Core Hologram shader plane */}
      <mesh
        ref={billboardRef}
        position={[0, 2.28, 0]}
        material={hologramMaterial}
        frustumCulled={false}
      >
        <planeGeometry args={[1.95, 2.95]} />
      </mesh>

      {/* Cyan core illumination */}
      <pointLight position={[0, 2.3, 0]} intensity={2.6} distance={11} decay={2} color="#38BDF8" />
    </group>
  );
}
