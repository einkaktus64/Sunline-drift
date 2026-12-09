import type { CarCustomization, MedalTier, TrackDefinition, TrackRecord } from './types';

export const DEFAULT_CUSTOMIZATION: CarCustomization = {
  bodyStyle: 'apex_gt',
  primaryColor: '#e85d44', // Terracotta Coral
  accentColor: '#faf3e8', // Warm Cream
  rimColor: '#e2e8f0',
  paintFinish: 'gloss',
  rimStyle: 'five_spoke',
  spoilerStyle: 'gt_wing',
  handlingTune: 'balanced',
};

export const PAINT_SWATCHES = [
  { name: 'Terracotta Coral', hex: '#e85d44' },
  { name: 'Meadow Sage', hex: '#4a9b78' },
  { name: 'Sunlit Ochre', hex: '#e69f24' },
  { name: 'Cobalt Sky', hex: '#3478c6' },
  { name: 'Cream Ivory', hex: '#f2ece1' },
  { name: 'Plum Dusk', hex: '#7c4d8b' },
  { name: 'Slate Graphite', hex: '#3b4252' },
];

export const ACCENT_SWATCHES = [
  { name: 'Warm Cream', hex: '#faf3e8' },
  { name: 'Charcoal', hex: '#1e293b' },
  { name: 'Citrus Gold', hex: '#f5b727' },
  { name: 'Mint Teal', hex: '#2dd4bf' },
  { name: 'Signal Red', hex: '#ef4444' },
];

const CUSTOMIZATION_KEY = 'sunline_drift_customization_v1';
const RECORDS_KEY = 'sunline_drift_records_v1';
const MUTE_KEY = 'sunline_drift_muted_v1';
const SEASON_KEY = 'sunline_drift_season_v1';
const TRACK_KEY = 'sunline_drift_track_v1';

export function loadCustomization(): CarCustomization {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_CUSTOMIZATION };
    const raw = localStorage.getItem(CUSTOMIZATION_KEY);
    if (!raw) return { ...DEFAULT_CUSTOMIZATION };
    const parsed = JSON.parse(raw) as Partial<CarCustomization>;
    return { ...DEFAULT_CUSTOMIZATION, ...parsed };
  } catch {
    return { ...DEFAULT_CUSTOMIZATION };
  }
}

export function saveCustomization(c: CarCustomization): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CUSTOMIZATION_KEY, JSON.stringify(c));
  } catch {
    // ignore storage quota errors
  }
}

export function loadAllRecords(): Record<string, TrackRecord> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TrackRecord>;
  } catch {
    return {};
  }
}

export function getTrackRecord(trackId: string): TrackRecord {
  const all = loadAllRecords();
  return all[trackId] ?? { bestTime: null, checkpointSplits: [], ghost: [] };
}

export function saveTrackRecord(trackId: string, record: TrackRecord): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const all = loadAllRecords();
    all[trackId] = record;
    localStorage.setItem(RECORDS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}

export function loadMutePreference(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMutePreference(muted: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function loadSeasonMode(): 'auto' | 'spring' | 'summer' | 'fall' | 'winter' {
  try {
    if (typeof localStorage === 'undefined') return 'auto';
    const v = localStorage.getItem(SEASON_KEY);
    if (v === 'spring' || v === 'summer' || v === 'fall' || v === 'winter' || v === 'auto') {
      return v;
    }
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function saveSeasonMode(mode: 'auto' | 'spring' | 'summer' | 'fall' | 'winter'): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SEASON_KEY, mode);
  } catch {
    // ignore
  }
}

export function loadSelectedTrackId(fallbackId: string): string {
  try {
    if (typeof localStorage === 'undefined') return fallbackId;
    return localStorage.getItem(TRACK_KEY) || fallbackId;
  } catch {
    return fallbackId;
  }
}

export function saveSelectedTrackId(id: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TRACK_KEY, id);
  } catch {
    // ignore
  }
}

export function computeMedal(time: number | null, track: TrackDefinition): MedalTier {
  if (time === null || !Number.isFinite(time)) return 'none';
  if (time <= track.medalTimes.author) return 'author';
  if (time <= track.medalTimes.gold) return 'gold';
  if (time <= track.medalTimes.silver) return 'silver';
  if (time <= track.medalTimes.bronze) return 'bronze';
  return 'none';
}

export function formatRaceTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '--:--.--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const hundredths = Math.floor((seconds * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function formatDelta(delta: number): string {
  const sign = delta >= 0 ? '+' : '-';
  const abs = Math.abs(delta);
  return `${sign}${abs.toFixed(2)}s`;
}
