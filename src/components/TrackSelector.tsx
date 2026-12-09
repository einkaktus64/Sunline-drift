import { useState } from 'react';
import { X, Play, Trophy, Sun, Snowflake, Leaf, Flower2, Compass } from 'lucide-react';
import { TRACKS, buildSampledTrack } from '../game/tracks';
import { computeMedal, formatRaceTime, getTrackRecord } from '../game/storage';
import type {
  MedalTier,
  SeasonId,
  SeasonMode,
  TrackDefinition,
  TrackTheme,
} from '../game/types';

interface TrackSelectorProps {
  activeTrackId: string;
  seasonMode: SeasonMode;
  onSelectTrack: (trackId: string, andStart?: boolean) => void;
  onSelectSeasonMode: (mode: SeasonMode) => void;
  onClose: () => void;
}

const SEASON_OPTIONS: Array<{
  id: SeasonMode;
  label: string;
  Icon: typeof Compass;
  accent: string;
}> = [
  { id: 'auto', label: 'Signature', Icon: Compass, accent: '#e85d44' },
  { id: 'spring', label: 'Spring', Icon: Flower2, accent: '#ec4899' },
  { id: 'summer', label: 'Summer', Icon: Sun, accent: '#eab308' },
  { id: 'fall', label: 'Fall', Icon: Leaf, accent: '#d97706' },
  { id: 'winter', label: 'Winter', Icon: Snowflake, accent: '#0284c7' },
];

const THEME_LABELS: Record<TrackTheme, string> = {
  meadow: 'Meadow',
  coastal: 'Coastal Cove',
  terrace: 'Canyon Terrace',
  autumn_forest: 'Maple Woods',
  glacier: 'Glacier Basin',
  desert_mesa: 'Red Mesa',
  sakura: 'Sakura Ridge',
  skyline: 'Alpine Spire',
};

const SEASON_LABELS: Record<SeasonId, string> = {
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  winter: 'Winter',
};

const DIFFICULTIES: Array<'All' | TrackDefinition['difficulty']> = [
  'All',
  'Chill',
  'Technical',
  'High-Speed',
  'Alpine',
];

function getMedalStyle(tier: MedalTier): { label: string; color: string } {
  switch (tier) {
    case 'author':
      return { label: 'Author', color: '#10b981' };
    case 'gold':
      return { label: 'Gold', color: '#f59e0b' };
    case 'silver':
      return { label: 'Silver', color: '#64748b' };
    case 'bronze':
      return { label: 'Bronze', color: '#b45309' };
    default:
      return { label: 'Unranked', color: '#94a3b8' };
  }
}

function getThemeStroke(theme: TrackTheme): string {
  switch (theme) {
    case 'coastal':
      return '#0d9488';
    case 'autumn_forest':
      return '#d97706';
    case 'glacier':
      return '#0284c7';
    case 'desert_mesa':
      return '#ea580c';
    case 'sakura':
      return '#ec4899';
    case 'skyline':
      return '#0ea5e9';
    case 'terrace':
      return '#c2410c';
    default:
      return '#e85d44';
  }
}

function TrackCourseSilhouette({ track }: { track: TrackDefinition }) {
  const sampled = buildSampledTrack(track, 90);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const s of sampled.samples) {
    if (s.pos.x < minX) minX = s.pos.x;
    if (s.pos.x > maxX) maxX = s.pos.x;
    if (s.pos.z < minZ) minZ = s.pos.z;
    if (s.pos.z > maxZ) maxZ = s.pos.z;
  }
  const pad = 16;
  const span = Math.max(maxX - minX, maxZ - minZ, 1);
  const scale = (100 - pad * 2) / span;
  const offX = (100 - (maxX - minX) * scale) * 0.5;
  const offY = (100 - (maxZ - minZ) * scale) * 0.5;

  const pts = sampled.samples
    .map(
      (s) =>
        `${(offX + (s.pos.x - minX) * scale).toFixed(1)},${(offY + (s.pos.z - minZ) * scale).toFixed(1)}`
    )
    .join(' ');
  const start = sampled.samples[sampled.checkpointSampleIndices[0]];
  const sx = offX + (start.pos.x - minX) * scale;
  const sy = offY + (start.pos.z - minZ) * scale;
  const dotColor = getThemeStroke(track.theme);

  return (
    <svg viewBox="0 0 100 100" className="w-16 h-16 md:w-20 md:h-20 shrink-0" aria-hidden="true">
      <polygon
        points={pts}
        fill="none"
        stroke="#334155"
        strokeWidth="6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polygon
        points={pts}
        fill="none"
        stroke="#f8fafc"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={sx} cy={sy} r="4.5" fill={dotColor} stroke="#faf3e8" strokeWidth="1.5" />
    </svg>
  );
}

export function TrackSelector({
  activeTrackId,
  seasonMode,
  onSelectTrack,
  onSelectSeasonMode,
  onClose,
}: TrackSelectorProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | TrackDefinition['difficulty']>('All');

  const visibleTracks =
    difficultyFilter === 'All'
      ? TRACKS
      : TRACKS.filter((t) => t.difficulty === difficultyFilter);

  return (
    <div
      role="dialog"
      aria-label="Select Time Trial Track and Season"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-900/35 pointer-events-auto"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-[#faf3e8] border border-slate-900/15 shadow-2xl p-5 md:p-6 text-slate-900 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-900/10 shrink-0">
          <div>
            <h2 className="font-display font-bold text-xl text-slate-900">
              Circuits & Seasons
            </h2>
            <p className="text-xs text-slate-500">
              8 themed courses · Drive any circuit in Spring, Summer, Fall, or Winter
            </p>
          </div>
          <button
            type="button"
            aria-label="Close track selector"
            onClick={onClose}
            className="w-9 h-9 rounded-lg hover:bg-slate-900/5 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Season Selector Row */}
        <div className="mb-3 shrink-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            World Season
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {SEASON_OPTIONS.map(({ id, label, Icon, accent }) => {
              const active = seasonMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`season-option-${id}`}
                  onClick={() => onSelectSeasonMode(id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-white/75 hover:bg-white text-slate-700 border-slate-900/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: active ? '#faf3e8' : accent }} />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3 shrink-0">
          {DIFFICULTIES.map((diff) => {
            const active = difficultyFilter === diff;
            return (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyFilter(diff)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e85d44] text-white'
                    : 'bg-white/70 hover:bg-white text-slate-600 border border-slate-900/10'
                }`}
              >
                {diff}
              </button>
            );
          })}
        </div>

        {/* Track List */}
        <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
          {visibleTracks.map((track) => {
            const record = getTrackRecord(track.id);
            const medal = computeMedal(record.bestTime, track);
            const medalInfo = getMedalStyle(medal);
            const isSelected = track.id === activeTrackId;
            const effectiveSeason =
              seasonMode === 'auto' ? track.defaultSeason : seasonMode;

            return (
              <div
                key={track.id}
                data-testid={`track-card-${track.id}`}
                className={`flex items-center justify-between gap-3 md:gap-4 p-3 md:p-3.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-white border-[#e85d44] ring-1 ring-[#e85d44]/30'
                    : 'bg-white/65 border-slate-900/10 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <TrackCourseSilhouette track={track} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-base text-slate-900 truncate">
                        {track.name}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                        {THEME_LABELS[track.theme]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate">{track.subtitle}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1 font-mono-tabular">
                      <span>{track.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{SEASON_LABELS[effectiveSeason]}</span>
                      <span aria-hidden="true">·</span>
                      <span>Gold {formatRaceTime(track.medalTimes.gold)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className="inline-flex items-center gap-1 font-semibold"
                        style={{ color: medalInfo.color }}
                      >
                        <Trophy className="w-3 h-3" />
                        {record.bestTime !== null
                          ? `${formatRaceTime(record.bestTime)} (${medalInfo.label})`
                          : 'No PB yet'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectTrack(track.id, false)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-900/15 hover:bg-slate-50'
                    }`}
                  >
                    {isSelected ? 'Selected' : 'Preview'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTrack(track.id, true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e85d44] hover:bg-[#d64e36] text-white text-xs font-display font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Race
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
