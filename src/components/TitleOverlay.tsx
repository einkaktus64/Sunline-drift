import { Volume2, VolumeX, Wrench, Map as MapIcon, Play, Sun, Snowflake, Leaf, Flower2 } from 'lucide-react';
import type { SeasonId, SeasonMode, TrackDefinition } from '../game/types';
import { formatRaceTime, getTrackRecord } from '../game/storage';

interface TitleOverlayProps {
  activeTrack: TrackDefinition;
  seasonMode: SeasonMode;
  activeSeason: SeasonId;
  muted: boolean;
  onStart: () => void;
  onOpenGarage: () => void;
  onOpenTracks: () => void;
  onCycleSeason: () => void;
  onToggleMute: () => void;
}

const SEASON_META: Record<SeasonId, { label: string; Icon: typeof Sun; accent: string }> = {
  spring: { label: 'Spring', Icon: Flower2, accent: '#ec4899' },
  summer: { label: 'Summer', Icon: Sun, accent: '#d97706' },
  fall: { label: 'Fall', Icon: Leaf, accent: '#c2410c' },
  winter: { label: 'Winter', Icon: Snowflake, accent: '#0284c7' },
};

export function TitleOverlay({
  activeTrack,
  seasonMode,
  activeSeason,
  muted,
  onStart,
  onOpenGarage,
  onOpenTracks,
  onCycleSeason,
  onToggleMute,
}: TitleOverlayProps) {
  const record = getTrackRecord(activeTrack.id);
  const seasonMeta = SEASON_META[activeSeason];
  const SeasonIcon = seasonMeta.Icon;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Top Row: Title Lockup (left) + Season & Mute Buttons (right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto max-w-md">
          {/* Bespoke SVG Title Emblem */}
          <div className="mb-3">
            <svg
              viewBox="0 0 360 92"
              className="w-72 md:w-[340px] h-auto drop-shadow-[0_3px_12px_rgba(15,23,42,0.18)]"
              role="img"
              aria-label="Sunline Drift"
            >
              {/* Rising Sun Arc */}
              <circle cx="38" cy="46" r="24" fill="#f59e0b" />
              <path
                d="M10 52 L66 52"
                stroke="#faf3e8"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M16 61 L60 61"
                stroke="#e85d44"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Display Wordmark */}
              <text
                x="78"
                y="45"
                fill="#1e293b"
                stroke="#faf3e8"
                strokeWidth="5"
                paintOrder="stroke fill"
                fontFamily="Outfit, sans-serif"
                fontWeight="800"
                fontSize="36"
                letterSpacing="-0.5"
              >
                SUNLINE
              </text>
              <text
                x="80"
                y="76"
                fill="#e85d44"
                stroke="#faf3e8"
                strokeWidth="4"
                paintOrder="stroke fill"
                fontFamily="Outfit, sans-serif"
                fontWeight="700"
                fontSize="24"
                letterSpacing="4"
              >
                DRIFT
              </text>
            </svg>
          </div>

          <p className="text-sm md:text-base font-medium text-slate-800/90 mb-5 drop-shadow-[0_1px_2px_rgba(255,255,255,0.85)]">
            Cozy low-poly time trials · {activeTrack.name} · {seasonMeta.label}
            {record.bestTime !== null ? ` · PB ${formatRaceTime(record.bestTime)}` : ''}
          </p>

          {/* Primary Menu Actions (<= 3) */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#e85d44] hover:bg-[#d64e36] active:translate-y-px text-white font-display font-bold text-base shadow-[0_6px_18px_rgba(232,93,68,0.38)] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Drive
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenTracks();
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#faf3e8]/95 hover:bg-white text-slate-800 font-semibold text-sm border border-slate-900/10 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-4 h-4 text-[#e85d44]" />
              Tracks
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenGarage();
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#faf3e8]/95 hover:bg-white text-slate-800 font-semibold text-sm border border-slate-900/10 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              <Wrench className="w-4 h-4 text-slate-700" />
              Garage
            </button>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="title-season-cycle"
            aria-label={`Change season (currently ${seasonMeta.label})`}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleSeason();
            }}
            className="h-11 px-3.5 rounded-xl bg-[#faf3e8]/95 hover:bg-white text-slate-800 border border-slate-900/10 shadow-sm flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <SeasonIcon className="w-4 h-4" style={{ color: seasonMeta.accent }} />
            <span>{seasonMode === 'auto' ? `${seasonMeta.label} · Auto` : seasonMeta.label}</span>
          </button>

          <button
            type="button"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-11 h-11 rounded-xl bg-[#faf3e8]/95 hover:bg-white text-slate-800 border border-slate-900/10 shadow-sm flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Bottom Safe Margin: Single flat borderless control hint */}
      <div className="flex justify-center">
        <p className="text-xs md:text-sm font-semibold text-white/95 hud-text-stroke-sm tracking-wide text-center">
          WASD / Arrows Drive · Space Drift · Backspace Checkpoint · R Restart · Esc Pause
        </p>
      </div>
    </div>
  );
}
