"use client";

import React, { useMemo, useRef, useEffect, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, AdaptiveDpr, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import kadiData from "@/lib/kadiPositions.json";
import { WebGLGuard } from "./WebGLGuard";
import { OasisSoilGround } from "./OasisSoilGround";

const DRACO_PATH = "/draco/";

const HERO_SLOT = new THREE.Vector3(
  kadiData.heroSlot[0],
  kadiData.heroSlot[1],
  kadiData.heroSlot[2]
);
const SIBLING_HERO_SCALE = kadiData.heroScale; // exact 1:1 size with bunch siblings (~0.029)
const FINAL_TRAVEL_SCALE = 0.34; // full hero size after reaching the foot of the tree

interface CinematicOasisWorldProps {
  heroProgressRef: React.MutableRefObject<number>;
  pageProgressRef: React.MutableRefObject<number>;
  ripeningVisibleRef: React.MutableRefObject<boolean>;
  anatomyVisibleRef: React.MutableRefObject<boolean>;
  oasisVisibleRef: React.MutableRefObject<boolean>;
  iftarProgressRef: React.MutableRefObject<number>;
  iftarActiveRef: React.MutableRefObject<boolean>;
  iftarPastRef: React.MutableRefObject<boolean>;
  iftarBowlNdcRef: React.MutableRefObject<{ x: number; y: number }>;
  atmosphere: "dawn" | "maghrib";
  maskLeftForHero: boolean;
  isMobileLayout: boolean;
}

function PollenAtmosphere({ isDark }: { isDark: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const count = 85;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = Math.random() * 9 - 0.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.015;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        color={isDark ? "#E5AE58" : "#C9964B"}
        transparent
        opacity={isDark ? 0.42 : 0.28}
        depthWrite={false}
      />
    </points>
  );
}

/** Helper: injects a 0-cost GPU ripening stage ramp (0=unripe Kimri green → 0.42=golden Khalal → 0.74=honey Rutab → 1.0=Tamr mahogany) */
function attachRipeningShader(
  mat: THREE.MeshStandardMaterial,
  ripenUniform: { value: number }
) {
  mat.customProgramCacheKey = () => "mc-kadi-ripen-v1";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRipen = ripenUniform;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uRipen;`
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
{
  float mcLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  float mcTone = clamp(0.55 + mcLuma * 2.15, 0.40, 1.35);
  // Linear RGB targets: fresh unripe Kimri green -> sun-gold Khalal -> honey Rutab -> baked Tamr texture
  vec3 mcKimri = vec3(0.11, 0.27, 0.024) * mcTone;
  vec3 mcKhalal = vec3(0.66, 0.34, 0.020) * mcTone;
  vec3 mcRutab = mix(mcKhalal, diffuseColor.rgb * vec3(1.22, 0.92, 0.68), 0.62);
  vec3 mcCol = uRipen < 0.42
    ? mix(mcKimri, mcKhalal, smoothstep(0.0, 0.42, uRipen))
    : (uRipen < 0.74
        ? mix(mcKhalal, mcRutab, smoothstep(0.42, 0.74, uRipen))
        : mix(mcRutab, diffuseColor.rgb, smoothstep(0.74, 1.0, uRipen)));
  diffuseColor.rgb = mcCol;
}`
      );
  };
  mat.needsUpdate = true;
}

/**
 * Renders ALL 1,414 sibling bunch dates as ONE GPU InstancedMesh
 * using `date_sibling.glb` (103 KB!) matching our Hero Date 1:1.
 * Ripens smoothly from unripe Kimri green -> Khalal gold -> Tamr mahogany with 0 extra draw calls!
 */
function RealKadiInstancedBunch({
  palmOpacityRef,
  ripenUniformRef,
}: {
  palmOpacityRef: React.MutableRefObject<number>;
  ripenUniformRef: React.MutableRefObject<{ value: number }>;
}) {
  const sibGltf = useGLTF("/models/date_sibling.glb", DRACO_PATH);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const wasTransRef = useRef(false);

  const { geometry, material } = useMemo(() => {
    let foundGeo: THREE.BufferGeometry | null = null;
    let foundMat: THREE.MeshStandardMaterial | null = null;
    sibGltf.scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !foundGeo) {
        const m = child as THREE.Mesh;
        foundGeo = m.geometry;
        const orig = (
          Array.isArray(m.material) ? m.material[0] : m.material
        ) as THREE.MeshStandardMaterial;
        foundMat = orig.clone();
        foundMat.roughness = 0.76;
        foundMat.metalness = 0.0;
        foundMat.vertexColors = false;
        foundMat.transparent = false;
        foundMat.opacity = 1;
        attachRipeningShader(foundMat, ripenUniformRef.current);
      }
    });
    return {
      geometry: foundGeo ?? new THREE.SphereGeometry(0.6, 8, 8),
      material: foundMat ?? new THREE.MeshStandardMaterial({ color: "#8C421C" }),
    };
  }, [sibGltf.scene, ripenUniformRef]);

  useFrame(() => {
    const op = THREE.MathUtils.clamp(palmOpacityRef.current, 0, 1);
    const needTrans = op < 0.995;
    if (needTrans !== wasTransRef.current) {
      material.transparent = needTrans;
      material.needsUpdate = true;
      wasTransRef.current = needTrans;
    }
    material.opacity = op;
    material.depthWrite = op > 0.35;
  });

  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // Neutral subtle luminance variation so Kimri green, Khalal gold & Tamr mahogany all stay pure & organic!
    const palette = [
      new THREE.Color("#FFFFFF"),
      new THREE.Color("#F3EFE6"),
      new THREE.Color("#E8E2D5"),
      new THREE.Color("#FAF6EE"),
      new THREE.Color("#DFD8C9"),
    ];

    kadiData.siblings.forEach((entry, i) => {
      const [x, y, z, s, mIdx] = entry;
      dummy.position.set(x, y, z);
      dummy.rotation.set(
        Math.sin(i * 1.73) * 0.34,
        (i * 2.39996) % (Math.PI * 2),
        Math.cos(i * 1.31) * 0.34
      );
      const scaleJitter = 0.94 + ((i * 7) % 10) * 0.018;
      dummy.scale.setScalar(s * 1.1 * scaleJitter);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      const pIdx = mIdx === 0 ? i % 2 : i % palette.length;
      color.copy(palette[pIdx]);
      color.multiplyScalar(0.90 + ((i * 13) % 10) * 0.022);
      inst.setColorAt(i, color);
    });

    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, []);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, kadiData.siblings.length]}
      frustumCulled={false}
    />
  );
}

function RealPalmAndHeroDate({
  heroProgressRef,
  pageProgressRef,
  ripeningVisibleRef,
  anatomyVisibleRef,
  oasisVisibleRef,
  iftarProgressRef,
  iftarActiveRef,
  iftarPastRef,
  iftarBowlNdcRef,
  atmosphere,
}: CinematicOasisWorldProps) {
  const isDark = atmosphere === "maghrib";
  const { camera, size } = useThree();

  const palmGltf = useGLTF("/models/palm_hero.glb", DRACO_PATH);
  const dateGltf = useGLTF("/models/date_hero.glb", DRACO_PATH);

  const palmGroupRef = useRef<THREE.Group>(null);
  const soilGroupRef = useRef<THREE.Group>(null);
  const attachedHeroRef = useRef<THREE.Group>(null);
  const fallingDateRef = useRef<THREE.Group>(null);
  const attachedMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const palmMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const palmOpacityRef = useRef(1);
  const palmWasTransRef = useRef(false);
  const ripenUniformRef = useRef({ value: 0 });
  const lookTargetRef = useRef(new THREE.Vector3(-1.45, 3.85, 0.2));

  // Keep smooth continuous detach position locked once hp crosses 0.56 (prevents any snap/pop!)
  const detachAnchorRef = useRef(HERO_SLOT.clone());
  const wasDetachedRef = useRef(false);
  const preIftarAnchorRef = useRef(new THREE.Vector3(1.5, 0.6, 0.1));
  const wasInIftarRef = useRef(false);

  const palmScene = useMemo(() => {
    const clone = palmGltf.scene.clone(true);
    const mats: THREE.MeshStandardMaterial[] = [];
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        const origMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const cloned = origMats.map((m) => {
          if (!m) return m;
          const std = (m as THREE.MeshStandardMaterial).clone();
          if (std.name.toLowerCase().includes("lft")) {
            std.alphaTest = 0.42;
            std.side = THREE.DoubleSide;
            std.transparent = false;
            std.roughness = 0.72;
          } else if (std.name.toLowerCase().includes("trunk")) {
            std.roughness = 0.92;
          }
          std.opacity = 1;
          mats.push(std);
          return std;
        });
        mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
      }
    });
    palmMatsRef.current = mats;
    return clone;
  }, [palmGltf.scene]);

  const attachedDateScene = useMemo(() => {
    const clone = dateGltf.scene.clone(true);
    attachedMatsRef.current = [];
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        if (mat.name.toLowerCase().includes("exocarp") || child.name.toLowerCase().includes("body")) {
          mat.roughness = 0.76;
          mat.metalness = 0.0;
          attachRipeningShader(mat, ripenUniformRef.current);
          attachedMatsRef.current.push(mat);
        }
        mesh.material = mat;
      }
    });
    return clone;
  }, [dateGltf.scene]);

  const fallingMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const fallingDateScene = useMemo(() => {
    const clone = dateGltf.scene.clone(true);
    fallingMatsRef.current = [];
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const origMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const clonedMats = origMats.map((m) => {
          const cm = (m as THREE.MeshStandardMaterial).clone();
          cm.transparent = true;
          cm.opacity = 1;
          cm.depthWrite = true;
          fallingMatsRef.current.push(cm);
          return cm;
        });
        mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
      }
    });
    return clone;
  }, [dateGltf.scene]);

  useEffect(() => {
    return () => {
      palmMatsRef.current.forEach((m) => m.dispose());
      attachedMatsRef.current.forEach((m) => m.dispose());
      fallingMatsRef.current.forEach((m) => m.dispose());
    };
  }, []);

  const colKhalal = useMemo(() => new THREE.Color("#F5C878"), []);
  const colRutab = useMemo(() => new THREE.Color("#E8A776"), []);
  const colTamr = useMemo(() => new THREE.Color("#FFFFFF"), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const tmpCamPos = useMemo(() => new THREE.Vector3(), []);
  const tmpCamLook = useMemo(() => new THREE.Vector3(), []);
  const tmpWorld = useMemo(() => new THREE.Vector3(), []);

  /**
   * 5-PHASE CONTINUOUS CINEMA TIMELINE (hp: 0.00 -> 1.00):
   *   0.00 - 0.24 : Distance HD Palm on right, Muslim Corner calm on left
   *   0.24 - 0.44 : Smooth sweeping push-in into the right-side golden kadi
   *   0.44 - 0.56 : Intimate hold — blended hero date ripens inside bunch
   *   0.56 - 0.94 : SLOW, CONTINUOUS GRAVITY FALL right down past the palm's
   *                 golden bunch, dried fronds, and trunk to the ground!
   *                 Date smoothly grows from 0.029 -> 0.34 (original hero size!)
   *                 while camera tracks downward beside it — ZERO jump/teleport!
   *   0.94 - 1.00 : Seamless handoff into #ripening traveling mode!
   */
  // Desktop camera keyframes (palm + rooted oasis soil framed right, copy left)
  const camDistPos = useMemo(() => new THREE.Vector3(-2.45, 4.05, 14.65), []);
  const camDistLook = useMemo(() => new THREE.Vector3(-1.45, 3.55, 0.2), []);
  const camMidPos = useMemo(() => new THREE.Vector3(-0.85, 4.75, 4.3), []);
  const camMidLook = useMemo(() => new THREE.Vector3(-0.42, 4.62, 1.15), []);
  const camClosePos = useMemo(() => new THREE.Vector3(0.1, 4.66, 2.02), []);
  const camCloseLook = useMemo(() => new THREE.Vector3(0.18, 4.64, 1.43), []);
  const camBasePos = useMemo(() => new THREE.Vector3(-0.2, 0.85, 6.4), []);
  const camBaseLook = useMemo(() => new THREE.Vector3(-0.65, 0.72, 1.1), []);

  // Portrait / Mobile camera keyframes (full majestic palm centered in UPPER half, copy in bottom half!)
  const mobDistPos = useMemo(() => new THREE.Vector3(0.15, 2.75, 19.6), []);
  const mobDistLook = useMemo(() => new THREE.Vector3(0.1, 2.35, 0.0), []);
  const mobMidPos = useMemo(() => new THREE.Vector3(0.42, 4.35, 6.6), []);
  const mobMidLook = useMemo(() => new THREE.Vector3(0.62, 4.15, 1.35), []);
  const mobClosePos = useMemo(() => new THREE.Vector3(0.68, 4.55, 2.85), []);
  const mobCloseLook = useMemo(() => new THREE.Vector3(0.76, 4.42, 1.43), []);
  const mobBasePos = useMemo(() => new THREE.Vector3(0.15, 1.15, 8.8), []);
  const mobBaseLook = useMemo(() => new THREE.Vector3(0.15, 0.65, 1.35), []);

  // Traveling camera frame after leaving #canopy
  const camTravelPos = useMemo(() => new THREE.Vector3(0.0, 0.0, 5.2), []);
  const camTravelLook = useMemo(() => new THREE.Vector3(0.0, 0.0, 0.0), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    // Ultra-silky exponential follow
    const smooth = 1 - Math.pow(0.004, dt);

    const hp = THREE.MathUtils.clamp(heroProgressRef.current, 0, 1);
    const pp = THREE.MathUtils.clamp(pageProgressRef.current, 0, 1);
    const inRipening = ripeningVisibleRef.current;
    const inAnatomy = anatomyVisibleRef.current;
    const inOasis = oasisVisibleRef.current;
    const iftarP = THREE.MathUtils.clamp(iftarProgressRef.current, 0, 1);
    const inIftar = iftarActiveRef.current;
    const pastIftar = iftarPastRef.current;

    // Responsive portrait detection directly from WebGL canvas aspect (works on resize/rotation instantaneously!)
    const aspect = Math.max(0.4, size.width / Math.max(1, size.height));
    const isPortrait = aspect < 0.88;
    const travelHalfH = Math.tan(THREE.MathUtils.degToRad(36 * 0.5)) * (camTravelPos.z - 0.1);
    const travelHalfW = travelHalfH * aspect;
    const activeTravelScale = isPortrait ? 0.22 : FINAL_TRAVEL_SCALE;

    const dPos = isPortrait ? mobDistPos : camDistPos;
    const dLook = isPortrait ? mobDistLook : camDistLook;
    const mPos = isPortrait ? mobMidPos : camMidPos;
    const mLook = isPortrait ? mobMidLook : camMidLook;
    const cPos = isPortrait ? mobClosePos : camClosePos;
    const cLook = isPortrait ? mobCloseLook : camCloseLook;
    const bPos = isPortrait ? mobBasePos : camBasePos;
    const bLook = isPortrait ? mobBaseLook : camBaseLook;

    const setFallingOpacity = (op: number) => {
      const clamped = THREE.MathUtils.clamp(op, 0, 1);
      const dw = clamped > 0.9;
      for (const m of fallingMatsRef.current) {
        m.opacity = clamped;
        if (m.depthWrite !== dw) m.depthWrite = dw;
      }
    };

    // 1. NATURAL ORGANIC DESERT-WIND SWAY (trunk + fronds + 1,414 Medjool kadi dates + attached hero!)
    if (palmGroupRef.current) {
      const gustEnvelope = 0.65 + 0.35 * Math.sin(t * 0.26);
      palmGroupRef.current.rotation.z =
        (Math.sin(t * 0.56) * 0.022 +
          Math.sin(t * 1.19 + 0.7) * 0.011 +
          Math.sin(t * 2.13) * 0.004) *
        gustEnvelope;
      palmGroupRef.current.rotation.x =
        (Math.cos(t * 0.44) * 0.014 + Math.cos(t * 0.97 + 1.4) * 0.007) *
        gustEnvelope;

      // Smooth cinematic fade-out of the entire palm tree, bunch, and soil berm
      // as the hero date descends toward the end of #canopy (zero sudden snap!)
      const targetPalmOp = 1.0 - THREE.MathUtils.smoothstep(hp, 0.80, 0.985);
      palmOpacityRef.current = THREE.MathUtils.lerp(
        palmOpacityRef.current,
        targetPalmOp,
        1 - Math.pow(0.0005, dt)
      );
      if (hp >= 0.992 && palmOpacityRef.current < 0.01) {
        palmOpacityRef.current = 0;
      }
      const pOp = THREE.MathUtils.clamp(palmOpacityRef.current, 0, 1);
      const needPalmTrans = pOp < 0.995;
      if (needPalmTrans !== palmWasTransRef.current) {
        for (const m of palmMatsRef.current) {
          m.transparent = needPalmTrans;
          m.needsUpdate = true;
        }
        palmWasTransRef.current = needPalmTrans;
      }
      for (const m of palmMatsRef.current) {
        m.opacity = pOp;
        m.depthWrite = pOp > 0.35;
      }

      palmGroupRef.current.position.y = 0;
      palmGroupRef.current.visible = pOp > 0.006;
    }
    if (soilGroupRef.current) {
      const sOp = THREE.MathUtils.clamp(palmOpacityRef.current, 0, 1);
      soilGroupRef.current.visible = sOp > 0.006;
      soilGroupRef.current.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat && typeof mat.opacity === "number") {
            mat.opacity = sOp;
            mat.depthWrite = sOp > 0.35;
          }
        }
      });
    }

    // 2. RIPENING PROGRESS: ENTIRE BUNCH (1,414 siblings + attached hero date) ripens smoothly
    //    as you scroll closer: unripe Kimri green (hp=0.04) -> golden Khalal -> honey Rutab -> Tamr mahogany (hp=0.54)!
    const targetRipen = THREE.MathUtils.smoothstep(hp, 0.06, 0.54);
    ripenUniformRef.current.value = THREE.MathUtils.lerp(
      ripenUniformRef.current.value,
      targetRipen,
      1 - Math.pow(0.002, dt)
    );
    if (attachedHeroRef.current) {
      attachedHeroRef.current.position.copy(HERO_SLOT);
      attachedHeroRef.current.rotation.set(0.14, -0.35 + Math.sin(t * 0.65) * 0.05, 0.08);
      attachedHeroRef.current.scale.setScalar(SIBLING_HERO_SCALE);
      attachedHeroRef.current.getWorldPosition(tmpWorld);

      if (hp < 0.56) {
        attachedHeroRef.current.visible = true;
        detachAnchorRef.current.copy(tmpWorld);
        wasDetachedRef.current = false;
      } else {
        if (!wasDetachedRef.current) {
          detachAnchorRef.current.copy(tmpWorld);
          wasDetachedRef.current = true;
        }
        attachedHeroRef.current.visible = false;
      }
    }

    // 3. CAMERA + FALLING DATE: ZERO TELEPORT, PURE SLOW-MO CONTINUOUS DESCENT!
    if (hp < 0.99) {
      if (hp < 0.24) {
        const u = THREE.MathUtils.smoothstep(hp, 0.0, 0.24);
        tmpCamPos.lerpVectors(dPos, mPos, u);
        tmpCamLook.lerpVectors(dLook, mLook, u);
      } else if (hp < 0.44) {
        const u = THREE.MathUtils.smoothstep(hp, 0.24, 0.44);
        tmpCamPos.lerpVectors(mPos, cPos, u);
        tmpCamLook.lerpVectors(mLook, cLook, u);
      } else if (hp < 0.56) {
        const u = THREE.MathUtils.smoothstep(hp, 0.44, 0.56);
        tmpCamPos.copy(cPos);
        tmpCamPos.z -= u * 0.1;
        tmpCamLook.copy(cLook);
      } else if (hp < 0.94) {
        const f = THREE.MathUtils.clamp((hp - 0.56) / 0.38, 0, 1);
        const fallY = Math.pow(f, 1.32);
        const startPos = detachAnchorRef.current;

        // Keep date dead-center safe inside portrait phone frustum!
        const endDateX = isPortrait ? 0.18 : 0.92;
        const arcSway = isPortrait ? Math.sin(f * Math.PI) * 0.05 : -Math.sin(f * Math.PI) * 0.18;
        const curDateX =
          THREE.MathUtils.lerp(startPos.x, endDateX, THREE.MathUtils.smoothstep(f, 0, 1)) + arcSway;
        const curDateY = THREE.MathUtils.lerp(startPos.y, isPortrait ? 1.15 : 0.72, fallY);
        const curDateZ = THREE.MathUtils.lerp(startPos.z, isPortrait ? 2.15 : 2.35, THREE.MathUtils.smoothstep(f, 0, 1));

        const growEase = Math.pow(f, 1.12);
        const curScale = THREE.MathUtils.lerp(SIBLING_HERO_SCALE, activeTravelScale, growEase);

        if (fallingDateRef.current) {
          fallingDateRef.current.visible = true;
          fallingDateRef.current.position.set(curDateX, curDateY, curDateZ);
          fallingDateRef.current.rotation.set(
            0.14 + f * Math.PI * 1.45,
            -0.35 + f * Math.PI * 2.1 + t * 0.18,
            0.08 + Math.sin(f * Math.PI * 1.5) * 0.42
          );
          fallingDateRef.current.scale.setScalar(curScale);
        }

        tmpCamPos.lerpVectors(cPos, bPos, THREE.MathUtils.smoothstep(f, 0.0, 0.95));
        tmpCamPos.y = THREE.MathUtils.lerp(cPos.y, curDateY + (isPortrait ? 0.15 : 0.15), THREE.MathUtils.smoothstep(f, 0.0, 0.85));
        tmpCamLook.set(
          isPortrait
            ? THREE.MathUtils.lerp(cLook.x, curDateX, THREE.MathUtils.smoothstep(f, 0.0, 0.6))
            : THREE.MathUtils.lerp(cLook.x, -0.35, THREE.MathUtils.smoothstep(f, 0.0, 0.95)),
          curDateY - (isPortrait ? 0.35 : 0.02),
          THREE.MathUtils.lerp(cLook.z, curDateZ - (isPortrait ? 0.2 : 0.8), THREE.MathUtils.smoothstep(f, 0.0, 0.95))
        );
      } else {
        const h = THREE.MathUtils.smoothstep(hp, 0.94, 0.99);
        const handoffX = isPortrait ? 0.0 : 1.9;
        const handoffY = isPortrait ? 0.52 : 0.85;
        if (fallingDateRef.current) {
          fallingDateRef.current.visible = true;
          fallingDateRef.current.position.set(
            THREE.MathUtils.lerp(isPortrait ? 0.18 : 0.92, handoffX, h),
            THREE.MathUtils.lerp(isPortrait ? 1.15 : 0.72, handoffY, h),
            THREE.MathUtils.lerp(isPortrait ? 2.15 : 2.35, 0.1, h)
          );
          fallingDateRef.current.scale.setScalar(activeTravelScale);
          fallingDateRef.current.rotation.set(
            0.14 + Math.PI * 1.45 + h * 0.25,
            -0.35 + Math.PI * 2.1 + t * 0.25,
            0.22
          );
        }
        tmpCamPos.lerpVectors(bPos, camTravelPos, h);
        tmpCamLook.lerpVectors(bLook, camTravelLook, h);
      }

      if (hp < 0.56 && fallingDateRef.current) {
        fallingDateRef.current.visible = false;
      }
      const handoffFade =
        isPortrait && hp >= 0.94
          ? 1.0 - THREE.MathUtils.smoothstep(hp, 0.94, 0.99)
          : 1.0;
      setFallingOpacity(handoffFade);
      if (handoffFade <= 0.01 && fallingDateRef.current) {
        fallingDateRef.current.visible = false;
      }

      if (hp < 0.28) {
        tmpCamPos.x += Math.sin(t * 0.28) * (isPortrait ? 0.05 : 0.12);
      }

      camera.position.lerp(tmpCamPos, smooth);
      lookTargetRef.current.lerp(tmpCamLook, smooth);
      camera.lookAt(lookTargetRef.current);
    } else {
      // ---- TRAVELING ACROSS ALL REMAINING SECTIONS (#ripening -> #gifting) ----
      camera.position.lerp(camTravelPos, smooth);
      lookTargetRef.current.lerp(camTravelLook, smooth);
      camera.lookAt(lookTargetRef.current);

      if (fallingDateRef.current) {
        if (pastIftar || (inIftar && iftarP >= 0.98)) {
          // Date has gracefully dropped into the Iftar bowl — rest vanished until scrolling back up!
          setFallingOpacity(0);
          fallingDateRef.current.visible = false;
          fallingDateRef.current.scale.setScalar(0.03);
        } else if (inIftar && iftarP > 0.01) {
          const bowlX = iftarBowlNdcRef.current.x * travelHalfW;
          const bowlY = iftarBowlNdcRef.current.y * travelHalfH;
          if (!wasInIftarRef.current) {
            if (isPortrait) {
              // On mobile, materialize cleanly right above the bowl rather than crossing text/cards
              preIftarAnchorRef.current.set(bowlX, bowlY + 0.72, 0.1);
              fallingDateRef.current.position.copy(preIftarAnchorRef.current);
              fallingDateRef.current.scale.setScalar(activeTravelScale * 0.75);
            } else {
              preIftarAnchorRef.current.copy(fallingDateRef.current.position);
            }
            wasInIftarRef.current = true;
          }
          // Smooth flight straight from current traveling position toward the live bowl-of-dates DOM target!
          const dropU = THREE.MathUtils.smoothstep(iftarP, 0.0, 0.94);

          // Graceful gentle arc over the rim before settling right inside the bowl of dates!
          const arcLift = Math.sin(dropU * Math.PI) * (isPortrait ? 0.16 : 0.48);
          const startX = THREE.MathUtils.lerp(preIftarAnchorRef.current.x, bowlX, dropU);
          const startY = THREE.MathUtils.lerp(preIftarAnchorRef.current.y, bowlY, dropU) + arcLift;

          const targetScale = THREE.MathUtils.lerp(
            isPortrait ? activeTravelScale * 0.9 : activeTravelScale,
            0.04,
            Math.pow(dropU, 1.15)
          );
          const fadeIn = isPortrait ? THREE.MathUtils.smoothstep(iftarP, 0.02, 0.18) : 1.0;
          const fadeOut = 1.0 - THREE.MathUtils.smoothstep(iftarP, 0.74, 0.98);
          const combinedOpacity = fadeIn * fadeOut;

          setFallingOpacity(combinedOpacity);
          fallingDateRef.current.visible = combinedOpacity > 0.01;
          fallingDateRef.current.position.lerp(
            tmpCamPos.set(startX, startY, 0.1),
            smooth * 1.15
          );
          fallingDateRef.current.rotation.set(
            0.35 + dropU * 1.25,
            t * 0.45 + dropU * Math.PI * 1.3,
            0.18 + Math.sin(dropU * Math.PI) * 0.25
          );
          fallingDateRef.current.scale.setScalar(
            THREE.MathUtils.lerp(fallingDateRef.current.scale.x, targetScale, smooth * 1.15)
          );
        } else {
          wasInIftarRef.current = false;
          setFallingOpacity(isPortrait ? 0 : 1);
          const travelT = THREE.MathUtils.clamp((pp - 0.22) / 0.78, 0, 1);
          // Keep dense photographic & text-atlas sections unobstructed on desktop AND mobile
          const hideTravelingDate = isPortrait || inAnatomy || inRipening || inOasis;
          // Clamp horizontal sway inside viewport frustum so desktop/tablets NEVER clip the date off-screen!
          const maxAmpX = Math.min(2.02, Math.max(0.28, travelHalfW * 0.76));
          const maxAmpY = Math.min(0.85, travelHalfH * 0.52);
          const xWave = Math.sin(travelT * Math.PI * 4.8 + 0.6) * maxAmpX;
          const yWave = Math.cos(travelT * Math.PI * 3.6) * maxAmpY;
          const targetScale = hideTravelingDate ? 0.001 : activeTravelScale;

          fallingDateRef.current.visible = isPortrait
            ? false
            : !hideTravelingDate || fallingDateRef.current.scale.x > 0.015;
          fallingDateRef.current.position.lerp(
            tmpCamPos.set(xWave, yWave, 0.1),
            smooth * 0.65
          );
          fallingDateRef.current.rotation.set(
            0.32 + Math.sin(t * 0.55) * 0.24 + travelT * Math.PI * 2.4,
            t * 0.38 + travelT * Math.PI * 2.2,
            0.22 + Math.cos(t * 0.42) * 0.2
          );
          fallingDateRef.current.scale.setScalar(
            THREE.MathUtils.lerp(fallingDateRef.current.scale.x, targetScale, smooth * 0.9)
          );
        }
      }
    }
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.52 : 0.88} color={isDark ? "#DFC4A0" : "#F5E7CE"} />
      <directionalLight
        position={[-6, 9, 8]}
        intensity={isDark ? 2.1 : 2.7}
        color={isDark ? "#E5A550" : "#FCE6BE"}
      />
      <directionalLight
        position={[6, 4, -5]}
        intensity={isDark ? 1.15 : 1.4}
        color={isDark ? "#C87B2D" : "#E5C89B"}
      />
      <pointLight
        position={[0.5, 4.9, 2.3]}
        intensity={isDark ? 1.45 : 1.0}
        color="#F0BA72"
        distance={6}
      />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.5} position={[-4, 5, 4]} scale={[6, 6, 1]} color="#F8E2BC" />
        <Lightformer form="ring" intensity={1.7} position={[4, 2, -4]} scale={5} color="#D99442" />
        <Lightformer form="rect" intensity={0.7} position={[0, -4, 2]} rotation={[-Math.PI / 2, 0, 0]} scale={[10, 10, 1]} color="#A67A4B" />
      </Environment>

      {/* Rock-solid sculpted Arabian oasis soil & sand berm outside swaying palm group */}
      <OasisSoilGround ref={soilGroupRef} isDark={isDark} />

      {/* ONE living palm tree group (trunk + fronds + 1,414 realistic Medjool siblings + ripening hero!) */}
      <group ref={palmGroupRef}>
        <primitive object={palmScene} />
        <RealKadiInstancedBunch
          palmOpacityRef={palmOpacityRef}
          ripenUniformRef={ripenUniformRef}
        />
        <group ref={attachedHeroRef} position={HERO_SLOT} scale={SIBLING_HERO_SCALE}>
          <primitive object={attachedDateScene} />
        </group>
      </group>

      {/* Continuous slow-motion falling & traveling hero date */}
      <group ref={fallingDateRef} visible={false}>
        <primitive object={fallingDateScene} />
      </group>

      <PollenAtmosphere isDark={isDark} />
    </>
  );
}

export function CinematicOasisCanvas({
  maskLeftForHero,
  isMobileLayout,
  ...worldProps
}: CinematicOasisWorldProps) {
  // Desktop masks LEFT side (copy left, palm right); Mobile masks BOTTOM half (palm upper half, copy bottom half)!
  const maskStyle = maskLeftForHero
    ? isMobileLayout
      ? "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.32) 60%, rgba(0,0,0,0) 72%)"
      : "linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,0.42) 45%, rgba(0,0,0,1) 54%)"
    : "none";

  return (
    <WebGLGuard fallback={null}>
      <div
        className="pointer-events-none fixed inset-0 z-20 [&_canvas]:!pointer-events-none [&_div]:!pointer-events-none"
        style={{
          maskImage: maskStyle,
          WebkitMaskImage: maskStyle,
        }}
        aria-hidden="true"
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [-2.45, 4.05, 14.65], fov: 36, near: 0.05, far: 80 }}
          style={{ pointerEvents: "none" }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          className="w-full h-full pointer-events-none"
        >
          <AdaptiveDpr pixelated />
          <Suspense fallback={null}>
            <RealPalmAndHeroDate
              maskLeftForHero={maskLeftForHero}
              isMobileLayout={isMobileLayout}
              {...worldProps}
            />
          </Suspense>
        </Canvas>
      </div>
    </WebGLGuard>
  );
}

useGLTF.preload("/models/palm_hero.glb", DRACO_PATH);
useGLTF.preload("/models/date_sibling.glb", DRACO_PATH);
useGLTF.preload("/models/date_hero.glb", DRACO_PATH);
