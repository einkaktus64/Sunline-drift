import type { SampledTrack, TrackControlPoint, TrackDefinition, TrackSample, Vec3 } from './types';

export const TRACKS: TrackDefinition[] = [
  {
    id: 'meadow_loop',
    name: 'Meadow Loop',
    subtitle: 'Sunlit valley sweepers with an open crest jump',
    difficulty: 'Chill',
    theme: 'meadow',
    defaultSeason: 'spring',
    totalLaps: 1,
    roadWidth: 15,
    checkpointCount: 4,
    medalTimes: {
      author: 26.5,
      gold: 30.0,
      silver: 36.0,
      bronze: 45.0,
    },
    // Smooth wide counter-clockwise loop, starting straight along +Z
    controlPoints: [
      { x: 0, y: 0.4, z: -30, bank: 0, width: 16 },
      { x: 0, y: 0.4, z: 15, bank: 0, width: 16 },
      { x: 6, y: 1.5, z: 65, bank: -0.08, width: 16 },
      { x: 42, y: 3.5, z: 105, bank: -0.14, width: 16 },
      { x: 96, y: 4.5, z: 102, bank: -0.14, width: 16 },
      { x: 132, y: 2.5, z: 62, bank: -0.1, width: 15 },
      { x: 128, y: 1.2, z: 8, bank: -0.06, width: 15 },
      { x: 96, y: 3.8, z: -42, bank: 0.04, width: 16 },
      { x: 68, y: 6.2, z: -85, bank: -0.1, width: 16 },
      { x: 25, y: 2.2, z: -92, bank: -0.12, width: 16 },
      { x: -4, y: 0.4, z: -72, bank: -0.06, width: 16 },
    ],
    boostZones: [
      { startT: 0.08, endT: 0.14, power: 1.45 },
      { startT: 0.56, endT: 0.62, power: 1.4 },
    ],
  },
  {
    id: 'coral_coastway',
    name: 'Coral Coastway',
    subtitle: 'Breezy seaside boardwalks curving over sunlit coves',
    difficulty: 'Chill',
    theme: 'coastal',
    defaultSeason: 'summer',
    hasWater: 'ocean',
    totalLaps: 1,
    roadWidth: 16,
    checkpointCount: 4,
    medalTimes: {
      author: 29.0,
      gold: 33.5,
      silver: 40.0,
      bronze: 50.0,
    },
    controlPoints: [
      { x: 0, y: 1.8, z: -36, bank: 0, width: 16.5 },
      { x: 0, y: 1.8, z: 22, bank: 0, width: 16.5 },
      { x: 14, y: 2.8, z: 78, bank: -0.1, width: 16 },
      { x: 64, y: 4.2, z: 118, bank: -0.14, width: 16 },
      { x: 128, y: 3.2, z: 102, bank: -0.14, width: 16 },
      { x: 156, y: 2.2, z: 42, bank: -0.1, width: 15.5 },
      { x: 122, y: 2.6, z: -12, bank: 0.08, width: 15.5 },
      { x: 148, y: 4.5, z: -68, bank: -0.14, width: 16 },
      { x: 102, y: 3.4, z: -116, bank: -0.14, width: 16 },
      { x: 38, y: 2.0, z: -102, bank: -0.1, width: 16 },
      { x: 4, y: 1.8, z: -72, bank: -0.04, width: 16.5 },
    ],
    boostZones: [
      { startT: 0.08, endT: 0.14, power: 1.48 },
      { startT: 0.42, endT: 0.48, power: 1.45 },
      { startT: 0.78, endT: 0.84, power: 1.45 },
    ],
  },
  {
    id: 'terrace_ridge',
    name: 'Terrace Ridge',
    subtitle: 'Banked canyon S-curves and an elevated ridge leap',
    difficulty: 'Technical',
    theme: 'terrace',
    defaultSeason: 'summer',
    totalLaps: 1,
    roadWidth: 14.5,
    checkpointCount: 5,
    medalTimes: {
      author: 32.0,
      gold: 36.5,
      silver: 43.0,
      bronze: 54.0,
    },
    controlPoints: [
      { x: 0, y: 2.0, z: -35, bank: 0, width: 15 },
      { x: 0, y: 2.0, z: 20, bank: 0, width: 15 },
      { x: 0, y: 6.5, z: 75, bank: 0, width: 15 },
      { x: 16, y: 4.2, z: 128, bank: -0.12, width: 16 },
      { x: 65, y: 7.5, z: 145, bank: -0.18, width: 15 },
      { x: 112, y: 10.0, z: 112, bank: -0.16, width: 15 },
      { x: 96, y: 8.2, z: 58, bank: 0.12, width: 14.5 },
      { x: 125, y: 6.5, z: 10, bank: -0.14, width: 15 },
      { x: 148, y: 4.0, z: -42, bank: -0.16, width: 15 },
      { x: 105, y: 2.5, z: -92, bank: -0.14, width: 15 },
      { x: 48, y: 1.8, z: -96, bank: -0.08, width: 15 },
      { x: 8, y: 2.0, z: -76, bank: -0.04, width: 15 },
    ],
    boostZones: [
      { startT: 0.09, endT: 0.15, power: 1.55 },
      { startT: 0.44, endT: 0.50, power: 1.45 },
      { startT: 0.78, endT: 0.84, power: 1.45 },
    ],
  },
  {
    id: 'maple_switchback',
    name: 'Maple Switchback',
    subtitle: 'Crisp autumn woodland hairpins and flowing valley chicanes',
    difficulty: 'Technical',
    theme: 'autumn_forest',
    defaultSeason: 'fall',
    totalLaps: 1,
    roadWidth: 14.5,
    checkpointCount: 5,
    medalTimes: {
      author: 33.5,
      gold: 38.0,
      silver: 45.0,
      bronze: 56.0,
    },
    controlPoints: [
      { x: 0, y: 1.2, z: -38, bank: 0, width: 15 },
      { x: 0, y: 1.2, z: 24, bank: 0, width: 15 },
      { x: -18, y: 3.4, z: 82, bank: 0.12, width: 15 },
      { x: 16, y: 5.5, z: 132, bank: -0.16, width: 15 },
      { x: 74, y: 6.8, z: 122, bank: -0.16, width: 14.5 },
      { x: 78, y: 4.5, z: 62, bank: 0.14, width: 14.5 },
      { x: 130, y: 5.8, z: 32, bank: -0.16, width: 14.5 },
      { x: 148, y: 4.0, z: -32, bank: -0.15, width: 15 },
      { x: 96, y: 2.6, z: -72, bank: 0.1, width: 15 },
      { x: 64, y: 3.8, z: -118, bank: -0.16, width: 15 },
      { x: 14, y: 2.0, z: -102, bank: -0.12, width: 15 },
      { x: 0, y: 1.2, z: -72, bank: -0.04, width: 15 },
    ],
    boostZones: [
      { startT: 0.08, endT: 0.14, power: 1.5 },
      { startT: 0.49, endT: 0.55, power: 1.48 },
      { startT: 0.86, endT: 0.92, power: 1.52 },
    ],
  },
  {
    id: 'frostbite_oval',
    name: 'Frostbite Basin',
    subtitle: 'High-speed banked stadium bends across a frozen glacier lake',
    difficulty: 'High-Speed',
    theme: 'glacier',
    defaultSeason: 'winter',
    hasWater: 'ice',
    totalLaps: 1,
    roadWidth: 16.5,
    checkpointCount: 4,
    medalTimes: {
      author: 25.5,
      gold: 29.0,
      silver: 34.5,
      bronze: 43.0,
    },
    controlPoints: [
      { x: 0, y: 1.6, z: -42, bank: 0, width: 17 },
      { x: 0, y: 1.6, z: 28, bank: 0, width: 17 },
      { x: 10, y: 3.5, z: 96, bank: -0.14, width: 16.5 },
      { x: 62, y: 6.2, z: 142, bank: -0.22, width: 16.5 },
      { x: 134, y: 5.5, z: 118, bank: -0.2, width: 16.5 },
      { x: 158, y: 3.0, z: 46, bank: -0.14, width: 16.5 },
      { x: 152, y: 2.0, z: -36, bank: -0.12, width: 16.5 },
      { x: 116, y: 4.4, z: -102, bank: -0.2, width: 16.5 },
      { x: 46, y: 3.6, z: -118, bank: -0.18, width: 16.5 },
      { x: 4, y: 1.6, z: -84, bank: -0.06, width: 17 },
    ],
    boostZones: [
      { startT: 0.09, endT: 0.16, power: 1.62 },
      { startT: 0.50, endT: 0.58, power: 1.6 },
      { startT: 0.85, endT: 0.92, power: 1.55 },
    ],
  },
  {
    id: 'sunset_viaduct',
    name: 'Sunset Viaduct',
    subtitle: 'Wide red-rock plateau sweepers and long turbo aqueducts',
    difficulty: 'High-Speed',
    theme: 'desert_mesa',
    defaultSeason: 'fall',
    totalLaps: 1,
    roadWidth: 15.5,
    checkpointCount: 5,
    medalTimes: {
      author: 29.5,
      gold: 33.5,
      silver: 40.0,
      bronze: 49.5,
    },
    controlPoints: [
      { x: 0, y: 5.0, z: -40, bank: 0, width: 16 },
      { x: 0, y: 5.0, z: 24, bank: 0, width: 16 },
      { x: 18, y: 8.2, z: 92, bank: -0.12, width: 16 },
      { x: 76, y: 10.5, z: 146, bank: -0.18, width: 15.5 },
      { x: 148, y: 9.0, z: 122, bank: -0.18, width: 15.5 },
      { x: 172, y: 5.5, z: 52, bank: -0.14, width: 15.5 },
      { x: 144, y: 3.2, z: -18, bank: -0.08, width: 15.5 },
      { x: 110, y: 2.2, z: -86, bank: -0.16, width: 15.5 },
      { x: 46, y: 3.6, z: -118, bank: -0.14, width: 16 },
      { x: 4, y: 5.0, z: -84, bank: -0.05, width: 16 },
    ],
    boostZones: [
      { startT: 0.08, endT: 0.15, power: 1.58 },
      { startT: 0.38, endT: 0.45, power: 1.55 },
      { startT: 0.68, endT: 0.75, power: 1.55 },
    ],
  },
  {
    id: 'sakura_gardens',
    name: 'Sakura Gardens',
    subtitle: 'Blossom-lined hillside terraces with rhythmic double apexes',
    difficulty: 'Alpine',
    theme: 'sakura',
    defaultSeason: 'spring',
    totalLaps: 1,
    roadWidth: 14.5,
    checkpointCount: 5,
    medalTimes: {
      author: 34.0,
      gold: 38.5,
      silver: 46.0,
      bronze: 57.0,
    },
    controlPoints: [
      { x: 0, y: 3.0, z: -38, bank: 0, width: 15 },
      { x: 0, y: 3.0, z: 22, bank: 0, width: 15 },
      { x: -14, y: 6.2, z: 80, bank: 0.1, width: 15 },
      { x: 22, y: 9.0, z: 136, bank: -0.18, width: 15 },
      { x: 86, y: 11.2, z: 138, bank: -0.18, width: 14.5 },
      { x: 134, y: 8.6, z: 90, bank: -0.15, width: 14.5 },
      { x: 106, y: 6.4, z: 36, bank: 0.14, width: 14.5 },
      { x: 146, y: 7.4, z: -22, bank: -0.16, width: 15 },
      { x: 122, y: 5.2, z: -84, bank: -0.16, width: 15 },
      { x: 64, y: 2.8, z: -112, bank: -0.12, width: 15 },
      { x: 14, y: 2.6, z: -86, bank: -0.06, width: 15 },
    ],
    boostZones: [
      { startT: 0.08, endT: 0.14, power: 1.52 },
      { startT: 0.45, endT: 0.51, power: 1.48 },
      { startT: 0.80, endT: 0.86, power: 1.52 },
    ],
  },
  {
    id: 'skyline_spire',
    name: 'Skyline Spire',
    subtitle: 'High-altitude sky bridges, double apexes, and turbo drops',
    difficulty: 'Alpine',
    theme: 'skyline',
    defaultSeason: 'winter',
    totalLaps: 1,
    roadWidth: 14,
    checkpointCount: 5,
    medalTimes: {
      author: 36.0,
      gold: 41.0,
      silver: 49.0,
      bronze: 60.0,
    },
    controlPoints: [
      { x: 0, y: 8.0, z: -40, bank: 0, width: 15 },
      { x: 0, y: 8.0, z: 22, bank: 0, width: 15 },
      { x: 0, y: 13.5, z: 85, bank: 0, width: 15 },
      { x: 35, y: 16.0, z: 140, bank: -0.18, width: 15 },
      { x: 98, y: 18.0, z: 150, bank: -0.18, width: 15 },
      { x: 152, y: 13.0, z: 108, bank: -0.14, width: 14.5 },
      { x: 138, y: 10.5, z: 45, bank: 0.15, width: 14 },
      { x: 170, y: 12.5, z: -15, bank: -0.18, width: 14.5 },
      { x: 148, y: 9.0, z: -78, bank: -0.16, width: 15 },
      { x: 86, y: 6.0, z: -115, bank: -0.12, width: 15 },
      { x: 24, y: 6.8, z: -98, bank: -0.1, width: 15 },
      { x: 2, y: 8.0, z: -76, bank: -0.04, width: 15 },
    ],
    boostZones: [
      { startT: 0.08, endT: 0.15, power: 1.6 },
      { startT: 0.36, endT: 0.42, power: 1.5 },
      { startT: 0.68, endT: 0.74, power: 1.5 },
      { startT: 0.88, endT: 0.93, power: 1.45 },
    ],
  },
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function catmullRomDeriv(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  return (
    0.5 *
    ((-p0 + p2) +
      2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * t +
      3 * (-p0 + 3 * p1 - 3 * p2 + p3) * t2)
  );
}

function normalizeVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-6) return { x: 0, y: 0, z: 1 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function crossVec3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function sampleControlPointAt(pts: TrackControlPoint[], globalT: number): {
  pos: Vec3;
  tangent: Vec3;
  bank: number;
  width: number;
} {
  const n = pts.length;
  const scaled = ((globalT % 1) + 1) % 1 * n;
  const idx = Math.floor(scaled);
  const localT = scaled - idx;

  const p0 = pts[(idx - 1 + n) % n];
  const p1 = pts[idx % n];
  const p2 = pts[(idx + 1) % n];
  const p3 = pts[(idx + 2) % n];

  const pos: Vec3 = {
    x: catmullRom(p0.x, p1.x, p2.x, p3.x, localT),
    y: catmullRom(p0.y, p1.y, p2.y, p3.y, localT),
    z: catmullRom(p0.z, p1.z, p2.z, p3.z, localT),
  };

  const tangent = normalizeVec3({
    x: catmullRomDeriv(p0.x, p1.x, p2.x, p3.x, localT),
    y: catmullRomDeriv(p0.y, p1.y, p2.y, p3.y, localT),
    z: catmullRomDeriv(p0.z, p1.z, p2.z, p3.z, localT),
  });

  const bank = catmullRom(p0.bank ?? 0, p1.bank ?? 0, p2.bank ?? 0, p3.bank ?? 0, localT);
  const width = catmullRom(p0.width ?? 15, p1.width ?? 15, p2.width ?? 15, p3.width ?? 15, localT);

  return { pos, tangent, bank, width };
}

const sampledCache = new Map<string, SampledTrack>();

export function buildSampledTrack(def: TrackDefinition, sampleCount = 360): SampledTrack {
  const cached = sampledCache.get(`${def.id}:${sampleCount}`);
  if (cached) return cached;

  // First oversample to arc-length parameterize so samples are evenly spaced!
  const fineCount = sampleCount * 4;
  const finePos: Vec3[] = [];
  const fineDist: number[] = [0];
  let accum = 0;

  for (let i = 0; i <= fineCount; i++) {
    const t = i / fineCount;
    const { pos } = sampleControlPointAt(def.controlPoints, t);
    finePos.push(pos);
    if (i > 0) {
      const prev = finePos[i - 1];
      accum += Math.hypot(pos.x - prev.x, pos.y - prev.y, pos.z - prev.z);
      fineDist.push(accum);
    }
  }

  const totalLength = accum;
  const samples: TrackSample[] = [];
  let fineCursor = 0;

  // Determine checkpoint sample indices evenly along arc length:
  // Index 0 = Start/Finish (at spawn+offset, actually let's place Start/Finish at sample 18 so car spawns right behind Start/Finish!)
  const startFinishSampleIdx = 14;
  const checkpointSampleIndices: number[] = [startFinishSampleIdx];
  const usableSamples = sampleCount - 18;
  for (let c = 1; c <= def.checkpointCount; c++) {
    const cpIdx = Math.round(
      startFinishSampleIdx + (c / (def.checkpointCount + 1)) * usableSamples
    );
    checkpointSampleIndices.push(cpIdx % sampleCount);
  }

  for (let i = 0; i < sampleCount; i++) {
    const targetDist = (i / sampleCount) * totalLength;
    while (fineCursor < fineCount - 1 && fineDist[fineCursor + 1] < targetDist) {
      fineCursor++;
    }
    const d0 = fineDist[fineCursor];
    const d1 = fineDist[fineCursor + 1];
    const alpha = d1 > d0 ? (targetDist - d0) / (d1 - d0) : 0;
    const uniformT = (fineCursor + alpha) / fineCount;

    const { pos, tangent, bank, width } = sampleControlPointAt(def.controlPoints, uniformT);

    // Compute right and normal with banking around tangent
    const worldUp: Vec3 = { x: 0, y: 1, z: 0 };
    const flatRight = normalizeVec3(crossVec3(tangent, worldUp));
    const flatNormal = normalizeVec3(crossVec3(flatRight, tangent));

    const cosB = Math.cos(bank);
    const sinB = Math.sin(bank);
    const right: Vec3 = {
      x: flatRight.x * cosB + flatNormal.x * sinB,
      y: flatRight.y * cosB + flatNormal.y * sinB,
      z: flatRight.z * cosB + flatNormal.z * sinB,
    };
    const normal = normalizeVec3(crossVec3(right, tangent));

    const isBoost = def.boostZones.some(
      (bz) => uniformT >= bz.startT && uniformT <= bz.endT
    );
    const isGap = (def.jumpGaps ?? []).some(
      (g) => uniformT >= g.startT && uniformT <= g.endT
    );

    const cpMatchIdx = checkpointSampleIndices.indexOf(i);

    samples.push({
      t: uniformT,
      dist: targetDist,
      pos,
      tangent,
      right,
      normal,
      width: width || def.roadWidth,
      bank,
      isBoost,
      isGap,
      isCheckpoint: cpMatchIdx !== -1,
      checkpointIndex: cpMatchIdx,
    });
  }

  const result: SampledTrack = {
    def,
    samples,
    totalLength,
    checkpointSampleIndices,
  };
  sampledCache.set(`${def.id}:${sampleCount}`, result);
  return result;
}

export function getTrackById(id: string): TrackDefinition {
  return TRACKS.find((t) => t.id === id) ?? TRACKS[0];
}
