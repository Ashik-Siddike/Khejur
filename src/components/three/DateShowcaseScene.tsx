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
import bowlLayoutsJson from "@/lib/bowlLayouts.json";
import { WebGLGuard } from "./WebGLGuard";

const DRACO_PATH = "/draco/";
const BOWL_PATH = "/models/showcase/glass_bowl.glb?v=5";

const MODEL_PATHS: Record<DateSkinId, string> = {
  medjool: "/models/showcase/medjool.glb?v=6",
  ajwa: "/models/showcase/ajwa.glb?v=6",
  sukkari: "/models/showcase/sukkari.glb?v=6",
  barhi: "/models/showcase/barhi.glb?v=5",
};

interface PhysicsDateSlot {
  pos: [number, number, number];
  quat: [number, number, number, number]; // [x, y, z, w]
  scale: number;
}

const BOWL_LAYOUTS = bowlLayoutsJson as Record<DateSkinId, PhysicsDateSlot[]>;

const CALYX_COLORS: Record<DateSkinId, string> = {
  medjool: "#3B1E10",
  ajwa: "#2E1911",
  sukkari: "#6D4115",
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
  const riseRef = useRef(active ? 0 : -0.14);
  const slots = BOWL_LAYOUTS[id];

  const parts = useMemo<ExtractedPart[]>(() => {
    const out: ExtractedPart[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const stdRaw = rawMat as THREE.MeshStandardMaterial;
        const isCalyx =
          stdRaw.name.toLowerCase().includes("calyx") ||
          mesh.name.toLowerCase().includes("calyx");

        let mat: THREE.Material;
        if (isCalyx) {
          const cMat = stdRaw.clone();
          cMat.map = null;
          cMat.color = new THREE.Color(CALYX_COLORS[id]);
          cMat.metalness = 0.0;
          cMat.roughness = 0.96;
          cMat.envMapIntensity = 0.14;
          cMat.needsUpdate = true;
          mat = cMat;
        } else {
          // Use MeshPhysicalMaterial so Medjool gets real sticky waxy glaze and Ajwa gets velvety leather sheen!
          const phys = new THREE.MeshPhysicalMaterial({
            name: stdRaw.name,
            map: stdRaw.map ?? null,
            normalMap: stdRaw.normalMap ?? null,
            roughnessMap: stdRaw.roughnessMap ?? null,
            color: new THREE.Color("#FFFFFF"),
            metalness: 0.0,
            roughness: stdRaw.roughnessMap ? 1.0 : stdRaw.roughness,
          });
          if (phys.map) phys.map.anisotropy = 4;
          if (phys.normalMap) {
            phys.normalScale =
              id === "ajwa"
                ? new THREE.Vector2(1.55, 1.55)
                : id === "medjool"
                ? new THREE.Vector2(1.4, 1.4)
                : id === "sukkari"
                ? new THREE.Vector2(1.38, 1.38)
                : new THREE.Vector2(1.0, 1.0);
          }
          if (id === "medjool") {
            phys.clearcoat = 0.62;
            phys.clearcoatRoughness = 0.14;
            phys.reflectivity = 0.72;
            phys.envMapIntensity = 1.38;
          } else if (id === "ajwa") {
            phys.clearcoat = 0.18;
            phys.clearcoatRoughness = 0.38;
            phys.sheen = 0.42;
            phys.sheenRoughness = 0.68;
            phys.sheenColor = new THREE.Color("#B8A08B");
            phys.reflectivity = 0.45;
            phys.envMapIntensity = 1.12;
          } else if (id === "barhi") {
            phys.clearcoat = 0.25;
            phys.clearcoatRoughness = 0.28;
            phys.envMapIntensity = 0.92;
          } else {
            phys.clearcoat = 0.48;
            phys.clearcoatRoughness = 0.14;
            phys.reflectivity = 0.65;
            phys.envMapIntensity = 1.18;
          }
          phys.needsUpdate = true;
          mat = phys;
        }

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
    const slotMat = new THREE.Matrix4();
    const finalMat = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();

    parts.forEach((part, pIdx) => {
      const inst = meshRefs.current[pIdx];
      if (!inst) return;
      slots.forEach((slot, sIdx) => {
        pos.set(slot.pos[0], slot.pos[1], slot.pos[2]);
        quat.set(slot.quat[0], slot.quat[1], slot.quat[2], slot.quat[3]);
        scl.set(slot.scale, slot.scale, slot.scale);
        slotMat.compose(pos, quat, scl);
        finalMat.multiplyMatrices(slotMat, part.localMatrix);
        inst.setMatrixAt(sIdx, finalMat);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
    });
  }, [parts, slots]);

  useEffect(() => {
    if (active) {
      riseRef.current = -0.10;
    }
  }, [active]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.pow(0.0018, dt);

    const targetScale = active ? 1 : 0.001;
    scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, targetScale, smooth);
    riseRef.current = THREE.MathUtils.lerp(riseRef.current, active ? 0 : -0.10, smooth);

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
          args={[part.geometry, part.material, slots.length]}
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
          opacity: isDark ? 0.22 : 0.18,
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

  return (
    <group>
      <primitive object={glassMesh} />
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
        intensity={isDark ? 1.15 : 1.28}
        color="#EFE0C6"
      />
      <directionalLight
        position={[0.0, 4.2, -5.0]}
        intensity={isDark ? 1.9 : 1.6}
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
        minPolarAngle={Math.PI * 0.14}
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
          camera={{ position: [0, 2.38, 5.15], fov: 34, near: 0.1, far: 40 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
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
