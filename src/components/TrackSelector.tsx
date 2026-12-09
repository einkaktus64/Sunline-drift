import { X, Play, Trophy } from 'lucide-react';
import { TRACKS, buildSampledTrack } from '../game/tracks';
import { computeMedal, formatRaceTime, getTrackRecord } from '../game/storage';
import type { MedalTier, TrackDefinition } from '../game/types';

interface TrackSelectorProps {
  activeTrackId: string;
  onSelectTrack: (trackId: string, andStart?: boolean) => void;
  onClose: () => void;
}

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
    .map((s) => `${(offX + (s.pos.x - minX) * scale).toFixed(1)},${(offY + (s.pos.z - minZ) * scale).toFixed(1)}`)
    .join(' ');
  const start = sampled.samples[sampled.checkpointSampleIndices[0]];
  const sx = offX + (start.pos.x - minX) * scale;
  const sy = offY + (start.pos.z - minZ) * scale;

  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20 shrink-0" aria-hidden="true">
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
      <circle cx={sx} cy={sy} r="4.5" fill="#e85d44" stroke="#faf3e8" strokeWidth="1.5" />
    </svg>
  );
}

export function TrackSelector({ activeTrackId, onSelectTrack, onClose }: TrackSelectorProps) {
  return (
    <div
      role="dialog"
      aria-label="Select Time Trial Track"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-900/35 pointer-events-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#faf3e8] border border-slate-900/15 shadow-2xl p-5 md:p-6 text-slate-900">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-900/10">
          <div>
            <h2 className="font-display font-bold text-xl text-slate-900">Select Circuit</h2>
            <p className="text-xs text-slate-500">Choose a course and chase Gold or Author medals</p>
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

        <div className="space-y-2.5">
          {TRACKS.map((track) => {
            const record = getTrackRecord(track.id);
            const medal = computeMedal(record.bestTime, track);
            const medalInfo = getMedalStyle(medal);
            const isSelected = track.id === activeTrackId;

            return (
              <div
                key={track.id}
                className={`flex items-center justify-between gap-4 p-3.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-white border-[#e85d44] ring-1 ring-[#e85d44]/30'
                    : 'bg-white/65 border-slate-900/10 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <TrackCourseSilhouette track={track} />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-base text-slate-900 truncate">
                      {track.name}
                    </div>
                    <p className="text-xs text-slate-600 truncate">{track.subtitle}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5 font-mono-tabular">
                      <span>{track.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>Gold {formatRaceTime(track.medalTimes.gold)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold" style={{ color: medalInfo.color }}>
                        <Trophy className="w-3 h-3" />
                        {record.bestTime !== null ? `${formatRaceTime(record.bestTime)} (${medalInfo.label})` : 'No PB yet'}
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
