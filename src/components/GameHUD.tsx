import { useMemo } from 'react';
import {
  Camera,
  Flag,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDelta, formatRaceTime } from '../game/storage';
import { buildSampledTrack } from '../game/tracks';
import type { CameraMode, HudSnapshot, InputState, SeasonId, TrackDefinition } from '../game/types';

const SEASON_LABELS: Record<SeasonId, string> = {
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  winter: 'Winter',
};

interface GameHUDProps {
  track: TrackDefinition;
  season: SeasonId;
  snapshot: HudSnapshot;
  cameraMode: CameraMode;
  muted: boolean;
  speedRef: React.RefObject<HTMLSpanElement | null>;
  timerRef: React.RefObject<HTMLSpanElement | null>;
  driftBarRef: React.RefObject<HTMLDivElement | null>;
  onCycleCamera: () => void;
  onRespawnCheckpoint: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTouchInput: (key: keyof InputState, pressed: boolean) => void;
}

export function GameHUD({
  track,
  season,
  snapshot,
  cameraMode,
  muted,
  speedRef,
  timerRef,
  driftBarRef,
  onCycleCamera,
  onRespawnCheckpoint,
  onRestart,
  onToggleMute,
  onPause,
  onTouchInput,
}: GameHUDProps) {
  const minimapData = useMemo(() => {
    const sampled = buildSampledTrack(track, 100);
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
    const pad = 12;
    const span = Math.max(maxX - minX, maxZ - minZ, 1);
    const scale = (100 - pad * 2) / span;
    const offX = (100 - (maxX - minX) * scale) * 0.5;
    const offY = (100 - (maxZ - minZ) * scale) * 0.5;
    const points = sampled.samples
      .map((s) => `${(offX + (s.pos.x - minX) * scale).toFixed(1)},${(offY + (s.pos.z - minZ) * scale).toFixed(1)}`)
      .join(' ');
    return { minX, minZ, scale, offX, offY, points };
  }, [track]);

  const toMini = (x: number, z: number) => ({
    mx: minimapData.offX + (x - minimapData.minX) * minimapData.scale,
    my: minimapData.offY + (z - minimapData.minZ) * minimapData.scale,
  });

  const carMini = toMini(snapshot.carX, snapshot.carZ);
  const ghostMini =
    snapshot.ghostX !== null && snapshot.ghostZ !== null
      ? toMini(snapshot.ghostX, snapshot.ghostZ)
      : null;

  const camLabel = cameraMode === 'chase' ? 'Chase' : cameraMode === 'close' ? 'Close' : 'Hood';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* Top Row: Track/CP Cluster (Left), Split Delta (Center), Utility Buttons (Right) */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Cluster */}
        <div className="flex flex-col">
          <div className="text-xs font-semibold uppercase tracking-wider text-white/95 hud-text-stroke-sm">
            {track.name} · {SEASON_LABELS[season]} · Gold {formatRaceTime(track.medalTimes.gold)}
          </div>
          <div className="flex items-baseline gap-3 mt-0.5">
            <span
              data-testid="hud-checkpoints"
              className="font-display font-extrabold text-2xl md:text-3xl text-white hud-text-stroke font-mono-tabular"
            >
              CP {snapshot.checkpointsPassed}/{snapshot.totalCheckpoints}
            </span>
            {snapshot.bestTime !== null && (
              <span className="text-xs md:text-sm font-semibold text-amber-200 hud-text-stroke-sm font-mono-tabular">
                PB {formatRaceTime(snapshot.bestTime)}
              </span>
            )}
          </div>
        </div>

        {/* Transient Split Delta */}
        <div className="flex-1 flex justify-center pt-1">
          {snapshot.splitDelta !== null && snapshot.splitTimestamp > 0 && (
            <div
              className={`px-4 py-1.5 rounded-xl font-mono-tabular font-bold text-lg md:text-xl shadow-md border ${
                snapshot.splitDelta <= 0
                  ? 'bg-emerald-600/95 text-white border-emerald-300/50'
                  : 'bg-[#e85d44]/95 text-white border-orange-200/50'
              }`}
            >
              {formatDelta(snapshot.splitDelta)}
            </div>
          )}
        </div>

        {/* Top-Right Utility Square Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            title={`Camera: ${camLabel} (V)`}
            aria-label={`Switch camera (${camLabel})`}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            className="h-10 px-2.5 rounded-xl bg-[#faf3e8]/92 hover:bg-white text-slate-800 border border-slate-900/15 shadow-sm flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden sm:inline">{camLabel}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Respawn at Checkpoint (Backspace)"
            aria-label="Respawn at checkpoint"
            onClick={(e) => {
              e.currentTarget.blur();
              onRespawnCheckpoint();
            }}
            className="w-10 h-10 rounded-xl bg-[#faf3e8]/92 hover:bg-white text-slate-800 border border-slate-900/15 shadow-sm flex items-center justify-center cursor-pointer"
          >
            <Flag className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Restart Run (R)"
            aria-label="Restart run"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-10 h-10 rounded-xl bg-[#faf3e8]/92 hover:bg-white text-slate-800 border border-slate-900/15 shadow-sm flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Toggle Audio (M)"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 rounded-xl bg-[#faf3e8]/92 hover:bg-white text-slate-800 border border-slate-900/15 shadow-sm flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Pause (Esc)"
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 rounded-xl bg-[#faf3e8]/92 hover:bg-white text-slate-800 border border-slate-900/15 shadow-sm flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Row: Minimap (Left), Mobile Pedals (when mobile), Timer + Speedometer (Right) */}
      <div className="flex items-end justify-between gap-4">
        {/* Corner Minimap */}
        <div className="hidden sm:block rounded-2xl bg-slate-900/55 border border-white/15 p-2 shadow-md">
          <svg viewBox="0 0 100 100" className="w-24 h-24 md:w-28 md:h-28" aria-label="Track minimap">
            <polygon
              points={minimapData.points}
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <polygon
              points={minimapData.points}
              fill="none"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {ghostMini && (
              <circle
                cx={ghostMini.mx}
                cy={ghostMini.my}
                r="3.8"
                fill="#38bdf8"
                stroke="#0f172a"
                strokeWidth="1"
              />
            )}
            <circle
              cx={carMini.mx}
              cy={carMini.my}
              r="4.8"
              fill="#e85d44"
              stroke="#faf3e8"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        {/* Touch Drive Controls for Mobile Viewports */}
        <div className="md:hidden pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            aria-label="Steer left"
            onPointerDown={() => onTouchInput('left', true)}
            onPointerUp={() => onTouchInput('left', false)}
            onPointerLeave={() => onTouchInput('left', false)}
            onPointerCancel={() => onTouchInput('left', false)}
            className="w-12 h-12 rounded-xl bg-[#faf3e8]/90 text-slate-900 font-bold text-lg border border-slate-900/15 active:bg-white"
          >
            ◀
          </button>
          <button
            type="button"
            aria-label="Steer right"
            onPointerDown={() => onTouchInput('right', true)}
            onPointerUp={() => onTouchInput('right', false)}
            onPointerLeave={() => onTouchInput('right', false)}
            onPointerCancel={() => onTouchInput('right', false)}
            className="w-12 h-12 rounded-xl bg-[#faf3e8]/90 text-slate-900 font-bold text-lg border border-slate-900/15 active:bg-white"
          >
            ▶
          </button>
        </div>

        {/* Bottom-Right Timer + Speedometer Cluster */}
        <div className="flex flex-col items-end ml-auto">
          {/* Live Run Clock */}
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/90 hud-text-stroke-sm">
              Time
            </span>
            <span
              ref={timerRef}
              data-testid="hud-timer"
              className="font-mono-tabular font-bold text-2xl md:text-4xl text-white hud-text-stroke"
            >
              {formatRaceTime(snapshot.runTime)}
            </span>
          </div>

          {/* Speed + Drift/Boost Bar */}
          <div className="flex items-center gap-3">
            <div className="w-24 md:w-32 h-2.5 rounded-full bg-slate-900/60 border border-white/20 overflow-hidden">
              <div
                ref={driftBarRef}
                className="h-full w-full origin-left bg-amber-400 transition-colors"
                style={{ transform: `scaleX(${snapshot.driftCharge})` }}
              />
            </div>

            <div className="flex items-baseline gap-1">
              <span
                ref={speedRef}
                data-testid="hud-speed"
                className="font-display font-extrabold text-3xl md:text-5xl text-white hud-text-stroke font-mono-tabular leading-none"
              >
                {snapshot.speedKmh}
              </span>
              <span className="text-xs font-bold uppercase text-white/90 hud-text-stroke-sm">
                km/h
              </span>
            </div>
          </div>

          {/* Mobile Gas / Drift */}
          <div className="md:hidden pointer-events-auto flex items-center gap-2 mt-2">
            <button
              type="button"
              aria-label="Brake or reverse"
              onPointerDown={() => onTouchInput('brake', true)}
              onPointerUp={() => onTouchInput('brake', false)}
              onPointerLeave={() => onTouchInput('brake', false)}
              onPointerCancel={() => onTouchInput('brake', false)}
              className="px-3 h-11 rounded-xl bg-slate-800/90 text-white text-xs font-bold"
            >
              Brake
            </button>
            <button
              type="button"
              aria-label="Drift"
              onPointerDown={() => onTouchInput('drift', true)}
              onPointerUp={() => onTouchInput('drift', false)}
              onPointerLeave={() => onTouchInput('drift', false)}
              onPointerCancel={() => onTouchInput('drift', false)}
              className="px-3 h-11 rounded-xl bg-amber-500/95 text-slate-950 text-xs font-bold"
            >
              Drift
            </button>
            <button
              type="button"
              aria-label="Accelerate"
              onPointerDown={() => onTouchInput('throttle', true)}
              onPointerUp={() => onTouchInput('throttle', false)}
              onPointerLeave={() => onTouchInput('throttle', false)}
              onPointerCancel={() => onTouchInput('throttle', false)}
              className="px-4 h-11 rounded-xl bg-[#e85d44] text-white text-xs font-bold"
            >
              Gas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
