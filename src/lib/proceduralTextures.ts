import * as THREE from "three";

/**
 * Deterministic pseudo-random helper so procedural PBR maps remain consistent across renders.
 */
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export interface DateSkinMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates organic longitudinal wrinkled exocarp maps (color, bump, roughness)
 * with subtle crystalline natural sugar bloom for real-time MeshPhysicalMaterial.
 */
export function createDateSkinMaps(
  baseHex: string,
  highlightHex: string,
  wrinkleDepth = 0.85,
  bloomAmount = 0.4
): DateSkinMaps {
  const size = 512;
  const rand = seededRandom(42);

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d")!;

  const [br, bg, bb] = hexToRgb(baseHex);
  const [hr, hg, hb] = hexToRgb(highlightHex);

  // Base longitudinal gradient
  const grad = aCtx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, `rgb(${Math.min(255, br + 18)}, ${Math.min(255, bg + 14)}, ${Math.min(255, bb + 10)})`);
  grad.addColorStop(0.5, `rgb(${br}, ${bg}, ${bb})`);
  grad.addColorStop(1, `rgb(${Math.max(0, br - 16)}, ${Math.max(0, bg - 12)}, ${Math.max(0, bb - 10)})`);
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#888888";
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "#888888";
  rCtx.fillRect(0, 0, size, size);

  // Longitudinal organic ridges and recessed wrinkles
  const ridgeCount = 52;
  for (let i = 0; i < ridgeCount; i++) {
    const xBase = (i / ridgeCount) * size;
    const width = 4 + rand() * 11;
    const isCrease = rand() > 0.45;
    const wobbleFreq = 2 + rand() * 3;
    const wobbleAmp = 3 + rand() * 9 * wrinkleDepth;
    const phase = rand() * Math.PI * 2;

    const drawRibbon = (ctx: CanvasRenderingContext2D, stroke: string, lineWidth: number) => {
      ctx.beginPath();
      for (let y = 0; y <= size; y += 14) {
        const x =
          xBase +
          Math.sin((y / size) * Math.PI * wobbleFreq + phase) * wobbleAmp +
          Math.cos((y / size) * Math.PI * 6 + phase) * (wobbleAmp * 0.35);
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.stroke();
    };

    const alpha = (0.08 + rand() * 0.22) * Math.max(0.15, wrinkleDepth);
    if (isCrease) {
      drawRibbon(aCtx, `rgba(${Math.max(0, br - 36)}, ${Math.max(0, bg - 26)}, ${Math.max(0, bb - 18)}, ${alpha * 1.4})`, width);
      drawRibbon(bCtx, `rgba(25, 25, 25, ${Math.min(0.95, alpha * 2.4)})`, width * 0.9);
      drawRibbon(rCtx, `rgba(215, 215, 215, ${alpha * 1.8})`, width);
    } else {
      drawRibbon(aCtx, `rgba(${hr}, ${hg}, ${hb}, ${alpha * 1.15})`, width * 0.85);
      drawRibbon(bCtx, `rgba(235, 235, 235, ${Math.min(0.9, alpha * 1.9)})`, width * 0.75);
      drawRibbon(rCtx, `rgba(75, 75, 75, ${alpha * 1.6})`, width * 0.75);
    }
  }

  // Subtle crystalline natural sugar bloom flecks
  const bloomDots = Math.floor(900 * Math.max(0.1, bloomAmount));
  for (let i = 0; i < bloomDots; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 2.1;
    const op = (0.03 + rand() * 0.08) * bloomAmount;
    aCtx.fillStyle = `rgba(224, 206, 182, ${op})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    rCtx.fillStyle = `rgba(230, 230, 230, ${op * 3.0})`;
    rCtx.beginPath();
    rCtx.arc(x, y, r * 1.2, 0, Math.PI * 2);
    rCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates glowing honey-amber fibrous mesocarp pulp texture for the sliced interior faces.
 */
export function createPulpMaps(outerHex: string, innerHex: string): DateSkinMaps {
  const size = 512;
  const rand = seededRandom(108);

  const aCanvas = document.createElement("canvas");
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext("2d")!;

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d")!;

  const rCanvas = document.createElement("canvas");
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d")!;

  // Radial glow from seed cavity outward toward darker outer pulp
  const rad = aCtx.createRadialGradient(size * 0.5, size * 0.5, size * 0.08, size * 0.5, size * 0.5, size * 0.52);
  rad.addColorStop(0, innerHex);
  rad.addColorStop(0.58, outerHex);
  rad.addColorStop(1, outerHex);
  aCtx.fillStyle = rad;
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Moist glistening pulp baseline roughness (darker = shinier)
  rCtx.fillStyle = "#626262";
  rCtx.fillRect(0, 0, size, size);

  // Delicate concentric and radiating fleshy fibers
  for (let i = 0; i < 160; i++) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const angle = rand() * Math.PI * 2;
    const innerR = 32 + rand() * 55;
    const outerR = innerR + 65 + rand() * 140;
    const ctrlAngle = angle + (rand() - 0.5) * 0.3;

    const x0 = cx + Math.cos(angle) * innerR * 0.72;
    const y0 = cy + Math.sin(angle) * innerR;
    const x1 = cx + Math.cos(ctrlAngle) * ((innerR + outerR) * 0.5) * 0.78;
    const y1 = cy + Math.sin(ctrlAngle) * ((innerR + outerR) * 0.5);
    const x2 = cx + Math.cos(angle) * outerR * 0.85;
    const y2 = cy + Math.sin(angle) * outerR;

    aCtx.beginPath();
    aCtx.moveTo(x0, y0);
    aCtx.quadraticCurveTo(x1, y1, x2, y2);
    aCtx.strokeStyle =
      rand() > 0.45
        ? `rgba(242, 200, 128, ${0.12 + rand() * 0.2})`
        : `rgba(88, 34, 12, ${0.08 + rand() * 0.16})`;
    aCtx.lineWidth = 1.2 + rand() * 2.8;
    aCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.quadraticCurveTo(x1, y1, x2, y2);
    bCtx.strokeStyle = rand() > 0.5 ? "rgba(215,215,215,0.28)" : "rgba(55,55,55,0.28)";
    bCtx.lineWidth = 1.4 + rand() * 2.2;
    bCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(x0, y0);
    rCtx.quadraticCurveTo(x1, y1, x2, y2);
    rCtx.strokeStyle = rand() > 0.4 ? "rgba(42,42,42,0.35)" : "rgba(155,155,155,0.25)";
    rCtx.lineWidth = 1.6;
    rCtx.stroke();
  }

  const map = new THREE.CanvasTexture(aCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates woven diamond leaf-scar bark texture for Phoenix dactylifera trunk.
 */
export function createPalmBarkMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; dispose: () => void } {
  const size = 512;
  const rand = seededRandom(77);

  const aCanvas = document.createElement("canvas");
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext("2d")!;

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d")!;

  aCtx.fillStyle = "#5B3E2A";
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#333333";
  bCtx.fillRect(0, 0, size, size);

  const rows = 14;
  const cols = 8;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = -1; r <= rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const offsetX = r % 2 === 0 ? 0 : cellW * 0.5;
      const cx = c * cellW + offsetX + cellW * 0.5;
      const cy = r * cellH + cellH * 0.5;
      const shade = Math.floor(rand() * 26 - 13);

      const drawDiamond = (ctx: CanvasRenderingContext2D, fill: string, stroke: string) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - cellH * 0.55);
        ctx.lineTo(cx + cellW * 0.52, cy);
        ctx.lineTo(cx, cy + cellH * 0.55);
        ctx.lineTo(cx - cellW * 0.52, cy);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      };

      drawDiamond(
        aCtx,
        `rgb(${112 + shade}, ${79 + shade * 0.7}, ${54 + shade * 0.5})`,
        "#3A2518"
      );
      drawDiamond(bCtx, `rgb(${180 + shade}, ${180 + shade}, ${180 + shade})`, "#141414");
    }
  }

  const map = new THREE.CanvasTexture(aCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 5);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 5);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}
