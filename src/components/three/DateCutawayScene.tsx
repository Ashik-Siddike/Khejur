"use client";

import React, { useMemo, useRef, useEffect, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  useGLTF,
  OrbitControls,
  AdaptiveDpr,
  Float,
  Environment,
  Lightformer,
} from "@react-three/drei";
import * as THREE from "three";
import type { CutawaySkinPreset } from "@/lib/datesData";
import { WebGLGuard } from "./WebGLGuard";

const DRACO_PATH = "/draco/";

interface DateCutawaySceneProps {
  openAmount: number;
  skin: CutawaySkinPreset;
  atmosphere: "dawn" | "maghrib";
  focusedPart: string | null;
}

/**
 * Loads the REAL Blender-sculpted photo-matched `date_cutaway.glb` (339 KB!)
 * featuring:
 *   - Date_Half_Left / Date_Half_Right (baked blistered Medjool pleats + honey-amber mesocarp cap)
 *   - Date_Endocarp_Left / Date_Endocarp_Right (flush papery parchment lining)
 *   - Date_Seed_Pit + Date_Seed_Hilum (real sculpted longitudinal ventral groove & pale hilum!)
 *   - Date_Hero_Stem (woody stubby fibrous pedicel!)
 */
function RealDateCutawayModel({
  openAmount,
  skin,
  atmosphere,
  focusedPart,
}: DateCutawaySceneProps) {
  const isDark = atmosphere === "maghrib";
  const { size, camera } = useThree();
  const isNarrow = size.width < 460;
  const gltf = useGLTF("/models/date_cutaway.glb", DRACO_PATH);

  const rootRef = useRef<THREE.Group>(null);
  const leftRef = useRef<THREE.Object3D | null>(null);
  const rightRef = useRef<THREE.Object3D | null>(null);
  const seedRef = useRef<THREE.Object3D | null>(null);
  const stemRef = useRef<THREE.Object3D | null>(null);

  const exocarpMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const pulpMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const endoMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const seedMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  // Clone cleanly so skin tint switching never mutates cached glTF
  const sceneClone = useMemo(() => {
    const clone = gltf.scene.clone(true);
    exocarpMatsRef.current = [];
    pulpMatsRef.current = [];
    endoMatsRef.current = [];
    seedMatRef.current = null;

    clone.traverse((child) => {
      if (child.name === "Date_Half_Left") leftRef.current = child;
      else if (child.name === "Date_Half_Right") rightRef.current = child;
      else if (child.name === "Date_Seed_Pit") seedRef.current = child;
      else if (child.name === "Date_Hero_Stem") stemRef.current = child;

      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const clonedMats = mats.map((m) => {
          const cm = (m as THREE.MeshStandardMaterial).clone();
          const lower = cm.name.toLowerCase();
          if (lower.includes("exocarp")) exocarpMatsRef.current.push(cm);
          else if (lower.includes("mesocarp")) pulpMatsRef.current.push(cm);
          else if (lower.includes("endocarp")) endoMatsRef.current.push(cm);
          else if (lower.includes("seed")) seedMatRef.current = cm;
          return cm;
        });
        mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
      }
    });
    return clone;
  }, [gltf.scene]);

  // Reset base colors cleanly per cultivar preset (Medjool stays pure baked 1:1!)
  useEffect(() => {
    const skinTint =
      skin.id === "medjool"
        ? new THREE.Color("#FFFFFF")
        : skin.id === "ajwa"
        ? new THREE.Color("#4A3631")
        : skin.id === "sukkari"
        ? new THREE.Color("#E3A85A")
        : new THREE.Color("#E8C44D"); // Barhi Khalal crisp golden!

    exocarpMatsRef.current.forEach((m) => {
      m.color.copy(skinTint);
      m.roughness = skin.id === "ajwa" ? 1.15 : skin.id === "barhi" ? 0.65 : 0.92;
      m.emissive.set(focusedPart === "exocarp" ? "#4F2914" : "#000000");
      m.emissiveIntensity = focusedPart === "exocarp" ? 0.35 : 0;
    });

    const pulpTint =
      skin.id === "medjool"
        ? new THREE.Color("#FFFFFF") // pure 1:1 hyper-realistic wet amber + white silky fiber texture!
        : skin.id === "ajwa"
        ? new THREE.Color("#8F6E65")
        : skin.id === "sukkari"
        ? new THREE.Color("#F0C886")
        : new THREE.Color("#EFE3A8");

    pulpMatsRef.current.forEach((m) => {
      m.color.copy(pulpTint);
      m.roughness = 1.0; // driven 1:1 by baked moist-flesh vs matte-fiber roughnessMap!
      m.envMapIntensity = 0.65;
      m.emissive.set(focusedPart === "mesocarp" ? "#6D280C" : "#000000");
      m.emissiveIntensity = focusedPart === "mesocarp" ? 0.2 : 0;
    });

    endoMatsRef.current.forEach((m) => {
      m.color.set(skin.endocarpColor);
      m.emissive.set(focusedPart === "endocarp" ? "#6C5639" : "#000000");
      m.emissiveIntensity = focusedPart === "endocarp" ? 0.35 : 0;
    });

    if (seedMatRef.current) {
      seedMatRef.current.color.set(skin.id === "medjool" ? "#FFFFFF" : skin.seedColor);
      seedMatRef.current.roughness = 1.0; // driven 1:1 by dry matte wood roughnessMap!
      seedMatRef.current.envMapIntensity = 0.45;
      seedMatRef.current.emissive.set(focusedPart === "seed" ? "#5E3A20" : "#000000");
      seedMatRef.current.emissiveIntensity = focusedPart === "seed" ? 0.28 : 0;
    }
  }, [skin, focusedPart]);

  useEffect(() => {
    return () => {
      sceneClone.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    };
  }, [sceneClone]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const ease = 1 - Math.pow(0.001, dt);

    if (rootRef.current) {
      const targetRotY = openAmount > 0.1 ? Math.sin(t * 0.28) * 0.26 : t * 0.26;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRotY,
        ease * 0.45
      );
    }

    const targetCamZ = isNarrow ? 7.6 : 6.2;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, ease * 0.6);

    const sep = openAmount * (isNarrow ? 0.8 : 0.92);
    const tiltOpen = openAmount * 0.34;

    if (leftRef.current) {
      leftRef.current.position.x = THREE.MathUtils.lerp(leftRef.current.position.x, -sep, ease);
      leftRef.current.rotation.y = THREE.MathUtils.lerp(leftRef.current.rotation.y, -tiltOpen, ease);
    }
    if (rightRef.current) {
      rightRef.current.position.x = THREE.MathUtils.lerp(rightRef.current.position.x, sep, ease);
      rightRef.current.rotation.y = THREE.MathUtils.lerp(rightRef.current.rotation.y, tiltOpen, ease);
    }
    if (seedRef.current) {
      const tz = openAmount * 0.26;
      const sc = focusedPart === "seed" ? 1.15 : 0.98 + openAmount * 0.08;
      seedRef.current.position.z = THREE.MathUtils.lerp(seedRef.current.position.z, tz, ease);
      seedRef.current.scale.lerp(new THREE.Vector3(sc, sc, sc), ease);
      seedRef.current.rotation.y = Math.sin(t * 0.5) * 0.14 * openAmount;
    }
    if (stemRef.current) {
      stemRef.current.position.y = THREE.MathUtils.lerp(
        stemRef.current.position.y,
        openAmount * 0.36,
        ease
      );
    }
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.55 : 0.9} color={isDark ? "#DFC4A0" : "#F5E7CE"} />
      <directionalLight position={[-4.5, 5.5, 5]} intensity={isDark ? 2.1 : 2.6} color="#FCE4B8" />
      <directionalLight position={[4, 2, -5]} intensity={isDark ? 1.75 : 1.5} color="#D88735" />
      <pointLight position={[0, -1.6, 3.2]} intensity={0.9} color="#DC9B48" distance={8} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.6} position={[-3.5, 4, 4]} scale={[5, 5, 1]} color="#F9E5C1" />
        <Lightformer form="ring" intensity={1.8} position={[4, 2, -4]} scale={5} color="#DC9540" />
        <Lightformer form="rect" intensity={0.85} position={[0, -4, 2]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 8, 1]} color="#9F7245" />
      </Environment>

      <Float speed={1.15} rotationIntensity={0.07} floatIntensity={0.12}>
        <group
          ref={rootRef}
          position={[0, isNarrow ? -0.14 : -0.04, 0]}
          scale={
            isNarrow
              ? [skin.scale[0] * 0.86, skin.scale[1] * 0.86, skin.scale[2] * 0.86]
              : [skin.scale[0], skin.scale[1], skin.scale[2]]
          }
        >
          <primitive object={sceneClone} />
        </group>
      </Float>

      {/* Soft grounded museum shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.7, 0]}>
        <circleGeometry args={[2.0, 48]} />
        <meshStandardMaterial
          color={isDark ? "#1C120D" : "#BFA888"}
          transparent
          opacity={isDark ? 0.45 : 0.3}
          roughness={1}
        />
      </mesh>

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.72}
        rotateSpeed={0.62}
      />
    </>
  );
}

export function DateCutawayScene({
  openAmount,
  skin,
  atmosphere,
  focusedPart,
}: DateCutawaySceneProps) {
  const sep = openAmount * 52;
  const fallback = (
    <div className="w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 360 220" className="w-full max-w-[340px]" aria-hidden="true">
        <g transform={`translate(${-sep}, 0)`}>
          <path d="M180 28 C126 28, 98 68, 98 110 C98 152, 126 192, 180 192 Z" fill={skin.skinColor} />
          <path d="M180 38 C134 38, 108 72, 108 110 C108 148, 134 182, 180 182 Z" fill={skin.pulpOuter} />
        </g>
        <g transform={`translate(${sep}, 0)`}>
          <path d="M180 28 C234 28, 262 68, 262 110 C262 152, 234 192, 180 192 Z" fill={skin.skinColor} />
          <path d="M180 38 C226 38, 252 72, 252 110 C252 148, 226 182, 180 182 Z" fill={skin.pulpInner} />
        </g>
        <ellipse cx="180" cy="110" rx="18" ry="42" fill={skin.seedColor} />
      </svg>
    </div>
  );

  return (
    <WebGLGuard fallback={fallback}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0.14, 6.2], fov: 37 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
        className="w-full h-full touch-none"
      >
        <AdaptiveDpr pixelated />
        <Suspense fallback={null}>
          <RealDateCutawayModel
            openAmount={openAmount}
            skin={skin}
            atmosphere={atmosphere}
            focusedPart={focusedPart}
          />
        </Suspense>
      </Canvas>
    </WebGLGuard>
  );
}

useGLTF.preload("/models/date_cutaway.glb", DRACO_PATH);
