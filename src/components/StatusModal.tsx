import { ArrowRight, Play, RotateCcw, Trophy, Wrench, Map as MapIcon } from 'lucide-react';
import { computeMedal, formatDelta, formatRaceTime } from '../game/storage';
import type { GameState, MedalTier, SeasonId, TrackDefinition } from '../game/types';

const SEASON_LABELS: Record<SeasonId, string> = {
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  winter: 'Winter',
};

interface StatusModalProps {
  mode: Extract<GameState, 'paused' | 'gameover'>;
  track: TrackDefinition;
  season: SeasonId;
  finishTime: number | null;
  prevBest: number | null;
  isNewBest: boolean;
  onResume: () => void;
  onRestart: () => void;
  onNextTrack: () => void;
  onOpenGarage: () => void;
  onOpenTracks: () => void;
  onReturnTitle: () => void;
}

const MEDAL_LABELS: Record<MedalTier, { name: string; color: string; bg: string }> = {
  author: { name: 'Author Medal', color: '#047857', bg: '#d1fae5' },
  gold: { name: 'Gold Medal', color: '#b45309', bg: '#fef3c7' },
  silver: { name: 'Silver Medal', color: '#475569', bg: '#e2e8f0' },
  bronze: { name: 'Bronze Medal', color: '#9a3412', bg: '#ffedd5' },
  none: { name: 'Finished', color: '#475569', bg: '#f1f5f9' },
};

export function StatusModal({
  mode,
  track,
  season,
  finishTime,
  prevBest,
  isNewBest,
  onResume,
  onRestart,
  onNextTrack,
  onOpenGarage,
  onOpenTracks,
  onReturnTitle,
}: StatusModalProps) {
  const medal = computeMedal(finishTime, track);
  const medalMeta = MEDAL_LABELS[medal];

  return (
    <div
      role="dialog"
      aria-label={mode === 'paused' ? 'Game Paused' : 'Time Trial Finished'}
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-900/40 pointer-events-auto"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#faf3e8] border border-slate-900/15 shadow-2xl p-6 text-slate-900">
        {mode === 'paused' ? (
          <>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {track.name} · {SEASON_LABELS[season]}
            </div>
            <h2 className="font-display font-bold text-2xl text-slate-900 mt-1 mb-5">
              Paused
            </h2>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#e85d44] hover:bg-[#d64e36] text-white font-display font-bold text-base cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-900/10 text-sm font-semibold text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restart
                </button>
                <button
                  type="button"
                  onClick={onOpenGarage}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-900/10 text-sm font-semibold text-slate-800 cursor-pointer"
                >
                  <Wrench className="w-4 h-4" />
                  Garage
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenTracks}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-900/10 text-sm font-semibold text-slate-800 cursor-pointer"
                >
                  <MapIcon className="w-4 h-4" />
                  Tracks
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white/70 hover:bg-white border border-slate-900/10 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Title Screen
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {track.name} · {SEASON_LABELS[season]}
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
                style={{ color: medalMeta.color, backgroundColor: medalMeta.bg }}
              >
                <Trophy className="w-3.5 h-3.5" />
                {medalMeta.name}
              </span>
            </div>

            <div className="mt-3 mb-5">
              <div className="font-mono-tabular font-bold text-4xl text-slate-900">
                {formatRaceTime(finishTime)}
              </div>
              <div className="text-sm font-semibold mt-1 text-slate-600 font-mono-tabular">
                {isNewBest ? (
                  <span className="text-emerald-700">
                    New Personal Best!
                    {prevBest !== null && finishTime !== null
                      ? ` (${formatDelta(finishTime - prevBest)})`
                      : ''}
                  </span>
                ) : (
                  <span>
                    Personal Best {formatRaceTime(prevBest)}
                    {prevBest !== null && finishTime !== null
                      ? ` (${formatDelta(finishTime - prevBest)})`
                      : ''}
                  </span>
                )}
              </div>
            </div>

            {/* Medal Targets */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-xl bg-white/80 border border-slate-900/10 p-2.5 text-center">
                <div className="text-[11px] font-semibold text-emerald-700">Author</div>
                <div className="font-mono-tabular font-bold text-sm text-slate-900 mt-0.5">
                  {formatRaceTime(track.medalTimes.author)}
                </div>
              </div>
              <div className="rounded-xl bg-white/80 border border-slate-900/10 p-2.5 text-center">
                <div className="text-[11px] font-semibold text-amber-700">Gold</div>
                <div className="font-mono-tabular font-bold text-sm text-slate-900 mt-0.5">
                  {formatRaceTime(track.medalTimes.gold)}
                </div>
              </div>
              <div className="rounded-xl bg-white/80 border border-slate-900/10 p-2.5 text-center">
                <div className="text-[11px] font-semibold text-slate-600">Silver</div>
                <div className="font-mono-tabular font-bold text-sm text-slate-900 mt-0.5">
                  {formatRaceTime(track.medalTimes.silver)}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#e85d44] hover:bg-[#d64e36] text-white font-display font-bold text-base cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onNextTrack}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-900/10 text-sm font-semibold text-slate-800 cursor-pointer"
                >
                  Next Track
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white/70 hover:bg-white border border-slate-900/10 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Title Screen
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
