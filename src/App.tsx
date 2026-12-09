import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameCanvas, type GameControllerHandle } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { GaragePanel } from './components/GaragePanel';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TrackSelector } from './components/TrackSelector';
import {
  formatRaceTime,
  getTrackRecord,
  loadCustomization,
  loadMutePreference,
  loadSeasonMode,
  loadSelectedTrackId,
  saveCustomization,
  saveMutePreference,
  saveSeasonMode,
  saveSelectedTrackId,
} from './game/storage';
import { TRACKS, getTrackById } from './game/tracks';
import type {
  CameraMode,
  CarCustomization,
  GameState,
  HudSnapshot,
  InputState,
  SeasonId,
  SeasonMode,
} from './game/types';

function shouldAutostart(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

const SEASON_CYCLE: SeasonMode[] = ['auto', 'spring', 'summer', 'fall', 'winter'];

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() =>
    shouldAutostart() ? 'playing' : 'title'
  );
  const [trackId, setTrackId] = useState<string>(() =>
    getTrackById(loadSelectedTrackId(TRACKS[0].id)).id
  );
  const [seasonMode, setSeasonMode] = useState<SeasonMode>(() => loadSeasonMode());
  const [customization, setCustomization] = useState<CarCustomization>(() =>
    loadCustomization()
  );
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [garageOpen, setGarageOpen] = useState(false);
  const [tracksOpen, setTracksOpen] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => loadMutePreference());

  const [finishResult, setFinishResult] = useState<{
    time: number | null;
    isNewBest: boolean;
    prevBest: number | null;
  }>({ time: null, isNewBest: false, prevBest: null });

  const activeTrack = useMemo(() => getTrackById(trackId), [trackId]);
  const activeSeason: SeasonId =
    seasonMode === 'auto' ? activeTrack.defaultSeason : seasonMode;

  const [hudSnapshot, setHudSnapshot] = useState<HudSnapshot>(() => {
    const initialTrack = getTrackById(loadSelectedTrackId(TRACKS[0].id));
    return {
      speedKmh: 0,
      runTime: 0,
      bestTime: getTrackRecord(initialTrack.id).bestTime,
      currentLap: 1,
      totalLaps: initialTrack.totalLaps,
      checkpointsPassed: 0,
      totalCheckpoints: initialTrack.checkpointCount,
      driftCharge: 0,
      isDrifting: false,
      isBoosting: false,
      grounded: true,
      splitDelta: null,
      splitTimestamp: 0,
      carX: 0,
      carZ: 0,
      carYaw: 0,
      ghostX: null,
      ghostZ: null,
    };
  });

  const controllerRef = useRef<GameControllerHandle | null>(null);
  const speedRef = useRef<HTMLSpanElement | null>(null);
  const timerRef = useRef<HTMLSpanElement | null>(null);
  const driftBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  const handleFastHudTick = useCallback(
    (speedKmh: number, runTime: number, driftCharge: number, isBoosting: boolean) => {
      if (speedRef.current) {
        speedRef.current.textContent = String(speedKmh);
      }
      if (timerRef.current) {
        timerRef.current.textContent = formatRaceTime(runTime);
      }
      if (driftBarRef.current) {
        const fill = isBoosting ? 1 : driftCharge;
        driftBarRef.current.style.transform = `scaleX(${fill})`;
        driftBarRef.current.style.backgroundColor = isBoosting
          ? '#2dd4bf'
          : driftCharge >= 0.42
          ? '#fbbf24'
          : '#f8fafc';
      }
    },
    []
  );

  const handleCustomizationChange = useCallback((next: CarCustomization) => {
    setCustomization(next);
    saveCustomization(next);
  }, []);

  const handleSelectSeasonMode = useCallback((mode: SeasonMode) => {
    setSeasonMode(mode);
    saveSeasonMode(mode);
  }, []);

  const handleCycleSeason = useCallback(() => {
    setSeasonMode((prev) => {
      const idx = SEASON_CYCLE.indexOf(prev);
      const next = SEASON_CYCLE[(idx + 1) % SEASON_CYCLE.length];
      saveSeasonMode(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      saveMutePreference(next);
      return next;
    });
  }, []);

  const handleCycleCamera = useCallback(() => {
    setCameraMode((prev) =>
      prev === 'chase' ? 'close' : prev === 'close' ? 'hood' : 'chase'
    );
  }, []);

  const handleStartFromTitle = useCallback(() => {
    setGarageOpen(false);
    setTracksOpen(false);
    setGameState('playing');
  }, []);

  const handleTogglePause = useCallback(() => {
    setGarageOpen(false);
    setTracksOpen(false);
    setGameState((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  const handleFinishRun = useCallback(
    (finalTime: number, isNewBest: boolean, prevBest: number | null) => {
      setFinishResult({ time: finalTime, isNewBest, prevBest });
      setGameState('gameover');
    },
    []
  );

  const handleRestart = useCallback(() => {
    controllerRef.current?.restartRun();
    setGarageOpen(false);
    setTracksOpen(false);
    setGameState('playing');
  }, []);

  const handleRespawnCheckpoint = useCallback(() => {
    controllerRef.current?.respawnCheckpoint();
  }, []);

  const handleSelectTrack = useCallback((id: string, andStart = false) => {
    setTrackId(id);
    saveSelectedTrackId(id);
    setTracksOpen(false);
    if (andStart) {
      setGarageOpen(false);
      setGameState('playing');
    }
  }, []);

  const handleNextTrack = useCallback(() => {
    const idx = TRACKS.findIndex((t) => t.id === trackId);
    const next = TRACKS[(idx + 1) % TRACKS.length];
    setTrackId(next.id);
    saveSelectedTrackId(next.id);
    setGameState('playing');
  }, [trackId]);

  const handleTouchInput = useCallback((key: keyof InputState, pressed: boolean) => {
    controllerRef.current?.setTouchInput(key, pressed);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden">
      <GameCanvas
        gameState={gameState}
        trackId={trackId}
        season={activeSeason}
        customization={customization}
        cameraMode={cameraMode}
        garageOpen={garageOpen}
        muted={muted}
        controllerRef={controllerRef}
        onHudUpdate={setHudSnapshot}
        onFastHudTick={handleFastHudTick}
        onFinishRun={handleFinishRun}
        onTogglePause={handleTogglePause}
        onCycleCamera={handleCycleCamera}
        onToggleMute={handleToggleMute}
        onStartFromTitle={handleStartFromTitle}
      />

      {gameState === 'title' && !garageOpen && (
        <TitleOverlay
          activeTrack={activeTrack}
          seasonMode={seasonMode}
          activeSeason={activeSeason}
          muted={muted}
          onStart={handleStartFromTitle}
          onOpenGarage={() => {
            setTracksOpen(false);
            setGarageOpen(true);
          }}
          onOpenTracks={() => {
            setGarageOpen(false);
            setTracksOpen(true);
          }}
          onCycleSeason={handleCycleSeason}
          onToggleMute={handleToggleMute}
        />
      )}

      {gameState === 'playing' && (
        <GameHUD
          track={activeTrack}
          season={activeSeason}
          snapshot={hudSnapshot}
          cameraMode={cameraMode}
          muted={muted}
          speedRef={speedRef}
          timerRef={timerRef}
          driftBarRef={driftBarRef}
          onCycleCamera={handleCycleCamera}
          onRespawnCheckpoint={handleRespawnCheckpoint}
          onRestart={handleRestart}
          onToggleMute={handleToggleMute}
          onPause={handleTogglePause}
          onTouchInput={handleTouchInput}
        />
      )}

      {(gameState === 'paused' || gameState === 'gameover') &&
        !garageOpen &&
        !tracksOpen && (
          <StatusModal
            mode={gameState}
            track={activeTrack}
            season={activeSeason}
            finishTime={finishResult.time}
            prevBest={finishResult.prevBest}
            isNewBest={finishResult.isNewBest}
            onResume={() => setGameState('playing')}
            onRestart={handleRestart}
            onNextTrack={handleNextTrack}
            onOpenGarage={() => setGarageOpen(true)}
            onOpenTracks={() => setTracksOpen(true)}
            onReturnTitle={() => {
              controllerRef.current?.restartRun();
              setGameState('title');
            }}
          />
        )}

      {garageOpen && (
        <GaragePanel
          customization={customization}
          onChange={handleCustomizationChange}
          onClose={() => setGarageOpen(false)}
        />
      )}

      {tracksOpen && (
        <TrackSelector
          activeTrackId={trackId}
          seasonMode={seasonMode}
          onSelectTrack={handleSelectTrack}
          onSelectSeasonMode={handleSelectSeasonMode}
          onClose={() => setTracksOpen(false)}
        />
      )}
    </main>
  );
}
