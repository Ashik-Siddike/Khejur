"use client";

import React, { Suspense, useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  useGLTF,
  OrbitControls,
  Environment,
  Lightformer,
  ContactShadows,
  AdaptiveDpr,
} from "@react-three/drei";
import * as THREE from "three";
import type { DateSkinId } from "@/lib/datesData";
import type { Atmosphere } from "@/components/SiteHeader";
import { WebGLGuard } from "./WebGLGuard";

const DRACO_PATH = "/draco/";
const BOWL_PATH = "/models/showcase/glass_bowl.glb?v=4";

const MODEL_PATHS: Record<DateSkinId, string> = {
  medjool: "/models/showcase/medjool.glb?v=4",
  ajwa: "/models/showcase/ajwa.glb?v=4",
  sukkari: "/models/showcase/sukkari.glb?v=4",
  barhi: "/models/showcase/barhi.glb?v=4",
};

// Authentic per-cultivar scale inside our 3.36-unit wide glass bowl (rim at y = 1.818)
const CULTIVAR_SCALE: Record<DateSkinId, number> = {
  medjool: 0.62,
  ajwa: 0.64,
  sukkari: 0.63,
  barhi: 0.54, // barhi.glb is slightly wider (1.27 vs ~1.00)
};

// Deterministic 26-date layered nestled packing strictly inside Bowl_01's measured Y-up cavity.
// Local date axis is Y (upright), so rotX near PI/2 lays each date organically on its side/diagonal.
interface DateSlot {
  pos: [number, number, number];
  rot: [number, number, number];
  scaleJitter: number;
}

const BOWL_SLOTS: DateSlot[] = [
  // Layer 1 — resting deep inside the curved bottom floor (y = 0.36..0.52, inner R <= 0.68)
  { pos: [0.02, 0.36, -0.02], rot: [1.54, 0.35, 0.14], scaleJitter: 1.03 },
  { pos: [0.54, 0.49, -0.22], rot: [1.38, 1.25, -0.28], scaleJitter: 0.96 },
  { pos: [-0.53, 0.48, -0.18], rot: [1.34, 2.18, 0.25], scaleJitter: 0.98 },
  { pos: [0.16, 0.50, 0.52], rot: [1.44, 0.82, 0.18], scaleJitter: 0.96 },
  { pos: [-0.22, 0.51, -0.51], rot: [1.36, 2.86, -0.22], scaleJitter: 0.98 },
  { pos: [0.44, 0.54, 0.40], rot: [1.28, 1.94, 0.22], scaleJitter: 0.95 },

  // Layer 2 — mid belly hugging the curved glass wall (y = 0.84..1.02, inner R <= 0.90)
  { pos: [0.80, 0.86, 0.26], rot: [1.26, 0.58, 0.34], scaleJitter: 1.01 },
  { pos: [-0.80, 0.87, 0.22], rot: [1.30, 1.92, -0.32], scaleJitter: 0.99 },
  { pos: [0.76, 0.92, -0.38], rot: [1.36, 2.58, -0.22], scaleJitter: 1.03 },
  { pos: [-0.70, 0.90, -0.46], rot: [1.24, 0.26, 0.30], scaleJitter: 0.97 },
  { pos: [0.05, 0.91, -0.82], rot: [1.46, 1.62, 0.15], scaleJitter: 1.00 },
  { pos: [-0.02, 0.90, 0.82], rot: [1.38, 3.04, -0.18], scaleJitter: 1.02 },
  { pos: [0.06, 0.88, 0.02], rot: [1.56, 1.08, 0.10], scaleJitter: 1.04 },

  // Layer 3 — full shoulder nestled right at the rim line (y = 1.24..1.42, inner R <= 1.02)
  { pos: [0.86, 1.28, -0.04], rot: [1.24, 1.54, 0.28], scaleJitter: 1.03 },
  { pos: [-0.84, 1.30, -0.08], rot: [1.28, 1.76, -0.28], scaleJitter: 1.01 },
  { pos: [0.46, 1.33, -0.74], rot: [1.30, 2.34, 0.24], scaleJitter: 0.99 },
  { pos: [-0.44, 1.31, -0.72], rot: [1.36, 0.74, -0.22], scaleJitter: 1.02 },
  { pos: [0.44, 1.31, 0.72], rot: [1.28, 0.18, -0.26], scaleJitter: 1.04 },
  { pos: [-0.46, 1.29, 0.72], rot: [1.34, 2.66, 0.24], scaleJitter: 0.97 },
  { pos: [0.04, 1.32, -0.10], rot: [1.52, 2.04, 0.16], scaleJitter: 1.01 },
  { pos: [0.22, 1.36, 0.34], rot: [1.46, 0.92, -0.18], scaleJitter: 0.98 },

  // Layer 4 — appetizing heaped crown peeking gently above the crystal rim (y = 1.62..1.94)
  { pos: [0.48, 1.65, -0.22], rot: [1.38, 0.56, -0.24], scaleJitter: 1.05 },
  { pos: [-0.46, 1.67, -0.24], rot: [1.36, 2.16, 0.26], scaleJitter: 1.02 },
  { pos: [0.02, 1.64, 0.44], rot: [1.44, 1.40, 0.16], scaleJitter: 1.03 },
  { pos: [-0.14, 1.81, 0.08], rot: [1.50, 2.68, -0.12], scaleJitter: 1.00 },
  { pos: [0.16, 1.91, -0.12], rot: [1.48, 0.88, 0.14], scaleJitter: 1.04 },
];

const CALYX_COLORS: Record<DateSkinId, string> = {
  medjool: "#3D2413",
  ajwa: "#331D12",
  sukkari: "#6E431E",
  barhi: "#6D5E26",
};

interface ExtractedPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  localMatrix: THREE.Matrix4;
}

function InstancedDatePile({
  id,
  active,
}: {
  id: DateSkinId;
  active: boolean;
}) {
  const { scene } = useGLTF(MODEL_PATHS[id], DRACO_PATH);
  const groupRef = useRef<THREE.Group>(null);
  const scaleRef = useRef(active ? 1 : 0.001);
  const riseRef = useRef(active ? 0 : -0.18);

  const parts = useMemo<ExtractedPart[]>(() => {
    const out: ExtractedPart[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const mat = rawMat.clone() as THREE.MeshStandardMaterial;
        const isCalyx =
          mat.name.toLowerCase().includes("calyx") ||
          mesh.name.toLowerCase().includes("calyx");

        mat.metalness = 0.0;
        if (isCalyx) {
          // Ground calyx caps into natural matte woody tones so they never read as bright stickers
          mat.map = null;
          mat.color = new THREE.Color(CALYX_COLORS[id]);
          mat.roughness = 0.96;
          mat.envMapIntensity = 0.15;
        } else {
          // Keep baked photographic roughnessMap authoritative (multiplier = 1.0!)
          if (mat.roughnessMap) {
            mat.roughness = 1.0;
          }
          if (mat.map) {
            mat.map.anisotropy = 4;
          }
          // Subtle matte-satin organic reflection so dates look real, NEVER glossy plastic!
          mat.envMapIntensity = id === "ajwa" ? 0.55 : id === "barhi" ? 0.95 : 0.68;
          // Preserve faint natural velvety bloom on Ajwa / rich amber lift on Medjool
          if (id === "ajwa") {
            mat.color = new THREE.Color("#F4ECE6");
          } else {
            mat.color = new THREE.Color("#FFFFFF");
          }
        }
        mat.needsUpdate = true;

        out.push({
          geometry: mesh.geometry,
          material: mat,
          localMatrix: mesh.matrixWorld.clone(),
        });
      }
    });
    return out;
  }, [scene, id]);

  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);

  useEffect(() => {
    const baseScale = CULTIVAR_SCALE[id];
    const slotMat = new THREE.Matrix4();
    const finalMat = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();

    parts.forEach((part, pIdx) => {
      const inst = meshRefs.current[pIdx];
      if (!inst) return;
      BOWL_SLOTS.forEach((slot, sIdx) => {
        pos.set(slot.pos[0], slot.pos[1], slot.pos[2]);
        euler.set(slot.rot[0], slot.rot[1], slot.rot[2], "XYZ");
        quat.setFromEuler(euler);
        const s = baseScale * slot.scaleJitter;
        scl.set(s, s, s);
        slotMat.compose(pos, quat, scl);
        finalMat.multiplyMatrices(slotMat, part.localMatrix);
        inst.setMatrixAt(sIdx, finalMat);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
    });
  }, [parts, id]);

  useEffect(() => {
    if (active) {
      riseRef.current = -0.14;
    }
  }, [active]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.pow(0.0018, dt);

    const targetScale = active ? 1 : 0.001;
    scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, targetScale, smooth);
    riseRef.current = THREE.MathUtils.lerp(riseRef.current, active ? 0 : -0.14, smooth);

    g.scale.setScalar(scaleRef.current);
    g.position.y = riseRef.current;
    g.visible = scaleRef.current > 0.025;
  });

  return (
    <group ref={groupRef}>
      {parts.map((part, pIdx) => (
        <instancedMesh
          key={`${id}-${pIdx}`}
          ref={(el) => {
            meshRefs.current[pIdx] = el;
          }}
          args={[part.geometry, part.material, BOWL_SLOTS.length]}
          renderOrder={1}
        />
      ))}
    </group>
  );
}

function CrystalGlassBowl({ atmosphere }: { atmosphere: Atmosphere }) {
  const { scene } = useGLTF(BOWL_PATH, DRACO_PATH);
  const isDark = atmosphere === "maghrib";

  const glassMesh = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.renderOrder = 3;
        mesh.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(isDark ? "#EDE1CE" : "#F3EBDC"),
          transparent: true,
          opacity: isDark ? 0.24 : 0.20,
          roughness: 0.06,
          metalness: 0.06,
          reflectivity: 0.95,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: isDark ? 2.4 : 2.15,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
      }
    });
    return clone;
  }, [scene, isDark]);

  // Crisp subtle edge rim + warm glass base thickness accent so the bowl contour reads unmistakably!
  return (
    <group>
      <primitive object={glassMesh} />
      {/* Subtle rim ring highlight seated right at Bowl_01 rim (y = 1.812, r = 1.645) */}
      <mesh position={[0, 1.812, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
        <torusGeometry args={[1.64, 0.018, 12, 72]} />
        <meshPhysicalMaterial
          color={isDark ? "#E7C58F" : "#F4ECDC"}
          transparent
          opacity={isDark ? 0.52 : 0.58}
          roughness={0.08}
          metalness={0.12}
          envMapIntensity={2.0}
          depthWrite={false}
        />
      </mesh>
      {/* Subtle thick glass base refraction disc */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
        <circleGeometry args={[0.92, 48]} />
        <meshBasicMaterial
          color={isDark ? "#1C110A" : "#B8A589"}
          transparent
          opacity={isDark ? 0.34 : 0.26}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

interface DateShowcaseStageProps {
  activeId: DateSkinId;
  atmosphere: Atmosphere;
  isInteracting: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number; inside: boolean }>;
}

function ShowcaseWorld({
  activeId,
  atmosphere,
  isInteracting,
  pointerRef,
}: DateShowcaseStageProps) {
  const isDark = atmosphere === "maghrib";
  const { size } = useThree();
  const bowlRigRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const g = bowlRigRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const smooth = 1 - Math.pow(0.002, dt);

    const isCompact = size.width < 460;
    const baseScale = isCompact ? 0.84 : 0.96;
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, baseScale, smooth));

    // Gentle living hover tilt responsive to pointer — calm, museum-weight!
    const px = pointerRef.current.inside ? pointerRef.current.x : 0;
    const py = pointerRef.current.inside ? pointerRef.current.y : 0;

    g.rotation.x = THREE.MathUtils.lerp(
      g.rotation.x,
      -py * 0.14 + Math.sin(t * 0.9) * 0.015,
      smooth
    );
    g.rotation.z = THREE.MathUtils.lerp(
      g.rotation.z,
      -px * 0.12 + Math.cos(t * 0.75) * 0.012,
      smooth
    );
    g.position.y = THREE.MathUtils.lerp(g.position.y, -0.96 + Math.sin(t * 1.15) * 0.025, smooth);
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.56 : 0.80} color={isDark ? "#E6CBA5" : "#F6ECDA"} />
      <directionalLight
        position={[-4.5, 6.2, 5.2]}
        intensity={isDark ? 2.15 : 2.55}
        color={isDark ? "#ECC07E" : "#FFF2DC"}
      />
      <directionalLight
        position={[4.8, 3.0, 2.8]}
        intensity={isDark ? 1.10 : 1.25}
        color="#EFE0C6"
      />
      <directionalLight
        position={[0.0, 4.2, -5.0]}
        intensity={isDark ? 1.85 : 1.55}
        color="#F1C37E"
      />

      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.0}
          position={[-4.2, 4.5, 3.8]}
          scale={[3.2, 7.0, 1]}
          color="#FCF4E6"
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[4.6, 3.6, 2.6]}
          scale={[2.2, 6.0, 1]}
          color="#F5DFB6"
        />
        <Lightformer
          form="ring"
          intensity={1.6}
          position={[0, 6.5, -2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={7}
          color="#F0CA8C"
        />
        <Lightformer
          form="rect"
          intensity={0.55}
          position={[0, -4, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[10, 10, 1]}
          color="#9A7450"
        />
      </Environment>

      <group ref={bowlRigRef} position={[0, -0.96, 0]}>
        {(["medjool", "ajwa", "sukkari", "barhi"] as DateSkinId[]).map((id) => (
          <InstancedDatePile key={id} id={id} active={activeId === id} />
        ))}
        <CrystalGlassBowl atmosphere={atmosphere} />
      </group>

      <ContactShadows
        position={[0, -1.01, 0]}
        opacity={isDark ? 0.62 : 0.36}
        scale={6.2}
        blur={2.2}
        far={3.5}
        color={isDark ? "#120A06" : "#4E3421"}
      />

      <OrbitControls
        makeDefault
        target={[0, 0.05, 0]}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.8}
        autoRotate={!isInteracting}
        autoRotateSpeed={0.85}
        minPolarAngle={Math.PI * 0.16}
        maxPolarAngle={Math.PI * 0.49}
      />
    </>
  );
}

interface DateShowcaseSceneProps {
  activeId: DateSkinId;
  atmosphere: Atmosphere;
  isHovering: boolean;
  onDragChange: (dragging: boolean) => void;
}

export function DateShowcaseScene({
  activeId,
  atmosphere,
  isHovering,
  onDragChange,
}: DateShowcaseSceneProps) {
  const pointerRef = useRef({ x: 0, y: 0, inside: false });

  return (
    <WebGLGuard fallback={null}>
      <div
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
          pointerRef.current.x = THREE.MathUtils.clamp(x, -1, 1);
          pointerRef.current.y = THREE.MathUtils.clamp(y, -1, 1);
          pointerRef.current.inside = true;
        }}
        onPointerLeave={() => {
          pointerRef.current.inside = false;
          onDragChange(false);
        }}
        onPointerDown={() => onDragChange(true)}
        onPointerUp={() => onDragChange(false)}
        onPointerCancel={() => onDragChange(false)}
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 2.25, 5.25], fov: 34, near: 0.1, far: 40 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
        >
          <AdaptiveDpr pixelated />
          <Suspense fallback={null}>
            <ShowcaseWorld
              activeId={activeId}
              atmosphere={atmosphere}
              isInteracting={isHovering}
              pointerRef={pointerRef}
            />
          </Suspense>
        </Canvas>
      </div>
    </WebGLGuard>
  );
}

useGLTF.preload(BOWL_PATH, DRACO_PATH);
useGLTF.preload(MODEL_PATHS.medjool, DRACO_PATH);
useGLTF.preload(MODEL_PATHS.ajwa, DRACO_PATH);
useGLTF.preload(MODEL_PATHS.sukkari, DRACO_PATH);
useGLTF.preload(MODEL_PATHS.barhi, DRACO_PATH);
