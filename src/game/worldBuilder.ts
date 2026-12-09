import * as THREE from 'three';
import type { SampledTrack, SeasonId, TrackTheme } from './types';

export interface WorldBuildResult {
  group: THREE.Group;
  clouds: THREE.Group;
  checkpointRings: THREE.Mesh[];
  themePalette: {
    skyColor: number;
    fogColor: number;
    sunColor: number;
    sunIntensity: number;
    hemiSkyColor: number;
    hemiGroundColor: number;
  };
  dispose: () => void;
}

interface PaletteSpec {
  skyColor: number;
  fogColor: number;
  sunColor: number;
  sunIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  grassLow: THREE.Color;
  grassHigh: THREE.Color;
  treeFoliage1: THREE.Color;
  treeFoliage2: THREE.Color;
  trunkColor: number;
  rockColor: THREE.Color;
  curbHex: string;
  curbHexNum: number;
  treeShape: 'cone' | 'canopy';
  waterMode: 'none' | 'ocean' | 'ice';
}

function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#333b48';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 42 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v}, ${v + 5}, ${v + 12})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#e8ecf2';
  ctx.fillRect(16, 0, 10, 512);
  ctx.fillRect(486, 0, 10, 512);

  ctx.fillStyle = 'rgba(248, 240, 224, 0.65)';
  ctx.fillRect(251, 32, 10, 190);
  ctx.fillRect(251, 288, 10, 190);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCurbTexture(maxAnisotropy: number, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = '#faf3e8';
  ctx.fillRect(0, 128, 64, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBoostTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f2926';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(8, 0, 12, 256);
  ctx.fillRect(236, 0, 12, 256);

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const offsetY of [82, 194]) {
    ctx.beginPath();
    ctx.moveTo(48, offsetY + 42);
    ctx.lineTo(128, offsetY - 26);
    ctx.lineTo(208, offsetY + 42);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCheckerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const size = 32;
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#faf3e8' : '#1e293b';
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function getBaseThemeSpec(
  theme: TrackTheme,
  hasWater?: 'ocean' | 'ice'
): PaletteSpec {
  switch (theme) {
    case 'coastal':
      return {
        skyColor: 0xc2e9fb,
        fogColor: 0xd0eefc,
        sunColor: 0xfff5dc,
        sunIntensity: 2.1,
        hemiSkyColor: 0xdaf2ff,
        hemiGroundColor: 0xc9b48d,
        grassLow: new THREE.Color(0xe6cf9c),
        grassHigh: new THREE.Color(0x63ad6a),
        treeFoliage1: new THREE.Color(0x2f9160),
        treeFoliage2: new THREE.Color(0x52b372),
        trunkColor: 0x7c5a3f,
        rockColor: new THREE.Color(0x9ea5a8),
        curbHex: '#0d9488',
        curbHexNum: 0x0d9488,
        treeShape: 'canopy',
        waterMode: hasWater ?? 'ocean',
      };
    case 'terrace':
      return {
        skyColor: 0xf4d8b8,
        fogColor: 0xf0cfa8,
        sunColor: 0xffe6bd,
        sunIntensity: 2.1,
        hemiSkyColor: 0xfae1c3,
        hemiGroundColor: 0x9b6e49,
        grassLow: new THREE.Color(0xc28a56),
        grassHigh: new THREE.Color(0x9e633c),
        treeFoliage1: new THREE.Color(0x5b8a5a),
        treeFoliage2: new THREE.Color(0x7ca163),
        trunkColor: 0x6b4f3a,
        rockColor: new THREE.Color(0xb07c59),
        curbHex: '#e85d44',
        curbHexNum: 0xe85d44,
        treeShape: 'cone',
        waterMode: 'none',
      };
    case 'autumn_forest':
      return {
        skyColor: 0xf5d9bc,
        fogColor: 0xf2cfa9,
        sunColor: 0xffe0b2,
        sunIntensity: 1.95,
        hemiSkyColor: 0xffe4c4,
        hemiGroundColor: 0x875838,
        grassLow: new THREE.Color(0xa67746),
        grassHigh: new THREE.Color(0x7e4d30),
        treeFoliage1: new THREE.Color(0xd9532f),
        treeFoliage2: new THREE.Color(0xe89b25),
        trunkColor: 0x5c3e2c,
        rockColor: new THREE.Color(0x8c7b70),
        curbHex: '#d97706',
        curbHexNum: 0xd97706,
        treeShape: 'canopy',
        waterMode: 'none',
      };
    case 'glacier':
      return {
        skyColor: 0xd2e7f7,
        fogColor: 0xdcecf9,
        sunColor: 0xf0f7ff,
        sunIntensity: 2.0,
        hemiSkyColor: 0xe0f0ff,
        hemiGroundColor: 0x93b1c9,
        grassLow: new THREE.Color(0xeef6fc),
        grassHigh: new THREE.Color(0xbcd1e3),
        treeFoliage1: new THREE.Color(0x4f7f96),
        treeFoliage2: new THREE.Color(0xb5d3e3),
        trunkColor: 0x56463d,
        rockColor: new THREE.Color(0x7b93ab),
        curbHex: '#0284c7',
        curbHexNum: 0x0284c7,
        treeShape: 'cone',
        waterMode: hasWater ?? 'ice',
      };
    case 'desert_mesa':
      return {
        skyColor: 0xf9cf9e,
        fogColor: 0xf5c896,
        sunColor: 0xffd79e,
        sunIntensity: 2.15,
        hemiSkyColor: 0xffe0b8,
        hemiGroundColor: 0xa65c3a,
        grassLow: new THREE.Color(0xd99b66),
        grassHigh: new THREE.Color(0xb35c3b),
        treeFoliage1: new THREE.Color(0x6b8749),
        treeFoliage2: new THREE.Color(0x8ba152),
        trunkColor: 0x6e4e37,
        rockColor: new THREE.Color(0xba6b47),
        curbHex: '#ea580c',
        curbHexNum: 0xea580c,
        treeShape: 'cone',
        waterMode: 'none',
      };
    case 'sakura':
      return {
        skyColor: 0xe3ecfc,
        fogColor: 0xebdffa,
        sunColor: 0xfff0eb,
        sunIntensity: 1.95,
        hemiSkyColor: 0xf5e8ff,
        hemiGroundColor: 0x6b8c58,
        grassLow: new THREE.Color(0x83bf6d),
        grassHigh: new THREE.Color(0x5d9452),
        treeFoliage1: new THREE.Color(0xf48fb1),
        treeFoliage2: new THREE.Color(0xfbcfe8),
        trunkColor: 0x5c4238,
        rockColor: new THREE.Color(0x8e939e),
        curbHex: '#ec4899',
        curbHexNum: 0xec4899,
        treeShape: 'canopy',
        waterMode: 'none',
      };
    case 'skyline':
      return {
        skyColor: 0xc8e1f5,
        fogColor: 0xd4e6f5,
        sunColor: 0xfff3de,
        sunIntensity: 2.0,
        hemiSkyColor: 0xd6ebff,
        hemiGroundColor: 0x738594,
        grassLow: new THREE.Color(0x74a38a),
        grassHigh: new THREE.Color(0xdce6f0),
        treeFoliage1: new THREE.Color(0x2f6b55),
        treeFoliage2: new THREE.Color(0x458068),
        trunkColor: 0x5e4637,
        rockColor: new THREE.Color(0x8899aa),
        curbHex: '#0ea5e9',
        curbHexNum: 0x0ea5e9,
        treeShape: 'cone',
        waterMode: 'none',
      };
    case 'meadow':
    default:
      return {
        skyColor: 0xd9ecfa,
        fogColor: 0xd9ecfa,
        sunColor: 0xfff0d4,
        sunIntensity: 2.0,
        hemiSkyColor: 0xd4ebff,
        hemiGroundColor: 0x6f7d58,
        grassLow: new THREE.Color(0x74b362),
        grassHigh: new THREE.Color(0x5c964d),
        treeFoliage1: new THREE.Color(0x3e7d47),
        treeFoliage2: new THREE.Color(0x529954),
        trunkColor: 0x6b4f3a,
        rockColor: new THREE.Color(0x8c969e),
        curbHex: '#e85d44',
        curbHexNum: 0xe85d44,
        treeShape: 'cone',
        waterMode: 'none',
      };
  }
}

function lerpHex(baseHex: number, targetHex: number, t: number): number {
  const c = new THREE.Color(baseHex).lerp(new THREE.Color(targetHex), t);
  return c.getHex();
}

function getThemeAndSeasonPalette(
  theme: TrackTheme,
  season: SeasonId,
  hasWater?: 'ocean' | 'ice'
): PaletteSpec {
  const spec = getBaseThemeSpec(theme, hasWater);

  if (season === 'spring') {
    spec.skyColor = lerpHex(spec.skyColor, 0xdbeeff, 0.35);
    spec.fogColor = lerpHex(spec.fogColor, 0xe4f1ff, 0.35);
    spec.sunColor = lerpHex(spec.sunColor, 0xfff4e0, 0.5);
    spec.grassLow.lerp(new THREE.Color(0x82c46c), 0.32);
    spec.grassHigh.lerp(new THREE.Color(0x5e9c53), 0.32);
    if (theme !== 'sakura') {
      spec.treeFoliage1.lerp(new THREE.Color(0x53a358), 0.35);
      spec.treeFoliage2.lerp(new THREE.Color(0xf4a8c0), theme === 'meadow' ? 0.38 : 0.16);
    }
    if (spec.waterMode === 'ice' && theme !== 'glacier') {
      spec.waterMode = 'ocean';
    }
  } else if (season === 'summer') {
    spec.skyColor = lerpHex(spec.skyColor, 0xbfe6ff, 0.35);
    spec.fogColor = lerpHex(spec.fogColor, 0xd1eeff, 0.3);
    spec.sunColor = 0xfff3cf;
    spec.sunIntensity = 2.15;
    spec.grassLow.lerp(new THREE.Color(0x8fc25b), theme === 'desert_mesa' ? 0.12 : 0.28);
    spec.grassHigh.lerp(new THREE.Color(0x548c42), theme === 'desert_mesa' ? 0.12 : 0.25);
    if (theme !== 'sakura') {
      spec.treeFoliage1.lerp(new THREE.Color(0x2f8041), 0.32);
      spec.treeFoliage2.lerp(new THREE.Color(0x5ca64e), 0.32);
    }
    if (theme === 'glacier') {
      spec.waterMode = 'ocean';
      spec.grassLow.lerp(new THREE.Color(0x91b8a3), 0.38);
    }
  } else if (season === 'fall') {
    spec.skyColor = lerpHex(spec.skyColor, 0xf5d4b0, 0.55);
    spec.fogColor = lerpHex(spec.fogColor, 0xf2cfa5, 0.55);
    spec.sunColor = 0xffd7a3;
    spec.sunIntensity = 1.95;
    spec.hemiSkyColor = 0xffdfc2;
    spec.hemiGroundColor = 0x8f5b38;
    spec.grassLow.lerp(new THREE.Color(0xba7c45), 0.65);
    spec.grassHigh.lerp(new THREE.Color(0x85492c), 0.62);
    spec.treeFoliage1.lerp(new THREE.Color(0xd9532f), 0.72);
    spec.treeFoliage2.lerp(new THREE.Color(0xeba32a), 0.75);
    spec.rockColor.lerp(new THREE.Color(0x9c7b68), 0.4);
    if (theme === 'meadow' || theme === 'terrace') {
      spec.curbHex = '#d97706';
      spec.curbHexNum = 0xd97706;
    }
  } else if (season === 'winter') {
    spec.skyColor = lerpHex(spec.skyColor, 0xd8eaf8, 0.65);
    spec.fogColor = lerpHex(spec.fogColor, 0xe1effa, 0.65);
    spec.sunColor = 0xf2f7ff;
    spec.sunIntensity = 1.92;
    spec.hemiSkyColor = 0xe2f0ff;
    spec.hemiGroundColor = 0x99aec2;
    spec.grassLow.lerp(new THREE.Color(0xf0f6fc), 0.82);
    spec.grassHigh.lerp(new THREE.Color(0xc4d4e3), 0.75);
    spec.treeFoliage1.lerp(new THREE.Color(0x4a778c), 0.72);
    spec.treeFoliage2.lerp(new THREE.Color(0xdbeaf5), 0.72);
    spec.rockColor.lerp(new THREE.Color(0x8a9bad), 0.55);
    if (spec.waterMode === 'ocean') {
      spec.waterMode = 'ice';
    }
    if (theme === 'meadow' || theme === 'terrace') {
      spec.curbHex = '#0284c7';
      spec.curbHexNum = 0x0284c7;
    }
  }

  return spec;
}

export function buildTrackWorld(
  sampled: SampledTrack,
  maxAnisotropy: number,
  enableShadows: boolean,
  season: SeasonId
): WorldBuildResult {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackRes = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  const clouds = new THREE.Group();
  const checkpointRings: THREE.Mesh[] = [];
  const palette = getThemeAndSeasonPalette(
    sampled.def.theme,
    season,
    sampled.def.hasWater
  );

  const roadTex = trackRes(createRoadTexture(maxAnisotropy));
  const curbTex = trackRes(createCurbTexture(maxAnisotropy, palette.curbHex));
  const boostTex = trackRes(createBoostTexture(maxAnisotropy));
  const checkerTex = trackRes(createCheckerTexture(maxAnisotropy));

  const samples = sampled.samples;
  const n = samples.length;

  // 1. Build Continuous Ribbon Road Deck + Underside + Curbs + Guardrails
  const roadVerts: number[] = [];
  const roadUvs: number[] = [];
  const roadIndices: number[] = [];

  const curbVerts: number[] = [];
  const curbUvs: number[] = [];
  const curbIndices: number[] = [];

  const wallVerts: number[] = [];
  const wallColors: number[] = [];
  const wallIndices: number[] = [];

  const boostVerts: number[] = [];
  const boostUvs: number[] = [];
  const boostIndices: number[] = [];

  const roadMat = trackRes(
    new THREE.MeshStandardMaterial({
      map: roadTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const curbMat = trackRes(
    new THREE.MeshStandardMaterial({
      map: curbTex,
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.05,
    })
  );

  const wallMat = trackRes(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      metalness: 0.1,
      flatShading: true,
    })
  );

  const boostMat = trackRes(
    new THREE.MeshStandardMaterial({
      map: boostTex,
      color: 0xffffff,
      emissive: 0x10b981,
      emissiveMap: boostTex,
      emissiveIntensity: 0.38,
      roughness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const c1 = new THREE.Color(0xfaf3e8);
  const c2 = new THREE.Color(palette.curbHexNum);

  for (let i = 0; i < n; i++) {
    const s0 = samples[i];
    const s1 = samples[(i + 1) % n];
    if (s0.isGap) continue;

    const hw0 = s0.width * 0.5;
    const hw1 = s1.width * 0.5;
    const curbW = 0.75;
    const wallH = 0.75;
    const deckThick = 0.85;

    const u0 = s0.dist / 12;
    const u1 = (i === n - 1 ? sampled.totalLength : s1.dist) / 12;

    // Road Top Surface (4 verts per quad, +Y normal)
    const rBase = roadVerts.length / 3;
    roadVerts.push(
      s0.pos.x + s0.right.x * hw0, s0.pos.y + s0.right.y * hw0, s0.pos.z + s0.right.z * hw0,
      s0.pos.x - s0.right.x * hw0, s0.pos.y - s0.right.y * hw0, s0.pos.z - s0.right.z * hw0,
      s1.pos.x + s1.right.x * hw1, s1.pos.y + s1.right.y * hw1, s1.pos.z + s1.right.z * hw1,
      s1.pos.x - s1.right.x * hw1, s1.pos.y - s1.right.y * hw1, s1.pos.z - s1.right.z * hw1
    );
    roadUvs.push(0, u0, 1, u0, 0, u1, 1, u1);
    roadIndices.push(rBase, rBase + 2, rBase + 1, rBase + 1, rBase + 2, rBase + 3);

    // Underside Deck Skirt (-Y normal)
    const uBase = wallVerts.length / 3;
    const underCol = new THREE.Color(0x475569);
    const leftBot0 = {
      x: s0.pos.x + s0.right.x * (hw0 + curbW) - s0.normal.x * deckThick,
      y: s0.pos.y + s0.right.y * (hw0 + curbW) - s0.normal.y * deckThick,
      z: s0.pos.z + s0.right.z * (hw0 + curbW) - s0.normal.z * deckThick,
    };
    const rightBot0 = {
      x: s0.pos.x - s0.right.x * (hw0 + curbW) - s0.normal.x * deckThick,
      y: s0.pos.y - s0.right.y * (hw0 + curbW) - s0.normal.y * deckThick,
      z: s0.pos.z - s0.right.z * (hw0 + curbW) - s0.normal.z * deckThick,
    };
    const leftBot1 = {
      x: s1.pos.x + s1.right.x * (hw1 + curbW) - s1.normal.x * deckThick,
      y: s1.pos.y + s1.right.y * (hw1 + curbW) - s1.normal.y * deckThick,
      z: s1.pos.z + s1.right.z * (hw1 + curbW) - s1.normal.z * deckThick,
    };
    const rightBot1 = {
      x: s1.pos.x - s1.right.x * (hw1 + curbW) - s1.normal.x * deckThick,
      y: s1.pos.y - s1.right.y * (hw1 + curbW) - s1.normal.y * deckThick,
      z: s1.pos.z - s1.right.z * (hw1 + curbW) - s1.normal.z * deckThick,
    };

    wallVerts.push(
      leftBot0.x, leftBot0.y, leftBot0.z,
      rightBot0.x, rightBot0.y, rightBot0.z,
      leftBot1.x, leftBot1.y, leftBot1.z,
      rightBot1.x, rightBot1.y, rightBot1.z
    );
    for (let k = 0; k < 4; k++) wallColors.push(underCol.r, underCol.g, underCol.b);
    wallIndices.push(uBase, uBase + 1, uBase + 2, uBase + 1, uBase + 3, uBase + 2);

    for (const side of [-1, 1]) {
      const cBase = curbVerts.length / 3;
      const in0 = side * (hw0 - 0.1);
      const out0 = side * (hw0 + curbW);
      const in1 = side * (hw1 - 0.1);
      const out1 = side * (hw1 + curbW);
      const yOff = 0.03;

      curbVerts.push(
        s0.pos.x + s0.right.x * in0 + s0.normal.x * yOff,
        s0.pos.y + s0.right.y * in0 + s0.normal.y * yOff,
        s0.pos.z + s0.right.z * in0 + s0.normal.z * yOff,
        s0.pos.x + s0.right.x * out0 + s0.normal.x * yOff,
        s0.pos.y + s0.right.y * out0 + s0.normal.y * yOff,
        s0.pos.z + s0.right.z * out0 + s0.normal.z * yOff,
        s1.pos.x + s1.right.x * in1 + s1.normal.x * yOff,
        s1.pos.y + s1.right.y * in1 + s1.normal.y * yOff,
        s1.pos.z + s1.right.z * in1 + s1.normal.z * yOff,
        s1.pos.x + s1.right.x * out1 + s1.normal.x * yOff,
        s1.pos.y + s1.right.y * out1 + s1.normal.y * yOff,
        s1.pos.z + s1.right.z * out1 + s1.normal.z * yOff
      );
      curbUvs.push(0, u0 * 2, 1, u0 * 2, 0, u1 * 2, 1, u1 * 2);
      if (side === 1) {
        curbIndices.push(cBase, cBase + 1, cBase + 2, cBase + 1, cBase + 3, cBase + 2);
      } else {
        curbIndices.push(cBase, cBase + 2, cBase + 1, cBase + 1, cBase + 2, cBase + 3);
      }

      const col = Math.floor(i / 2) % 2 === 0 ? c1 : c2;
      const gBase = wallVerts.length / 3;
      const wIn0 = side * (hw0 + 0.05);
      const wOut0 = side * (hw0 + curbW);
      const wIn1 = side * (hw1 + 0.05);
      const wOut1 = side * (hw1 + curbW);

      wallVerts.push(
        s0.pos.x + s0.right.x * wIn0 + s0.normal.x * wallH,
        s0.pos.y + s0.right.y * wIn0 + s0.normal.y * wallH,
        s0.pos.z + s0.right.z * wIn0 + s0.normal.z * wallH,
        s0.pos.x + s0.right.x * wOut0 + s0.normal.x * wallH,
        s0.pos.y + s0.right.y * wOut0 + s0.normal.y * wallH,
        s0.pos.z + s0.right.z * wOut0 + s0.normal.z * wallH,
        s1.pos.x + s1.right.x * wIn1 + s1.normal.x * wallH,
        s1.pos.y + s1.right.y * wIn1 + s1.normal.y * wallH,
        s1.pos.z + s1.right.z * wIn1 + s1.normal.z * wallH,
        s1.pos.x + s1.right.x * wOut1 + s1.normal.x * wallH,
        s1.pos.y + s1.right.y * wOut1 + s1.normal.y * wallH,
        s1.pos.z + s1.right.z * wOut1 + s1.normal.z * wallH,

        s0.pos.x + s0.right.x * wIn0,
        s0.pos.y + s0.right.y * wIn0,
        s0.pos.z + s0.right.z * wIn0,
        s0.pos.x + s0.right.x * wOut0 - s0.normal.x * deckThick,
        s0.pos.y + s0.right.y * wOut0 - s0.normal.y * deckThick,
        s0.pos.z + s0.right.z * wOut0 - s0.normal.z * deckThick,
        s1.pos.x + s1.right.x * wIn1,
        s1.pos.y + s1.right.y * wIn1,
        s1.pos.z + s1.right.z * wIn1,
        s1.pos.x + s1.right.x * wOut1 - s1.normal.x * deckThick,
        s1.pos.y + s1.right.y * wOut1 - s1.normal.y * deckThick,
        s1.pos.z + s1.right.z * wOut1 - s1.normal.z * deckThick
      );
      for (let k = 0; k < 8; k++) wallColors.push(col.r, col.g, col.b);

      if (side === 1) {
        wallIndices.push(gBase, gBase + 1, gBase + 2, gBase + 1, gBase + 3, gBase + 2);
        wallIndices.push(gBase, gBase + 2, gBase + 4, gBase + 4, gBase + 2, gBase + 6);
        wallIndices.push(gBase + 1, gBase + 5, gBase + 3, gBase + 5, gBase + 7, gBase + 3);
      } else {
        wallIndices.push(gBase, gBase + 2, gBase + 1, gBase + 1, gBase + 2, gBase + 3);
        wallIndices.push(gBase, gBase + 4, gBase + 2, gBase + 4, gBase + 6, gBase + 2);
        wallIndices.push(gBase + 1, gBase + 3, gBase + 5, gBase + 5, gBase + 3, gBase + 7);
      }
    }

    if (s0.isBoost) {
      const bBase = boostVerts.length / 3;
      const bw0 = hw0 * 0.62;
      const bw1 = hw1 * 0.62;
      const lift = 0.04;
      boostVerts.push(
        s0.pos.x + s0.right.x * bw0 + s0.normal.x * lift,
        s0.pos.y + s0.right.y * bw0 + s0.normal.y * lift,
        s0.pos.z + s0.right.z * bw0 + s0.normal.z * lift,
        s0.pos.x - s0.right.x * bw0 + s0.normal.x * lift,
        s0.pos.y - s0.right.y * bw0 + s0.normal.y * lift,
        s0.pos.z - s0.right.z * bw0 + s0.normal.z * lift,
        s1.pos.x + s1.right.x * bw1 + s1.normal.x * lift,
        s1.pos.y + s1.right.y * bw1 + s1.normal.y * lift,
        s1.pos.z + s1.right.z * bw1 + s1.normal.z * lift,
        s1.pos.x - s1.right.x * bw1 + s1.normal.x * lift,
        s1.pos.y - s1.right.y * bw1 + s1.normal.y * lift,
        s1.pos.z - s1.right.z * bw1 + s1.normal.z * lift
      );
      boostUvs.push(0, u0 * 2.5, 1, u0 * 2.5, 0, u1 * 2.5, 1, u1 * 2.5);
      boostIndices.push(bBase, bBase + 2, bBase + 1, bBase + 1, bBase + 2, bBase + 3);
    }
  }

  const buildMesh = (
    verts: number[],
    indices: number[],
    mat: THREE.Material,
    uvs?: number[],
    colors?: number[],
    receiveShadow = true
  ) => {
    const geo = trackRes(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    if (uvs) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (colors) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = enableShadows && receiveShadow;
    mesh.castShadow = enableShadows;
    group.add(mesh);
    return mesh;
  };

  buildMesh(roadVerts, roadIndices, roadMat, roadUvs);
  buildMesh(curbVerts, curbIndices, curbMat, curbUvs);
  buildMesh(wallVerts, wallIndices, wallMat, undefined, wallColors);
  if (boostVerts.length > 0) {
    buildMesh(boostVerts, boostIndices, boostMat, boostUvs, undefined, false);
  }

  // 2. Elevated Bridge Support Pillars
  const pillarPositions: Array<{ x: number; y: number; z: number }> = [];
  for (let i = 0; i < n; i += 10) {
    const s = samples[i];
    if (s.pos.y > 1.1) {
      pillarPositions.push({ x: s.pos.x, y: s.pos.y - 0.7, z: s.pos.z });
    }
  }
  if (pillarPositions.length > 0) {
    const pillarGeo = trackRes(new THREE.CylinderGeometry(0.85, 1.15, 1, 8));
    const pillarMat = trackRes(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.75,
        metalness: 0.08,
        flatShading: true,
      })
    );
    const pillarInst = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarPositions.length);
    const dummy = new THREE.Object3D();
    pillarPositions.forEach((p, idx) => {
      const h = Math.max(1, p.y + 3);
      dummy.position.set(p.x, p.y - h * 0.5 + 0.1, p.z);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      pillarInst.setMatrixAt(idx, dummy.matrix);
    });
    pillarInst.instanceMatrix.needsUpdate = true;
    pillarInst.computeBoundingSphere();
    pillarInst.castShadow = enableShadows;
    pillarInst.receiveShadow = enableShadows;
    group.add(pillarInst);
  }

  // 3. Start/Finish Gate & Checkpoint Arches
  const pillarArchMat = trackRes(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.45,
      metalness: 0.2,
      flatShading: true,
    })
  );
  const startBannerMat = trackRes(
    new THREE.MeshStandardMaterial({
      map: checkerTex,
      roughness: 0.4,
      metalness: 0.05,
    })
  );

  sampled.checkpointSampleIndices.forEach((sampleIdx, cpIdx) => {
    const s = samples[sampleIdx];
    const archGroup = new THREE.Group();
    archGroup.position.set(s.pos.x, s.pos.y, s.pos.z);

    const mat4 = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(s.right.x, s.right.y, s.right.z),
      new THREE.Vector3(s.normal.x, s.normal.y, s.normal.z),
      new THREE.Vector3(s.tangent.x, s.tangent.y, s.tangent.z)
    );
    archGroup.quaternion.setFromRotationMatrix(mat4);

    const spanHalf = s.width * 0.5 + 0.65;
    const archH = 6.2;

    const postGeo = trackRes(new THREE.BoxGeometry(0.75, archH, 0.75));
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, pillarArchMat);
      post.position.set(side * spanHalf, archH * 0.5, 0);
      post.castShadow = enableShadows;
      archGroup.add(post);
    }

    const crossGeo = trackRes(new THREE.BoxGeometry(spanHalf * 2 + 0.9, 1.05, 0.9));
    const cross = new THREE.Mesh(
      crossGeo,
      cpIdx === 0 ? startBannerMat : pillarArchMat
    );
    cross.position.set(0, archH - 0.35, 0);
    cross.castShadow = enableShadows;
    archGroup.add(cross);

    const stripGeo = trackRes(new THREE.BoxGeometry(spanHalf * 1.85, 0.26, 0.96));
    const stripMat = trackRes(
      new THREE.MeshStandardMaterial({
        color: cpIdx === 0 ? 0xf59e0b : 0x38bdf8,
        emissive: cpIdx === 0 ? 0xf59e0b : 0x0ea5e9,
        emissiveIntensity: cpIdx === 0 ? 0.9 : 0.75,
        roughness: 0.25,
      })
    );
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, archH - 0.92, 0);
    archGroup.add(strip);
    checkpointRings.push(strip);

    if (cpIdx === 0) {
      const lineGeo = trackRes(new THREE.PlaneGeometry(s.width - 0.4, 2.4));
      lineGeo.rotateX(-Math.PI / 2);
      const lineMat = trackRes(
        new THREE.MeshStandardMaterial({
          map: checkerTex,
          roughness: 0.6,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      const line = new THREE.Mesh(lineGeo, lineMat);
      line.position.y = 0.04;
      archGroup.add(line);
    }

    group.add(archGroup);
  });

  // 4. Rolling Low-Poly Terrain (plus ocean/glacier basin sculpting)
  const hasWaterPlane = palette.waterMode !== 'none';
  const waterY = palette.waterMode === 'ice' ? -0.6 : -0.8;

  const evalTerrainHeight = (x: number, z: number, distToTrack: number) => {
    const hillMask = THREE.MathUtils.smoothstep(distToTrack, 24, 95);
    const distFromCenter = Math.hypot(x - 65, z - 10);
    const rimMask = THREE.MathUtils.smoothstep(distFromCenter, 220, 480);

    const wave =
      Math.sin(x * 0.022) * Math.cos(z * 0.021) * 7.5 +
      Math.sin(x * 0.055 + 1.2) * Math.sin(z * 0.048) * 3.0;

    if (hasWaterPlane) {
      // Depress basin floor between islands & under bridges so water shines cleanly
      const islandRidge = Math.sin(x * 0.018 + 0.7) * Math.cos(z * 0.019 - 0.4) * 9.0;
      return hillMask * (islandRidge - 1.5) + rimMask * 42.0 - 1.45;
    }

    return hillMask * (wave + 4.0) + rimMask * 38.0 - 0.35;
  };

  const terrainGeo = trackRes(new THREE.PlaneGeometry(1100, 1100, 72, 72));
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);
  const tempColor = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);

    let minD2 = Infinity;
    for (let k = 0; k < n; k += 4) {
      const sp = samples[k].pos;
      const dx = x - sp.x;
      const dz = z - sp.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) minD2 = d2;
    }
    const distToTrack = Math.sqrt(minD2);
    const h = evalTerrainHeight(x, z, distToTrack);
    tPos.setY(i, h);

    const colorBlend = THREE.MathUtils.clamp((h + 2) / 36, 0, 1);
    tempColor.copy(palette.grassLow).lerp(palette.grassHigh, colorBlend);
    tColors[i * 3] = tempColor.r;
    tColors[i * 3 + 1] = tempColor.g;
    tColors[i * 3 + 2] = tempColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackRes(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = enableShadows;
  group.add(terrainMesh);

  // Optional Ocean or Frozen Glacier Ice Sheet
  if (hasWaterPlane) {
    const waterGeo = trackRes(new THREE.PlaneGeometry(1100, 1100, 4, 4));
    waterGeo.rotateX(-Math.PI / 2);
    const isIce = palette.waterMode === 'ice';
    const waterMat = trackRes(
      new THREE.MeshStandardMaterial({
        color: isIce ? 0xdbeafe : 0x2299b8,
        emissive: isIce ? 0x1e3a5f : 0x064e63,
        emissiveIntensity: isIce ? 0.14 : 0.12,
        roughness: isIce ? 0.16 : 0.24,
        metalness: isIce ? 0.12 : 0.18,
        flatShading: true,
        transparent: !isIce,
        opacity: isIce ? 1 : 0.9,
      })
    );
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = waterY;
    waterMesh.receiveShadow = enableShadows;
    group.add(waterMesh);
  }

  // 5. Instanced Low-Poly Trees & Rocks
  const treePositions: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];
  const rockPositions: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];

  let seed = 1337 + sampled.def.id.length * 97;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let attempt = 0; attempt < 680 && treePositions.length < 185; attempt++) {
    const x = -170 + rand() * 460;
    const z = -250 + rand() * 500;

    let minD2 = Infinity;
    for (let k = 0; k < n; k += 2) {
      const sp = samples[k].pos;
      const dx = x - sp.x;
      const dz = z - sp.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) minD2 = d2;
    }
    if (minD2 < 18 * 18) continue;

    const distToTrack = Math.sqrt(minD2);
    const y = evalTerrainHeight(x, z, distToTrack);
    // Avoid spawning trees submerged in ocean/ice water
    if (hasWaterPlane && y < waterY + 0.25) continue;

    if (attempt % 5 === 0 && rockPositions.length < 55) {
      rockPositions.push({
        x,
        y,
        z,
        scale: 1.0 + rand() * 2.2,
        rot: rand() * Math.PI * 2,
      });
    } else {
      treePositions.push({
        x,
        y,
        z,
        scale: 0.85 + rand() * 0.65,
        rot: rand() * Math.PI * 2,
      });
    }
  }

  if (treePositions.length > 0) {
    const trunkGeo = trackRes(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6));
    trunkGeo.translate(0, 1.1, 0);
    const trunkMat = trackRes(
      new THREE.MeshStandardMaterial({
        color: palette.trunkColor,
        roughness: 0.9,
        flatShading: true,
      })
    );

    const foliageGeo = trackRes(
      palette.treeShape === 'canopy'
        ? new THREE.DodecahedronGeometry(2.15, 0)
        : new THREE.ConeGeometry(2.1, 5.2, 7)
    );
    if (palette.treeShape === 'canopy') {
      foliageGeo.scale(1.12, 0.88, 1.12);
      foliageGeo.translate(0, 3.8, 0);
    } else {
      foliageGeo.translate(0, 4.4, 0);
    }

    const foliageMat = trackRes(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.82,
        flatShading: true,
      })
    );

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    treePositions.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y - 0.1, tp.z);
      dummy.rotation.set(0, tp.rot, 0);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);
      foliageInst.setMatrixAt(idx, dummy.matrix);

      col.copy(palette.treeFoliage1).lerp(palette.treeFoliage2, (idx % 7) / 6);
      foliageInst.setColorAt(idx, col);
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    foliageInst.instanceMatrix.needsUpdate = true;
    if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    foliageInst.computeBoundingSphere();
    trunkInst.castShadow = enableShadows;
    foliageInst.castShadow = enableShadows;
    foliageInst.receiveShadow = enableShadows;
    group.add(trunkInst);
    group.add(foliageInst);
  }

  if (rockPositions.length > 0) {
    const rockGeo = trackRes(new THREE.DodecahedronGeometry(1.4, 0));
    const rockMat = trackRes(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.88,
        flatShading: true,
      })
    );
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockPositions.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    rockPositions.forEach((rp, idx) => {
      dummy.position.set(rp.x, rp.y + rp.scale * 0.35, rp.z);
      dummy.rotation.set(rp.rot * 0.3, rp.rot, 0);
      dummy.scale.set(rp.scale * 1.2, rp.scale * 0.75, rp.scale);
      dummy.updateMatrix();
      rockInst.setMatrixAt(idx, dummy.matrix);

      const shade = 0.88 + (idx % 5) * 0.05;
      col.copy(palette.rockColor).multiplyScalar(shade);
      rockInst.setColorAt(idx, col);
    });
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    rockInst.computeBoundingSphere();
    rockInst.castShadow = enableShadows;
    rockInst.receiveShadow = enableShadows;
    group.add(rockInst);
  }

  // 6. Cozy Drifting Low-Poly Cloud Clusters
  const cloudMat = trackRes(
    new THREE.MeshStandardMaterial({
      color: season === 'fall' ? 0xfff3e6 : 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      flatShading: true,
    })
  );
  const puffGeo = trackRes(new THREE.IcosahedronGeometry(1, 1));
  for (let c = 0; c < 14; c++) {
    const cluster = new THREE.Group();
    const angle = (c / 14) * Math.PI * 2;
    const rad = 140 + (c % 3) * 75;
    cluster.position.set(
      65 + Math.cos(angle) * rad,
      58 + (c % 4) * 9,
      10 + Math.sin(angle) * rad
    );
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set((p - 1) * 5.2, p === 1 ? 1.4 : 0, (p % 2) * 1.8);
      puff.scale.set(6.5 - Math.abs(p - 1) * 1.6, 3.2 - Math.abs(p - 1) * 0.6, 4.5);
      cluster.add(puff);
    }
    clouds.add(cluster);
  }
  group.add(clouds);

  return {
    group,
    clouds,
    checkpointRings,
    themePalette: {
      skyColor: palette.skyColor,
      fogColor: palette.fogColor,
      sunColor: palette.sunColor,
      sunIntensity: palette.sunIntensity,
      hemiSkyColor: palette.hemiSkyColor,
      hemiGroundColor: palette.hemiGroundColor,
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
