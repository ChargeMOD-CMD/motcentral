"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
} from "@react-three/drei";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

interface Workshop3DSceneProps {
  isVisible: boolean;
  lowPower: boolean;
}

interface PbrTextureBundle {
  floorMap: THREE.CanvasTexture;
  floorRoughnessMap: THREE.CanvasTexture;
  floorBumpMap: THREE.CanvasTexture;
  paintRoughnessMap: THREE.CanvasTexture;
  paintBumpMap: THREE.CanvasTexture;
  tyreBumpMap: THREE.CanvasTexture;
  tyreRoughnessMap: THREE.CanvasTexture;
  rotorRoughnessMap: THREE.CanvasTexture;
  rotorBumpMap: THREE.CanvasTexture;
  deckMap: THREE.CanvasTexture;
  deckRoughnessMap: THREE.CanvasTexture;
  deckBumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable for procedural PBR maps");
  }
  return { canvas, ctx };
}

function createTexture(
  canvas: HTMLCanvasElement,
  options: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
  } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  tex.colorSpace = options.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = options.anisotropy ?? 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural PBR maps (albedo, roughness, bump) for the workshop epoxy
 * floor, metallic clearcoat paint flakes, directional tyre tread, cross-drilled
 * brake rotors, and diamond-plate lift decking.
 */
function createProceduralPbrTextures(anisotropy: number): PbrTextureBundle {
  // 1. Workshop epoxy concrete floor
  const floorColor = makeCanvas(512, 512);
  const floorRough = makeCanvas(512, 512);
  const floorBump = makeCanvas(512, 512);

  floorColor.ctx.fillStyle = "#0e131b";
  floorColor.ctx.fillRect(0, 0, 512, 512);
  floorRough.ctx.fillStyle = "rgb(106, 106, 106)";
  floorRough.ctx.fillRect(0, 0, 512, 512);
  floorBump.ctx.fillStyle = "rgb(134, 134, 134)";
  floorBump.ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 43758.5453;
    const s3 = Math.sin(i * 39.425) * 43758.5453;
    const x = (s1 - Math.floor(s1)) * 512;
    const y = (s2 - Math.floor(s2)) * 512;
    const v = s3 - Math.floor(s3);
    const sz = 1 + v * 2.6;

    const tone = Math.round(12 + v * 14);
    floorColor.ctx.fillStyle = `rgba(${tone}, ${tone + 4}, ${tone + 9}, 0.42)`;
    floorColor.ctx.fillRect(x, y, sz, sz);

    const rVal = Math.round(78 + v * 68);
    floorRough.ctx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.32)`;
    floorRough.ctx.fillRect(x, y, sz * 2, sz * 2);

    const bVal = Math.round(118 + v * 28);
    floorBump.ctx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.32)`;
    floorBump.ctx.fillRect(x, y, sz, sz);
  }

  // Subtle floor slab seams
  for (const pos of [0, 256]) {
    floorColor.ctx.fillStyle = "rgba(5, 7, 11, 0.78)";
    floorColor.ctx.fillRect(pos, 0, 2, 512);
    floorColor.ctx.fillRect(0, pos, 512, 2);
    floorRough.ctx.fillStyle = "rgb(200, 200, 200)";
    floorRough.ctx.fillRect(pos, 0, 2, 512);
    floorRough.ctx.fillRect(0, pos, 512, 2);
    floorBump.ctx.fillStyle = "rgb(52, 52, 52)";
    floorBump.ctx.fillRect(pos, 0, 2, 512);
    floorBump.ctx.fillRect(0, pos, 512, 2);
  }

  // 2. Metallic micro-flake car clearcoat paint PBR maps
  const paintRough = makeCanvas(256, 256);
  const paintBump = makeCanvas(256, 256);
  paintRough.ctx.fillStyle = "rgb(36, 36, 36)";
  paintRough.ctx.fillRect(0, 0, 256, 256);
  paintBump.ctx.fillStyle = "rgb(128, 128, 128)";
  paintBump.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const s1 = Math.sin(i * 19.31) * 29431.71;
    const s2 = Math.sin(i * 53.77) * 18421.13;
    const s3 = Math.sin(i * 91.17) * 41923.37;
    const x = (s1 - Math.floor(s1)) * 256;
    const y = (s2 - Math.floor(s2)) * 256;
    const v = s3 - Math.floor(s3);
    const rv = Math.round(24 + v * 28);
    const bv = Math.round(118 + v * 20);
    paintRough.ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    paintRough.ctx.fillRect(x, y, 1.3, 1.3);
    paintBump.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    paintBump.ctx.fillRect(x, y, 1.3, 1.3);
  }

  // 3. Directional tyre tread PBR maps
  const tyreBump = makeCanvas(512, 256);
  const tyreRough = makeCanvas(512, 256);
  tyreBump.ctx.fillStyle = "rgb(170, 170, 170)";
  tyreBump.ctx.fillRect(0, 0, 512, 256);
  tyreRough.ctx.fillStyle = "rgb(200, 200, 200)";
  tyreRough.ctx.fillRect(0, 0, 512, 256);

  tyreBump.ctx.fillStyle = "rgb(35, 35, 35)";
  tyreRough.ctx.fillStyle = "rgb(150, 150, 150)";
  for (const gy of [78, 118, 138, 178]) {
    tyreBump.ctx.fillRect(0, gy - 4, 512, 8);
    tyreRough.ctx.fillRect(0, gy - 4, 512, 8);
  }
  tyreBump.ctx.strokeStyle = "rgb(50, 50, 50)";
  tyreBump.ctx.lineWidth = 4;
  for (let gx = -32; gx < 544; gx += 22) {
    tyreBump.ctx.beginPath();
    tyreBump.ctx.moveTo(gx, 46);
    tyreBump.ctx.lineTo(gx + 18, 116);
    tyreBump.ctx.moveTo(gx + 18, 140);
    tyreBump.ctx.lineTo(gx, 210);
    tyreBump.ctx.stroke();
  }

  // 4. Radial-brushed cross-drilled brake rotor PBR maps
  const rotorRough = makeCanvas(256, 256);
  const rotorBump = makeCanvas(256, 256);
  rotorRough.ctx.fillStyle = "rgb(82, 82, 82)";
  rotorRough.ctx.fillRect(0, 0, 256, 256);
  rotorBump.ctx.fillStyle = "rgb(132, 132, 132)";
  rotorBump.ctx.fillRect(0, 0, 256, 256);
  for (let r = 24; r < 126; r += 2) {
    const wave = Math.sin(r * 0.9) * 18;
    const rv = Math.round(70 + wave);
    const bv = Math.round(128 + wave);
    rotorRough.ctx.strokeStyle = `rgb(${rv},${rv},${rv})`;
    rotorRough.ctx.lineWidth = 1;
    rotorRough.ctx.beginPath();
    rotorRough.ctx.arc(128, 128, r, 0, Math.PI * 2);
    rotorRough.ctx.stroke();

    rotorBump.ctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    rotorBump.ctx.lineWidth = 1;
    rotorBump.ctx.beginPath();
    rotorBump.ctx.arc(128, 128, r, 0, Math.PI * 2);
    rotorBump.ctx.stroke();
  }
  rotorBump.ctx.fillStyle = "rgb(20, 20, 20)";
  rotorRough.ctx.fillStyle = "rgb(210, 210, 210)";
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    for (const rad of [64, 84, 104]) {
      const px = 128 + Math.cos(ang + rad * 0.015) * rad;
      const py = 128 + Math.sin(ang + rad * 0.015) * rad;
      rotorBump.ctx.beginPath();
      rotorBump.ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      rotorBump.ctx.fill();
      rotorRough.ctx.beginPath();
      rotorRough.ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      rotorRough.ctx.fill();
    }
  }

  // 5. Diamond-plate hydraulic lift deck PBR maps
  const deckColor = makeCanvas(256, 256);
  const deckRough = makeCanvas(256, 256);
  const deckBump = makeCanvas(256, 256);
  deckColor.ctx.fillStyle = "#161c25";
  deckColor.ctx.fillRect(0, 0, 256, 256);
  deckRough.ctx.fillStyle = "rgb(115, 115, 115)";
  deckRough.ctx.fillRect(0, 0, 256, 256);
  deckBump.ctx.fillStyle = "rgb(110, 110, 110)";
  deckBump.ctx.fillRect(0, 0, 256, 256);
  for (let y = 8; y < 256; y += 24) {
    for (let x = 8; x < 256; x += 24) {
      const rot = ((x + y) / 24) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
      for (const target of [
        { ctx: deckColor.ctx, fill: "#1f2735" },
        { ctx: deckRough.ctx, fill: "rgb(68, 68, 68)" },
        { ctx: deckBump.ctx, fill: "rgb(200, 200, 200)" },
      ]) {
        target.ctx.save();
        target.ctx.translate(x, y);
        target.ctx.rotate(rot);
        target.ctx.fillStyle = target.fill;
        target.ctx.fillRect(-5, -1.6, 10, 3.2);
        target.ctx.restore();
      }
    }
  }

  const floorMap = createTexture(floorColor.canvas, {
    srgb: true,
    repeatX: 7,
    repeatY: 7,
    anisotropy,
  });
  const floorRoughnessMap = createTexture(floorRough.canvas, {
    repeatX: 7,
    repeatY: 7,
    anisotropy,
  });
  const floorBumpMap = createTexture(floorBump.canvas, {
    repeatX: 7,
    repeatY: 7,
    anisotropy,
  });
  const paintRoughnessMap = createTexture(paintRough.canvas, {
    repeatX: 6,
    repeatY: 6,
    anisotropy,
  });
  const paintBumpMap = createTexture(paintBump.canvas, {
    repeatX: 6,
    repeatY: 6,
    anisotropy,
  });
  const tyreBumpMap = createTexture(tyreBump.canvas, {
    repeatX: 8,
    repeatY: 1,
    anisotropy,
  });
  const tyreRoughnessMap = createTexture(tyreRough.canvas, {
    repeatX: 8,
    repeatY: 1,
    anisotropy,
  });
  const rotorRoughnessMap = createTexture(rotorRough.canvas, { anisotropy });
  const rotorBumpMap = createTexture(rotorBump.canvas, { anisotropy });
  const deckMap = createTexture(deckColor.canvas, {
    srgb: true,
    repeatX: 6,
    repeatY: 3,
    anisotropy,
  });
  const deckRoughnessMap = createTexture(deckRough.canvas, {
    repeatX: 6,
    repeatY: 3,
    anisotropy,
  });
  const deckBumpMap = createTexture(deckBump.canvas, {
    repeatX: 6,
    repeatY: 3,
    anisotropy,
  });

  const all = [
    floorMap,
    floorRoughnessMap,
    floorBumpMap,
    paintRoughnessMap,
    paintBumpMap,
    tyreBumpMap,
    tyreRoughnessMap,
    rotorRoughnessMap,
    rotorBumpMap,
    deckMap,
    deckRoughnessMap,
    deckBumpMap,
  ];

  return {
    floorMap,
    floorRoughnessMap,
    floorBumpMap,
    paintRoughnessMap,
    paintBumpMap,
    tyreBumpMap,
    tyreRoughnessMap,
    rotorRoughnessMap,
    rotorBumpMap,
    deckMap,
    deckRoughnessMap,
    deckBumpMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

/**
 * Watertight lofted geometry builder with outward triangle winding.
 */
function buildLoftedGeometry(
  rings: Array<{ x: number; points: Array<[number, number]> }>
): THREE.BufferGeometry {
  const nx = rings.length;
  const firstRing = rings[0];
  if (!firstRing || nx < 2) {
    return new THREE.BoxGeometry(1, 1, 1);
  }
  const np = firstRing.points.length;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < nx; i++) {
    const ring = rings[i]!;
    const u = i / (nx - 1);
    for (let j = 0; j < np; j++) {
      const pt = ring.points[j]!;
      positions.push(ring.x, pt[0], pt[1]);
      uvs.push(u, j / np);
    }
  }

  for (let i = 0; i < nx - 1; i++) {
    for (let j = 0; j < np; j++) {
      const jNext = (j + 1) % np;
      const a = i * np + j;
      const b = (i + 1) * np + j;
      const c = i * np + jNext;
      const d = (i + 1) * np + jNext;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  let frontY = 0;
  let frontZ = 0;
  for (const pt of firstRing.points) {
    frontY += pt[0];
    frontZ += pt[1];
  }
  const frontCenterIdx = positions.length / 3;
  positions.push(firstRing.x, frontY / np, frontZ / np);
  uvs.push(0, 0.5);
  for (let j = 0; j < np; j++) {
    const jNext = (j + 1) % np;
    indices.push(frontCenterIdx, jNext, j);
  }

  const lastRing = rings[nx - 1]!;
  let rearY = 0;
  let rearZ = 0;
  for (const pt of lastRing.points) {
    rearY += pt[0];
    rearZ += pt[1];
  }
  const rearCenterIdx = positions.length / 3;
  positions.push(lastRing.x, rearY / np, rearZ / np);
  uvs.push(1, 0.5);
  const lastBase = (nx - 1) * np;
  for (let j = 0; j < np; j++) {
    const jNext = (j + 1) % np;
    indices.push(rearCenterIdx, lastBase + j, lastBase + jNext);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates a chiseled modern European GT sports coupe lower body shell
 * with crisp front fascia, muscular hood ridges, defined shoulder creases,
 * and deep wheel-arch recesses.
 */
function createSculptedCarBodyGeometry(): THREE.BufferGeometry {
  const stations = 64;
  const ringSegments = 32;
  const xMin = -2.28;
  const xMax = 2.24;

  const rings: Array<{ x: number; points: Array<[number, number]> }> = [];

  for (let i = 0; i < stations; i++) {
    const t = i / (stations - 1);
    const x = xMin + (xMax - xMin) * t;

    // Sharp front fascia width -> sculpted fender flares -> slight waist -> muscular rear haunches
    const noseTaper = 0.78 + 0.14 * smoothstep(-2.28, -1.86, x);
    const tailTaper = 1 - 0.11 * smoothstep(1.75, 2.24, x);
    const frontFender = 0.048 * Math.exp(-Math.pow((x + 1.36) / 0.34, 2));
    const rearHaunch = 0.068 * Math.exp(-Math.pow((x - 1.34) / 0.42, 2));
    const halfWidth = 0.91 * noseTaper * tailTaper + frontFender + rearHaunch;

    // Crisp chiseled automotive beltline profile
    let topY = 0.84;
    if (x < -2.14) {
      // Aggressive vertical front bumper lip meeting bonnet leading edge
      topY = 0.56 + 0.08 * smoothstep(-2.28, -2.14, x);
    } else if (x < -0.88) {
      const k = smoothstep(-2.14, -0.88, x);
      topY = 0.64 + 0.20 * Math.pow(k, 0.85);
    } else if (x < 0.78) {
      topY = 0.84 + 0.03 * smoothstep(-0.88, 0.78, x);
    } else if (x < 1.98) {
      topY = 0.87 + 0.07 * smoothstep(0.78, 1.92, x);
    } else {
      topY = 0.94 - 0.04 * smoothstep(1.98, 2.24, x);
    }

    let bottomY = 0.21;
    if (x < -1.92) bottomY = 0.21 + 0.03 * smoothstep(-1.92, -2.28, x);
    if (x > 1.82) bottomY = 0.21 + 0.09 * smoothstep(1.82, 2.24, x);

    const archCutFront = Math.exp(-Math.pow((x + 1.36) / 0.34, 2));
    const archCutRear = Math.exp(-Math.pow((x - 1.34) / 0.36, 2));
    const archLift = Math.max(archCutFront, archCutRear);

    const pts: Array<[number, number]> = [];
    for (let j = 0; j < ringSegments; j++) {
      const theta = (j / ringSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const midY = (topY + bottomY) * 0.5;
      const halfH = (topY - bottomY) * 0.5;

      // Sharper automotive box-squircle cross-section for crisp specular lines
      let y = midY + Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.52) * halfH;
      let z = Math.sign(sinT) * Math.pow(Math.abs(sinT), 0.48) * halfWidth;

      // Upper tumblehome shoulder + crisp door character crease
      if (cosT > 0.2) {
        const crown = (cosT - 0.2) / 0.8;
        z *= 1 - 0.13 * crown * crown;
        // Twin crisp bonnet character lines
        if (x < -0.92 && x > -2.14) {
          const ridgeL = Math.exp(-Math.pow((z - 0.34) / 0.11, 2));
          const ridgeR = Math.exp(-Math.pow((z + 0.34) / 0.11, 2));
          y += 0.018 * (ridgeL + ridgeR) * smoothstep(-2.14, -1.65, x);
        }
      }

      // Subtle side beltline crease catching studio overhead reflections
      if (Math.abs(sinT) > 0.82 && Math.abs(cosT - 0.18) < 0.22) {
        z *= 1.015;
      }

      // Deep recessed wheel-arch pockets
      if (archLift > 0.08 && Math.abs(sinT) > 0.56 && cosT < 0.28) {
        const sideFactor = (Math.abs(sinT) - 0.56) / 0.44;
        const lowFactor = (0.28 - cosT) / 1.28;
        y += archLift * sideFactor * lowFactor * 0.39;
        z *= 1 - archLift * sideFactor * lowFactor * 0.21;
      }

      pts.push([y, z]);
    }

    rings.push({ x, points: pts });
  }

  return buildLoftedGeometry(rings);
}

/**
 * Generates a recessed dark tinted automotive glasshouse core.
 */
function createSculptedCabinGeometry(): THREE.BufferGeometry {
  const stations = 42;
  const ringSegments = 24;
  const xMin = -0.86;
  const xMax = 1.66;

  const rings: Array<{ x: number; points: Array<[number, number]> }> = [];

  for (let i = 0; i < stations; i++) {
    const t = i / (stations - 1);
    const x = xMin + (xMax - xMin) * t;

    let roofY = 0.86;
    if (t < 0.36) {
      roofY = 0.85 + 0.44 * Math.sin((t / 0.36) * (Math.PI / 2));
    } else {
      const rt = (t - 0.36) / 0.64;
      roofY = 1.29 - 0.38 * Math.pow(rt, 1.5);
    }

    const baseY = 0.82 + 0.06 * t;
    const widthCurve =
      0.73 *
      (0.84 + 0.16 * Math.sin(Math.min(1, t * 1.12) * Math.PI)) *
      (1 - 0.18 * smoothstep(0.55, 1, t));

    const pts: Array<[number, number]> = [];
    for (let j = 0; j < ringSegments; j++) {
      const theta = (j / ringSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const midY = (roofY + baseY) * 0.5;
      const halfH = Math.max(0.02, (roofY - baseY) * 0.5);

      let y = midY + Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.72) * halfH;
      let z = Math.sign(sinT) * Math.pow(Math.abs(sinT), 0.72) * widthCurve;

      if (cosT > 0) {
        z *= 1 - 0.25 * Math.pow(cosT, 1.25);
        y += 0.012 * (1 - Math.min(1, Math.abs(sinT) * 1.4));
      }

      pts.push([y, z]);
    }
    rings.push({ x, points: pts });
  }

  return buildLoftedGeometry(rings);
}

/**
 * Generates a painted metallic roof panel sitting seamlessly atop the glasshouse
 * so the roof and windows read distinctly rather than as one glass dome.
 */
function createPaintedRoofPanelGeometry(): THREE.BufferGeometry {
  const stations = 24;
  const ringSegments = 16;
  const xMin = -0.14;
  const xMax = 1.06;
  const rings: Array<{ x: number; points: Array<[number, number]> }> = [];

  for (let i = 0; i < stations; i++) {
    const t = i / (stations - 1);
    const x = xMin + (xMax - xMin) * t;
    const gT = (x - -0.86) / (1.66 - -0.86);

    let roofY = 1.29;
    if (gT < 0.36) {
      roofY = 0.85 + 0.44 * Math.sin((gT / 0.36) * (Math.PI / 2));
    } else {
      const rt = (gT - 0.36) / 0.64;
      roofY = 1.29 - 0.38 * Math.pow(rt, 1.5);
    }

    const hw = 0.54 * (1 - 0.14 * smoothstep(0.45, 1, t));
    const pts: Array<[number, number]> = [];
    for (let j = 0; j < ringSegments; j++) {
      const theta = (j / ringSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const z = sinT * hw;
      const camber = 0.014 * (1 - sinT * sinT);
      const y = roofY + 0.008 + cosT * 0.018 + camber;
      pts.push([y, z]);
    }
    rings.push({ x, points: pts });
  }

  return buildLoftedGeometry(rings);
}

/**
 * Contoured rubber tyre profile via LatheGeometry.
 */
function createContouredTyreGeometry(): THREE.LatheGeometry {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.242, -0.105),
    new THREE.Vector2(0.298, -0.124),
    new THREE.Vector2(0.334, -0.122),
    new THREE.Vector2(0.346, -0.098),
    new THREE.Vector2(0.348, 0.0),
    new THREE.Vector2(0.346, 0.098),
    new THREE.Vector2(0.334, 0.122),
    new THREE.Vector2(0.298, 0.124),
    new THREE.Vector2(0.242, 0.105),
  ];
  const geo = new THREE.LatheGeometry(profile, 44);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function AlloyWheel({
  position,
  side,
  textures,
}: {
  position: [number, number, number];
  side: "left" | "right";
  textures: PbrTextureBundle;
}) {
  const ySpokeAngles = useMemo(
    () => Array.from({ length: 5 }, (_, i) => (i * Math.PI * 2) / 5),
    []
  );
  const tyreGeometry = useMemo(() => createContouredTyreGeometry(), []);

  useEffect(() => {
    return () => {
      tyreGeometry.dispose();
    };
  }, [tyreGeometry]);

  const faceZ = side === "left" ? 0.112 : -0.112;
  const caliperSign = side === "left" ? 1 : -1;

  return (
    <group position={position}>
      {/* Rich Obsidian Rubber Performance Tyre */}
      <mesh geometry={tyreGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          color="#0d1016"
          roughness={0.78}
          metalness={0.04}
          bumpMap={textures.tyreBumpMap}
          bumpScale={0.012}
          roughnessMap={textures.tyreRoughnessMap}
        />
      </mesh>

      {/* Deep Anthracite Inner Alloy Rim Barrel */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.246, 0.246, 0.21, 36]} />
        <meshStandardMaterial color="#181d26" roughness={0.26} metalness={0.92} />
      </mesh>

      {/* Machined Outer Rim Lip */}
      <mesh position={[0, 0, faceZ * 0.94]}>
        <torusGeometry args={[0.241, 0.01, 10, 42]} />
        <meshStandardMaterial color="#c8d2df" roughness={0.14} metalness={0.96} />
      </mesh>

      {/* Cross-Drilled Radial-Brushed Steel Brake Rotor */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, faceZ * 0.34]}>
        <cylinderGeometry args={[0.19, 0.19, 0.028, 32]} />
        <meshStandardMaterial
          color="#7c8798"
          roughness={0.34}
          metalness={0.9}
          roughnessMap={textures.rotorRoughnessMap}
          bumpMap={textures.rotorBumpMap}
          bumpScale={0.008}
        />
      </mesh>

      {/* Brand Orange 6-Piston Brake Caliper */}
      <mesh position={[0.125 * caliperSign, 0.068, faceZ * 0.54]}>
        <boxGeometry args={[0.092, 0.142, 0.072]} />
        <meshPhysicalMaterial
          color="#FD6210"
          roughness={0.2}
          metalness={0.5}
          clearcoat={0.95}
          clearcoatRoughness={0.06}
        />
      </mesh>

      {/* Concave Split-Y 10-Spoke Machined Alloy Face & Hub */}
      <group position={[0, 0, faceZ * 0.88]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.032, 20]} />
          <meshStandardMaterial color="#bac4d2" roughness={0.16} metalness={0.95} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, side === "left" ? 0.017 : -0.017]}>
          <cylinderGeometry args={[0.026, 0.026, 0.008, 16]} />
          <meshStandardMaterial color="#004AA3" roughness={0.24} metalness={0.8} />
        </mesh>
        {ySpokeAngles.map((baseAngle, i) => (
          <group key={i} rotation={[0, 0, baseAngle]}>
            {/* Split Y-Spoke Pair */}
            <mesh position={[0.135, 0.038, 0]} rotation={[0, 0, 0.24]}>
              <boxGeometry args={[0.185, 0.018, 0.016]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.16} metalness={0.95} />
            </mesh>
            <mesh position={[0.135, -0.038, 0]} rotation={[0, 0, -0.24]}>
              <boxGeometry args={[0.185, 0.018, 0.016]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.16} metalness={0.95} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Instanced floor calibration markers across the workshop bay.
 */
function InstancedBayFloorMarkers() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 96;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    let idx = 0;
    for (let x = -7; x <= 7; x += 2) {
      for (let z = -5.5; z <= 5.5; z += 1.8) {
        if (idx >= count) break;
        dummy.position.set(x, 0.004, z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.count = idx;
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <ringGeometry args={[0.032, 0.048, 6]} />
      <meshStandardMaterial
        color="#334155"
        roughness={0.38}
        metalness={0.82}
        transparent
        opacity={0.48}
      />
    </instancedMesh>
  );
}

/**
 * Instanced overhead workshop LED light battens creating sharp linear highlights
 * along the car's metallic clearcoat curves.
 */
function InstancedCeilingLightRig() {
  const housingRef = useRef<THREE.InstancedMesh>(null);
  const tubeRef = useRef<THREE.InstancedMesh>(null);
  const count = 8;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const housings = housingRef.current;
    const tubes = tubeRef.current;
    if (!housings || !tubes) return;

    let idx = 0;
    for (let i = 0; i < 4; i++) {
      const xPos = -2.4 + i * 1.6;
      for (const zPos of [-1.55, 1.55]) {
        if (idx >= count) break;
        dummy.position.set(xPos, 4.15, zPos);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        housings.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(xPos, 4.11, zPos);
        dummy.updateMatrix();
        tubes.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    housings.count = idx;
    tubes.count = idx;
    housings.instanceMatrix.needsUpdate = true;
    tubes.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  return (
    <group>
      <instancedMesh ref={housingRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[1.18, 0.055, 0.14]} />
        <meshStandardMaterial color="#141923" roughness={0.45} metalness={0.85} />
      </instancedMesh>
      <instancedMesh ref={tubeRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[1.1, 0.02, 0.075]} />
        <meshBasicMaterial color={[1.9, 2.25, 2.9]} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/**
 * Instanced architectural workshop bay steel H-columns and dark acoustic wall panels.
 */
function InstancedBayArchitecture() {
  const columnRef = useRef<THREE.InstancedMesh>(null);
  const slatRef = useRef<THREE.InstancedMesh>(null);
  const columnCount = 12;
  const slatCount = 36;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const columns = columnRef.current;
    const slats = slatRef.current;
    if (!columns || !slats) return;

    let cIdx = 0;
    for (let i = 0; i < 6; i++) {
      const x = -5.5 + i * 2.2;
      for (const z of [-4.8, 4.8]) {
        if (cIdx >= columnCount) break;
        dummy.position.set(x, 2.3, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        columns.setMatrixAt(cIdx++, dummy.matrix);
      }
    }
    columns.count = cIdx;
    columns.instanceMatrix.needsUpdate = true;

    let sIdx = 0;
    for (let i = 0; i < slatCount; i++) {
      const x = -6.2 + i * 0.42;
      dummy.position.set(x, 2.1, -5.35);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      slats.setMatrixAt(sIdx++, dummy.matrix);
    }
    slats.count = sIdx;
    slats.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  return (
    <group>
      <instancedMesh ref={columnRef} args={[undefined, undefined, columnCount]}>
        <boxGeometry args={[0.18, 4.6, 0.28]} />
        <meshStandardMaterial color="#10151f" roughness={0.58} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={slatRef} args={[undefined, undefined, slatCount]}>
        <boxGeometry args={[0.14, 4.2, 0.12]} />
        <meshStandardMaterial color="#0d121a" roughness={0.68} metalness={0.45} />
      </instancedMesh>
    </group>
  );
}

/**
 * Clean linear HDR volumetric light shaft shader with smooth Fresnel edge fade
 * and longitudinal attenuation—kept below bloom blowout so it never fogs the car.
 */
function VolumetricLightBeam({
  position,
  rotation,
  topRadius = 0.08,
  bottomRadius = 1.45,
  height = 4.0,
  color = "#6ea8ff",
  opacity = 0.06,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  topRadius?: number;
  bottomRadius?: number;
  height?: number;
  color?: string;
  opacity?: number;
}) {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPosition;
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPosition.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPosition;
        void main() {
          vec3 normalDir = normalize(vNormalView);
          vec3 viewDir = normalize(vViewPosition);
          float fresnel = pow(abs(dot(normalDir, viewDir)), 2.8);
          float axial = smoothstep(0.0, 0.42, vUv.y) * smoothstep(0.0, 0.16, 1.0 - vUv.y);
          float alpha = fresnel * axial * uOpacity;
          gl_FragColor = vec4(uColor * 0.65, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
  }, [color, opacity]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <mesh position={position} rotation={rotation} material={material}>
      <cylinderGeometry args={[topRadius, bottomRadius, height, 36, 1, true]} />
    </mesh>
  );
}

function BayAmbientParticles({ count }: { count: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 45.164) * 43758.5453;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 11;
      arr[i * 3 + 1] = (s2 - Math.floor(s2)) * 3.6 + 0.25;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 8;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.012;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.02}
        color="#9ec3ff"
        transparent
        opacity={0.28}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.09 },
    uSaturation: { value: 1.1 },
    uVignette: { value: 0.26 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.92, 0.96, 1.05);
      vec3 highlightTint = vec3(1.04, 1.00, 0.95);
      col *= mix(shadowTint, highlightTint, smoothstep(0.04, 0.85, luma));

      col = mix(vec3(luma), col, uSaturation);
      col = max(vec3(0.0), (col - 0.08) * uContrast + 0.08);

      vec2 distVec = (vUv - vec2(0.64, 0.5)) * vec2(1.15, 1.0);
      float vig = 1.0 - dot(distVec, distVec) * uVignette;
      col *= clamp(vig, 0.64, 1.0);

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

/**
 * HDR Postprocessing: RenderPass -> UnrealBloomPass -> ColorGradingPass -> OutputPass.
 */
function WorkshopPostProcessing({ lowPower }: { lowPower: boolean }) {
  const { gl, scene, camera, size } = useThree();

  const pipeline = useMemo(() => {
    const pixelRatio = gl.getPixelRatio();
    const width = Math.max(1, Math.floor(size.width * pixelRatio));
    const height = Math.max(1, Math.floor(size.height * pixelRatio));

    const rt = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: lowPower ? 0 : 2,
    });

    const composer = new EffectComposer(gl, rt);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(size.width, size.height);

    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      lowPower ? 0.18 : 0.28,
      0.34,
      1.45
    );
    const colorGradingPass = new ShaderPass(ColorGradingShader);
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(colorGradingPass);
    composer.addPass(outputPass);

    return { composer, rt, bloomPass, colorGradingPass, outputPass };
  }, [gl, scene, camera, lowPower, size.width, size.height]);

  useEffect(() => {
    return () => {
      pipeline.bloomPass.dispose();
      pipeline.colorGradingPass.dispose();
      pipeline.outputPass.dispose();
      pipeline.rt.dispose();
      pipeline.composer.dispose();
    };
  }, [pipeline]);

  useFrame(() => {
    pipeline.composer.render();
  }, 1);

  return null;
}

function InspectionBayContent({ lowPower }: { lowPower: boolean }) {
  const { camera, pointer, gl } = useThree();

  const textures = useMemo(
    () => createProceduralPbrTextures(Math.min(8, gl.capabilities.getMaxAnisotropy())),
    [gl]
  );

  const bodyGeometry = useMemo(() => createSculptedCarBodyGeometry(), []);
  const glassGeometry = useMemo(() => createSculptedCabinGeometry(), []);
  const roofGeometry = useMemo(() => createPaintedRoofPanelGeometry(), []);

  useEffect(() => {
    return () => {
      bodyGeometry.dispose();
      glassGeometry.dispose();
      roofGeometry.dispose();
      textures.dispose();
    };
  }, [bodyGeometry, glassGeometry, roofGeometry, textures]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Grounded eye-level front three-quarter angle framing the car cleanly on the right
    const targetX = -3.65 + Math.sin(t * 0.15) * 0.32 + pointer.x * 0.26;
    const targetY = 1.24 + pointer.y * 0.12;
    const targetZ = 4.18 + Math.cos(t * 0.15) * 0.28;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.045);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.045);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.045);
    camera.lookAt(-0.92, 0.56, -0.58);
  });

  return (
    <>
      <color attach="background" args={["#070A10"]} />
      <fog attach="fog" args={["#070A10", 14, 32]} />

      {/* Focused High-Contrast Studio Lighting Rig */}
      <ambientLight intensity={0.2} color="#b8ccff" />
      <directionalLight
        position={[-4.5, 6.4, 4.2]}
        intensity={2.7}
        color="#f6f9ff"
        castShadow={!lowPower}
        shadow-mapSize-width={lowPower ? 512 : 1024}
        shadow-mapSize-height={lowPower ? 512 : 1024}
      />
      <spotLight
        position={[-2.2, 4.4, 1.4]}
        angle={0.55}
        penumbra={0.85}
        intensity={16}
        color="#7db7ff"
      />
      <spotLight
        position={[3.8, 3.1, -3.2]}
        angle={0.48}
        penumbra={0.88}
        intensity={14}
        color="#FD6210"
      />

      {/* Razor-Sharp Automotive Studio Reflection Softbox Strips */}
      <Environment resolution={lowPower ? 128 : 256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={3.4}
            color="#ffffff"
            scale={[12, 0.34, 1]}
            position={[0, 4.8, 0.55]}
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#d8e8ff"
            scale={[10, 0.24, 1]}
            position={[0, 4.5, -0.85]}
          />
          <Lightformer
            form="rect"
            intensity={1.9}
            color="#004AA3"
            scale={[8, 0.28, 1]}
            position={[-4.5, 1.7, -2.5]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#FD6210"
            scale={[6, 0.26, 1]}
            position={[4.5, 1.2, 2.5]}
            rotation={[0, -Math.PI / 2, 0]}
          />
        </group>
      </Environment>

      {/* Dark Epoxy Workshop Floor with Real-Time Planar Reflections */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 32]} />
        <MeshReflectorMaterial
          resolution={lowPower ? 256 : 512}
          blur={lowPower ? [120, 35] : [220, 60]}
          mixBlur={0.75}
          mixStrength={1.35}
          mirror={0.48}
          roughness={0.44}
          metalness={0.62}
          color="#0b0f16"
          map={textures.floorMap}
          roughnessMap={textures.floorRoughnessMap}
          bumpMap={textures.floorBumpMap}
          bumpScale={0.004}
        />
      </mesh>

      <InstancedBayFloorMarkers />
      <InstancedCeilingLightRig />
      <InstancedBayArchitecture />

      {/* Workshop Hydraulic Lift Bay Columns flanking the inspection platform */}
      {[-1.78, 1.78].map((zPos, i) => (
        <group key={i} position={[-0.1, 1.45, zPos]}>
          <mesh>
            <boxGeometry args={[0.24, 2.9, 0.22]} />
            <meshStandardMaterial color="#161d28" roughness={0.48} metalness={0.78} />
          </mesh>
          <mesh position={[-0.125, 0.15, 0]}>
            <boxGeometry args={[0.02, 2.1, 0.08]} />
            <meshStandardMaterial color="#004AA3" roughness={0.35} metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Hydraulic Scissor Lift Bay Platform with Diamond-Plate PBR Decking */}
      <group position={[0, 0.04, 0]}>
        <mesh receiveShadow position={[0, 0.02, 0]}>
          <boxGeometry args={[4.95, 0.042, 2.38]} />
          <meshStandardMaterial
            color="#181f2a"
            map={textures.deckMap}
            roughnessMap={textures.deckRoughnessMap}
            bumpMap={textures.deckBumpMap}
            bumpScale={0.007}
            roughness={0.52}
            metalness={0.8}
          />
        </mesh>
        {/* Subtle Cobalt Safety Strip & Brand Orange Front Wheel Stop */}
        <mesh position={[0, 0.046, 1.16]}>
          <boxGeometry args={[4.94, 0.014, 0.028]} />
          <meshBasicMaterial color={[0.1, 0.55, 1.5]} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.046, -1.16]}>
          <boxGeometry args={[4.94, 0.014, 0.028]} />
          <meshBasicMaterial color={[0.1, 0.55, 1.5]} toneMapped={false} />
        </mesh>
        <mesh position={[-2.36, 0.05, 0]}>
          <boxGeometry args={[0.055, 0.026, 2.18]} />
          <meshBasicMaterial color={[1.6, 0.52, 0.08]} toneMapped={false} />
        </mesh>
      </group>

      {/* Realistic Contoured 3D Executive Sports GT */}
      <group position={[0, 0.085, 0]}>
        {/* Sculpted Clearcoat Metallic Bodywork with Micro-Flake PBR Maps */}
        <mesh geometry={bodyGeometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#17202e"
            metalness={0.9}
            roughness={0.16}
            roughnessMap={textures.paintRoughnessMap}
            bumpMap={textures.paintBumpMap}
            bumpScale={0.0012}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={1.65}
          />
        </mesh>

        {/* Painted Clearcoat Roof Panel */}
        <mesh geometry={roofGeometry} castShadow>
          <meshPhysicalMaterial
            color="#141c29"
            metalness={0.9}
            roughness={0.15}
            roughnessMap={textures.paintRoughnessMap}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={1.65}
          />
        </mesh>

        {/* Recessed Smoked Obsidian Glasshouse Windows */}
        <mesh geometry={glassGeometry}>
          <meshPhysicalMaterial
            color="#030509"
            metalness={0.22}
            roughness={0.025}
            clearcoat={1}
            clearcoatRoughness={0.015}
            envMapIntensity={1.85}
          />
        </mesh>

        {/* Sculpted Gloss-Black A-Pillars, B-Pillars & C-Pillars */}
        {[1, -1].map((sideSign) => (
          <group key={sideSign}>
            {/* A-Pillar */}
            <mesh
              position={[-0.48, 1.07, 0.62 * sideSign]}
              rotation={[-0.24 * sideSign, 0, 0.62]}
            >
              <boxGeometry args={[0.74, 0.042, 0.045]} />
              <meshPhysicalMaterial color="#0b0f16" roughness={0.18} metalness={0.7} clearcoat={1} />
            </mesh>
            {/* B-Pillar */}
            <mesh
              position={[0.28, 1.09, 0.63 * sideSign]}
              rotation={[-0.3 * sideSign, 0, -0.05]}
            >
              <boxGeometry args={[0.075, 0.39, 0.032]} />
              <meshPhysicalMaterial color="#090c12" roughness={0.22} metalness={0.5} clearcoat={0.8} />
            </mesh>
            {/* C-Pillar */}
            <mesh
              position={[1.28, 1.08, 0.59 * sideSign]}
              rotation={[-0.22 * sideSign, 0, -0.45]}
            >
              <boxGeometry args={[0.68, 0.055, 0.055]} />
              <meshPhysicalMaterial color="#17202e" roughness={0.16} metalness={0.9} clearcoat={1} />
            </mesh>
          </group>
        ))}

        {/* Deep Inner Wheel-Well Liners (completely inside fenders) & Arch Flare Lips */}
        {[
          [-1.36, 0.348, 0.65, 0.875],
          [1.34, 0.348, 0.65, 0.90],
          [-1.36, 0.348, -0.65, -0.875],
          [1.34, 0.348, -0.65, -0.90],
        ].map(([wx, wy, wz, archZ], idx) => (
          <group key={idx}>
            <mesh position={[wx!, wy!, wz!]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.37, 0.37, 0.25, 28]} />
              <meshStandardMaterial color="#06080b" roughness={0.96} metalness={0.04} />
            </mesh>
            <mesh position={[wx!, wy! + 0.01, archZ!]}>
              <torusGeometry args={[0.415, 0.022, 10, 32, Math.PI]} />
              <meshPhysicalMaterial
                color="#17202e"
                metalness={0.88}
                roughness={0.18}
                clearcoat={1}
              />
            </mesh>
          </group>
        ))}

        {/* Gloss-Black Side Rocker Skirts & Door Handles */}
        {[1, -1].map((sideSign) => (
          <group key={sideSign}>
            <mesh position={[0, 0.22, 0.87 * sideSign]}>
              <boxGeometry args={[2.15, 0.045, 0.06]} />
              <meshStandardMaterial color="#0c1017" roughness={0.35} metalness={0.5} />
            </mesh>
            <mesh position={[0.24, 0.72, 0.895 * sideSign]}>
              <boxGeometry args={[0.14, 0.022, 0.022]} />
              <meshStandardMaterial color="#2a3547" roughness={0.22} metalness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Sculpted Wing Mirrors */}
        {[1, -1].map((sideSign) => (
          <group key={sideSign} position={[-0.64, 0.89, 0.85 * sideSign]}>
            <mesh position={[0, -0.025, -0.045 * sideSign]}>
              <boxGeometry args={[0.075, 0.028, 0.085]} />
              <meshStandardMaterial color="#0d1118" roughness={0.35} metalness={0.7} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.15, 0.07, 0.13]} />
              <meshPhysicalMaterial
                color="#17202e"
                metalness={0.9}
                roughness={0.16}
                clearcoat={1}
              />
            </mesh>
          </group>
        ))}

        {/* Front Recessed Performance Grille + Horizontal Louvers + Lower Air Curtains */}
        <mesh position={[-2.27, 0.39, 0]}>
          <boxGeometry args={[0.04, 0.19, 0.96]} />
          <meshStandardMaterial color="#05070b" roughness={0.55} metalness={0.5} />
        </mesh>
        {[-0.06, -0.02, 0.02, 0.06].map((yOff, idx) => (
          <mesh key={idx} position={[-2.288, 0.39 + yOff, 0]}>
            <boxGeometry args={[0.014, 0.012, 0.92]} />
            <meshStandardMaterial color="#2a3444" roughness={0.28} metalness={0.85} />
          </mesh>
        ))}
        {/* Satin-Silver Grille Surround Frame */}
        <mesh position={[-2.286, 0.485, 0]}>
          <boxGeometry args={[0.016, 0.014, 0.98]} />
          <meshStandardMaterial color="#6e7b8f" roughness={0.22} metalness={0.92} />
        </mesh>
        <mesh position={[-2.286, 0.295, 0]}>
          <boxGeometry args={[0.016, 0.014, 0.98]} />
          <meshStandardMaterial color="#6e7b8f" roughness={0.22} metalness={0.92} />
        </mesh>
        {[1, -1].map((sideSign) => (
          <mesh key={sideSign} position={[-2.25, 0.33, 0.64 * sideSign]}>
            <boxGeometry args={[0.04, 0.11, 0.26]} />
            <meshStandardMaterial color="#080b10" roughness={0.6} metalness={0.4} />
          </mesh>
        ))}

        {/* Integrated Front Carbon Aero Chin Splitter */}
        <mesh position={[-2.22, 0.215, 0]}>
          <boxGeometry args={[0.2, 0.028, 1.66]} />
          <meshStandardMaterial color="#0f131b" roughness={0.36} metalness={0.48} />
        </mesh>

        {/* Front UK Number Plate */}
        <mesh position={[-2.295, 0.35, 0]}>
          <boxGeometry args={[0.012, 0.095, 0.44]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.48} metalness={0.05} />
        </mesh>
        <mesh position={[-2.298, 0.35, -0.195]}>
          <boxGeometry args={[0.014, 0.095, 0.048]} />
          <meshStandardMaterial color="#004AA3" roughness={0.42} />
        </mesh>

        {/* Sculpted LED Matrix Headlights + Sharp DRL Signatures (Crisp Bloom) */}
        {[1, -1].map((sideSign) => (
          <group key={sideSign} position={[-2.20, 0.54, 0.59 * sideSign]}>
            <mesh>
              <boxGeometry args={[0.13, 0.068, 0.36]} />
              <meshPhysicalMaterial
                color="#090d14"
                roughness={0.06}
                metalness={0.28}
                clearcoat={1}
              />
            </mesh>
            {/* Sharp DRL Blade */}
            <mesh position={[-0.062, -0.015, 0]}>
              <boxGeometry args={[0.018, 0.016, 0.32]} />
              <meshBasicMaterial color={[2.5, 3.2, 4.6]} toneMapped={false} />
            </mesh>
            {/* Dual LED Projector Lenses */}
            <mesh position={[-0.062, 0.012, -0.06 * sideSign]}>
              <boxGeometry args={[0.018, 0.022, 0.075]} />
              <meshBasicMaterial color={[3.0, 3.6, 4.8]} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {/* Subtle Tight Headlight Volumetric Cones */}
        <VolumetricLightBeam
          position={[-3.02, 0.46, 0.59]}
          rotation={[0, 0, -Math.PI / 2 + 0.06]}
          topRadius={0.055}
          bottomRadius={0.36}
          height={1.55}
          color="#a8d1ff"
          opacity={0.055}
        />
        <VolumetricLightBeam
          position={[-3.02, 0.46, -0.59]}
          rotation={[0, 0, -Math.PI / 2 + 0.06]}
          topRadius={0.055}
          bottomRadius={0.36}
          height={1.55}
          color="#a8d1ff"
          opacity={0.055}
        />

        {/* Rear Full-Width OLED Taillight Strip */}
        <mesh position={[2.23, 0.76, 0]}>
          <boxGeometry args={[0.036, 0.026, 1.46]} />
          <meshBasicMaterial color={[4.2, 0.78, 0.14]} toneMapped={false} />
        </mesh>

        {/* Rear Aero Diffuser & Quad Brushed Exhaust Finishers */}
        <mesh position={[2.18, 0.24, 0]}>
          <boxGeometry args={[0.14, 0.075, 1.4]} />
          <meshStandardMaterial color="#0b0e14" roughness={0.44} metalness={0.5} />
        </mesh>
        {[0.46, 0.58, -0.46, -0.58].map((zPos, i) => (
          <mesh
            key={i}
            position={[2.24, 0.24, zPos]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.042, 0.042, 0.08, 20]} />
            <meshStandardMaterial color="#b4becd" roughness={0.18} metalness={0.96} />
          </mesh>
        ))}

        {/* Four Concave Split-Y Alloy Wheels with PBR Tread & Orange Calipers */}
        <AlloyWheel position={[-1.36, 0.348, 0.835]} side="left" textures={textures} />
        <AlloyWheel position={[1.34, 0.348, 0.845]} side="left" textures={textures} />
        <AlloyWheel position={[-1.36, 0.348, -0.835]} side="right" textures={textures} />
        <AlloyWheel position={[1.34, 0.348, -0.845]} side="right" textures={textures} />
      </group>

      {/* Subtle Overhead Studio Volumetric Light Shafts (zero haze wash-out) */}
      <VolumetricLightBeam
        position={[-1.3, 2.35, 0.25]}
        rotation={[0.05, 0, -0.16]}
        topRadius={0.22}
        bottomRadius={1.75}
        height={3.9}
        color="#64a4ff"
        opacity={0.05}
      />
      <VolumetricLightBeam
        position={[1.95, 2.35, -0.35]}
        rotation={[-0.07, 0, 0.2]}
        topRadius={0.2}
        bottomRadius={1.65}
        height={3.9}
        color="#fd8336"
        opacity={0.04}
      />

      <BayAmbientParticles count={lowPower ? 70 : 160} />

      <WorkshopPostProcessing lowPower={lowPower} />
    </>
  );
}

export default function Workshop3DScene({
  isVisible,
  lowPower,
}: Workshop3DSceneProps) {
  return (
    <Canvas
      shadows={lowPower ? false : "percentage"}
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      frameloop={isVisible ? "always" : "demand"}
      camera={{ position: [-3.65, 1.24, 4.18], fov: 36, near: 0.1, far: 45 }}
      gl={{
        antialias: !lowPower,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      className="h-full w-full"
    >
      <InspectionBayContent lowPower={lowPower} />
    </Canvas>
  );
}
