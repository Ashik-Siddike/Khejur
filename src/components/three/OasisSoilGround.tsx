"use client";

import React, { useMemo, useEffect, forwardRef } from "react";
import * as THREE from "three";

interface OasisSoilGroundProps {
  isDark: boolean;
}

/** Deterministic PRNG so the desert pebbles & soil grain match across renders */
function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Smooth 2D value noise for organic soil patches, dune ripples & feathered edge */
function hash2(ix: number, iy: number) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x: number, y: number) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * noise2(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

/**
 * Grounded Arabian oasis soil & wind-blown desert sand berm beneath `palm_hero.glb`.
 * Stays world-static outside the wind-swaying palm group so the ground never rocks.
 */
export const OasisSoilGround = forwardRef<THREE.Group, OasisSoilGroundProps>(
  function OasisSoilGround({ isDark }, ref) {
    const {
      moundGeo,
      colorMap,
      alphaMap,
      bumpMap,
      pebbleGeo,
      pebbles,
      mulchChips,
    } = useMemo(() => {
      // 1. Sculpted organic mound geometry (world-centered under trunk base x=0.08, z=0.04)
      const size = 8.4;
      const segs = 72;
      const geo = new THREE.PlaneGeometry(size, size, segs, segs);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        // Slightly elliptical wind-blown footprint (wider left-right than front-back)
        const ex = x / 1.18;
        const ez = z / 0.94;
        const r = Math.hypot(ex, ez);

        // Raised earthy root collar cradling the trunk cut (y_min=-0.169) without burying suckers
        const collar = Math.exp(-r * r * 1.45) * 0.24;
        // Soft natural desert dune berm spreading sideways
        const outerBerm = Math.exp(-r * r * 0.28) * 0.08;
        // Subtle wind-carved sand ripples across the skirt
        const ripple =
          Math.sin(x * 3.8 + fbm2(x * 0.9, z * 0.9) * 2.2) *
          0.022 *
          Math.max(0, 1 - r / 3.6);
        const undulation = (fbm2(x * 0.75 + 4.1, z * 0.75 - 2.3) - 0.5) * 0.14;
        // Gentle edge drop-off so offshoot tips graze naturally into fine sand
        const edgeDip = Math.min(0.24, Math.max(0, (r - 0.95) * 0.085));

        const y = collar + outerBerm + ripple + undulation - edgeDip - 0.04;
        pos.setY(i, y);
      }
      geo.computeVertexNormals();

      // 2. High-detail 512x512 procedural albedo, organic alpha feather & ripple bump textures
      const texSize = 512;
      const colCanvas = document.createElement("canvas");
      colCanvas.width = texSize;
      colCanvas.height = texSize;
      const colCtx = colCanvas.getContext("2d")!;
      const colImg = colCtx.createImageData(texSize, texSize);

      const alphaCanvas = document.createElement("canvas");
      alphaCanvas.width = texSize;
      alphaCanvas.height = texSize;
      const alphaCtx = alphaCanvas.getContext("2d")!;
      const alphaImg = alphaCtx.createImageData(texSize, texSize);

      const bumpCanvas = document.createElement("canvas");
      bumpCanvas.width = texSize;
      bumpCanvas.height = texSize;
      const bumpCtx = bumpCanvas.getContext("2d")!;
      const bumpImg = bumpCtx.createImageData(texSize, texSize);

      const rng = seededRandom(4207);

      // RGB anchors (warm Arabian earth -> dry dune sand -> dawn limestone)
      const cAO = [66, 44, 28]; // deep root-collar contact shadow earth
      const cLoam = [110, 77, 50]; // damp sandy palm loam & mulch
      const cOchre = [166, 129, 90]; // sun-baked oasis ochre soil
      const cSand = [208, 181, 142]; // dry fine Arabian sand
      const cEdge = [228, 211, 184]; // matches limestone horizon seamlessly

      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      const smoothstep = (e0: number, e1: number, x: number) => {
        const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
      };

      for (let py = 0; py < texSize; py++) {
        const v = py / (texSize - 1);
        const ny = (v - 0.5) * 2;
        for (let px = 0; px < texSize; px++) {
          const u = px / (texSize - 1);
          const nx = (u - 0.5) * 2;
          const idx = (py * texSize + px) * 4;

          // Slightly elongated horizontally to match ground mound
          const ex = nx / 0.96;
          const ez = ny / 0.78;
          const rawR = Math.hypot(ex, ez);
          const warp = (fbm2(nx * 2.6 + 1.7, ny * 2.6 - 0.8) - 0.5) * 0.24;
          const r = Math.max(0, rawR + warp);

          // Wind ripples + fine mineral grain
          const rippleField =
            Math.sin((nx * 14 + fbm2(nx * 3.1, ny * 3.1) * 2.4) * Math.PI * 0.5) *
              0.5 +
            0.5;
          const fineGrain = rng();
          const soilPatch = fbm2(nx * 6.5 + 8.3, ny * 6.5 + 3.9);

          let cr = cSand[0];
          let cg = cSand[1];
          let cb = cSand[2];

          if (r < 0.26) {
            const t = smoothstep(0.05, 0.26, r);
            cr = lerp(cAO[0], cLoam[0], t);
            cg = lerp(cAO[1], cLoam[1], t);
            cb = lerp(cAO[2], cLoam[2], t);
          } else if (r < 0.48) {
            const t = smoothstep(0.26, 0.48, r);
            cr = lerp(cLoam[0], cOchre[0], t);
            cg = lerp(cLoam[1], cOchre[1], t);
            cb = lerp(cLoam[2], cOchre[2], t);
          } else if (r < 0.72) {
            const t = smoothstep(0.48, 0.72, r);
            cr = lerp(cOchre[0], cSand[0], t);
            cg = lerp(cOchre[1], cSand[1], t);
            cb = lerp(cOchre[2], cSand[2], t);
          } else {
            const t = smoothstep(0.72, 0.96, r);
            cr = lerp(cSand[0], cEdge[0], t);
            cg = lerp(cSand[1], cEdge[1], t);
            cb = lerp(cSand[2], cEdge[2], t);
          }

          // Subtle dry dark organic specks / palm mulch near the base
          const mulchStrength = Math.max(0, 1 - r / 0.46);
          const mulchSpeck = fineGrain < 0.14 * mulchStrength ? -24 : 0;

          // Modulate gently with ripples + soil patch + fine quartz sand sparkle (matte)
          const rippleShade = (rippleField - 0.5) * (1 - mulchStrength * 0.55) * 18;
          const patchShade = (soilPatch - 0.5) * 26;
          const grainNoise = (fineGrain - 0.5) * (14 + mulchStrength * 14);
          const delta = rippleShade + patchShade + grainNoise + mulchSpeck;

          colImg.data[idx] = Math.max(38, Math.min(238, cr + delta));
          colImg.data[idx + 1] = Math.max(26, Math.min(224, cg + delta * 0.92));
          colImg.data[idx + 2] = Math.max(18, Math.min(198, cb + delta * 0.8));
          colImg.data[idx + 3] = 255;

          // Organic irregular feathered alpha skirt (zero hard circular cutoff!)
          const alpha = 1 - smoothstep(0.54, 0.92, rawR + warp * 1.15);
          const aByte = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
          alphaImg.data[idx] = aByte;
          alphaImg.data[idx + 1] = aByte;
          alphaImg.data[idx + 2] = aByte;
          alphaImg.data[idx + 3] = 255;

          // Bump height: crisp wind ripples + rough clods near collar
          const bumpVal =
            0.35 +
            rippleField * 0.34 * (1 - mulchStrength * 0.45) +
            soilPatch * 0.2 +
            (fineGrain - 0.5) * (0.16 + mulchStrength * 0.2);
          const bByte = Math.round(Math.max(0, Math.min(1, bumpVal)) * 255);
          bumpImg.data[idx] = bByte;
          bumpImg.data[idx + 1] = bByte;
          bumpImg.data[idx + 2] = bByte;
          bumpImg.data[idx + 3] = 255;
        }
      }

      colCtx.putImageData(colImg, 0, 0);
      alphaCtx.putImageData(alphaImg, 0, 0);
      bumpCtx.putImageData(bumpImg, 0, 0);

      const cTex = new THREE.CanvasTexture(colCanvas);
      cTex.colorSpace = THREE.SRGBColorSpace;
      cTex.anisotropy = 4;

      const aTex = new THREE.CanvasTexture(alphaCanvas);
      aTex.anisotropy = 4;

      const bTex = new THREE.CanvasTexture(bumpCanvas);
      bTex.anisotropy = 4;

      // 3. Smooth weathered limestone desert pebbles nestled around the root berm
      const pGeo = new THREE.DodecahedronGeometry(1, 1);
      const pRng = seededRandom(9913);
      const pebbleTones = ["#A4835E", "#8D6D4C", "#BE9E77", "#7D5E41", "#B1926C"];

      const rockList = Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2 + (pRng() - 0.5) * 0.45;
        const radius = 0.72 + pRng() * 1.38;
        const x = Math.cos(angle) * radius * 1.15;
        const z = Math.sin(angle) * radius * 0.92;
        const ex = x / 1.18;
        const ez = z / 0.94;
        const rr = Math.hypot(ex, ez);
        const groundY =
          Math.exp(-rr * rr * 1.45) * 0.24 +
          Math.exp(-rr * rr * 0.28) * 0.08 -
          Math.min(0.24, Math.max(0, (rr - 0.95) * 0.085)) -
          0.05;
        const s = 0.055 + pRng() * 0.095;
        return {
          pos: [x, groundY + s * 0.22, z] as [number, number, number],
          scale: [
            s * (0.9 + pRng() * 0.65),
            s * (0.42 + pRng() * 0.3),
            s * (0.85 + pRng() * 0.55),
          ] as [number, number, number],
          rot: [pRng() * 0.6, pRng() * Math.PI * 2, pRng() * 0.6] as [
            number,
            number,
            number
          ],
          color: pebbleTones[i % pebbleTones.length],
        };
      });

      // 4. Dry shredded date-husk / mulch clods tight around the trunk collar
      const mulchList = Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2 + pRng() * 0.35;
        const radius = 0.38 + pRng() * 0.52;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const ex = x / 1.18;
        const ez = z / 0.94;
        const rr = Math.hypot(ex, ez);
        const groundY =
          Math.exp(-rr * rr * 1.45) * 0.24 +
          Math.exp(-rr * rr * 0.28) * 0.08 -
          0.03;
        return {
          pos: [x, groundY, z] as [number, number, number],
          scale: [0.06 + pRng() * 0.07, 0.018 + pRng() * 0.014, 0.035 + pRng() * 0.03] as [
            number,
            number,
            number
          ],
          rot: [(pRng() - 0.5) * 0.35, pRng() * Math.PI, (pRng() - 0.5) * 0.35] as [
            number,
            number,
            number
          ],
          color: i % 2 === 0 ? "#6C4C32" : "#87613E",
        };
      });

      return {
        moundGeo: geo,
        colorMap: cTex,
        alphaMap: aTex,
        bumpMap: bTex,
        pebbleGeo: pGeo,
        pebbles: rockList,
        mulchChips: mulchList,
      };
    }, []);

    useEffect(() => {
      return () => {
        moundGeo.dispose();
        pebbleGeo.dispose();
        colorMap.dispose();
        alphaMap.dispose();
        bumpMap.dispose();
      };
    }, [moundGeo, pebbleGeo, colorMap, alphaMap, bumpMap]);

    const tintHex = (hex: string, factor: number) => {
      const c = new THREE.Color(hex);
      c.multiplyScalar(factor);
      return `#${c.getHexString()}`;
    };

    return (
      <group ref={ref} position={[0.08, -0.02, 0.04]}>
        {/* Sculpted desert soil & sand berm cradling the palm trunk base */}
        <mesh geometry={moundGeo} receiveShadow={false} castShadow={false}>
          <meshStandardMaterial
            map={colorMap}
            alphaMap={alphaMap}
            bumpMap={bumpMap}
            bumpScale={0.052}
            color={isDark ? "#66503C" : "#FFFFFF"}
            roughness={0.96}
            metalness={0.0}
            transparent
            depthWrite
          />
        </mesh>

        {/* Scattered weathered desert limestone pebbles */}
        {pebbles.map((rock, idx) => (
          <mesh
            key={`rock-${idx}`}
            geometry={pebbleGeo}
            position={rock.pos}
            scale={rock.scale}
            rotation={rock.rot}
          >
            <meshStandardMaterial
              color={isDark ? tintHex(rock.color, 0.44) : rock.color}
              roughness={0.95}
              metalness={0.0}
              transparent
              depthWrite
            />
          </mesh>
        ))}

        {/* Dry palm mulch / husk clods close around trunk root collar */}
        {mulchChips.map((chip, idx) => (
          <mesh
            key={`mulch-${idx}`}
            geometry={pebbleGeo}
            position={chip.pos}
            scale={chip.scale}
            rotation={chip.rot}
          >
            <meshStandardMaterial
              color={isDark ? tintHex(chip.color, 0.5) : chip.color}
              roughness={0.98}
              metalness={0.0}
              transparent
              depthWrite
            />
          </mesh>
        ))}
      </group>
    );
  }
);
