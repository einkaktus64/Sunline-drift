import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ProceduralAudio } from '../game/audio';
import { buildCarRig, type CarRig } from '../game/carMesh';
import { PooledParticleSystem } from '../game/particles';
import {
  createInitialCarState,
  respawnAtCheckpoint,
  stepCarPhysics,
} from '../game/physics';
import { getTrackRecord, saveTrackRecord } from '../game/storage';
import { buildSampledTrack, getTrackById } from '../game/tracks';
import type {
  CameraMode,
  CarCustomization,
  CarPhysicsState,
  GameState,
  GhostFrame,
  HudSnapshot,
  InputState,
  SampledTrack,
  SeasonId,
} from '../game/types';
import { buildTrackWorld, type WorldBuildResult } from '../game/worldBuilder';

export interface GameControllerHandle {
  restartRun: () => void;
  respawnCheckpoint: () => void;
  setTouchInput: (key: keyof InputState, pressed: boolean) => void;
}

interface GameCanvasProps {
  gameState: GameState;
  trackId: string;
  season: SeasonId;
  customization: CarCustomization;
  cameraMode: CameraMode;
  garageOpen: boolean;
  muted: boolean;
  controllerRef: React.MutableRefObject<GameControllerHandle | null>;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFastHudTick: (speedKmh: number, runTime: number, driftCharge: number, isBoosting: boolean) => void;
  onFinishRun: (finalTime: number, isNewBest: boolean, prevBest: number | null) => void;
  onTogglePause: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onStartFromTitle: () => void;
}

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camCurrentPos = new THREE.Vector3(0, 6, -16);
const _camCurrentLook = new THREE.Vector3(0, 1.5, 10);
const _carEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export function GameCanvas({
  gameState,
  trackId,
  season,
  customization,
  cameraMode,
  garageOpen,
  muted,
  controllerRef,
  onHudUpdate,
  onFastHudTick,
  onFinishRun,
  onTogglePause,
  onCycleCamera,
  onToggleMute,
  onStartFromTitle,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Mirror latest React props into refs so WebGL mounts once and never resets
  const stateRef = useRef({
    gameState,
    trackId,
    season,
    customization,
    cameraMode,
    garageOpen,
    muted,
    onHudUpdate,
    onFastHudTick,
    onFinishRun,
    onTogglePause,
    onCycleCamera,
    onToggleMute,
    onStartFromTitle,
  });

  useEffect(() => {
    stateRef.current = {
      gameState,
      trackId,
      season,
      customization,
      cameraMode,
      garageOpen,
      muted,
      onHudUpdate,
      onFastHudTick,
      onFinishRun,
      onTogglePause,
      onCycleCamera,
      onToggleMute,
      onStartFromTitle,
    };
  });

  // Mutable simulation refs for rebuild-on-change
  const simRef = useRef<{
    rebuildWorld?: (id: string, season: SeasonId) => void;
    rebuildCar?: (c: CarCustomization) => void;
    restartRun?: () => void;
    respawnCp?: () => void;
    audio?: ProceduralAudio;
    touchInput: InputState;
  }>({
    touchInput: {
      throttle: false,
      brake: false,
      left: false,
      right: false,
      drift: false,
    },
  });

  useEffect(() => {
    simRef.current.audio?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    simRef.current.rebuildWorld?.(trackId, season);
  }, [trackId, season]);

  useEffect(() => {
    simRef.current.rebuildCar?.(customization);
  }, [customization]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL detection
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // 2. Renderer & Scene Setup
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: isSoftwareGl,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.tabIndex = 0;
    renderer.domElement.style.outline = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.2,
      750
    );

    // Mandatory studio environment map for crisp PBR reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xd4ebff, 0x6f7d58, 0.9);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.0);
    sunLight.position.set(80, 130, 50);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 360;
    const d = 110;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0xbde4ff, 0.55);
    rimLight.position.set(-70, 55, -80);
    scene.add(rimLight);

    // Audio & Pooled Particles
    const audio = new ProceduralAudio(stateRef.current.muted);
    simRef.current.audio = audio;
    const particles = new PooledParticleSystem(scene);

    // Active Track, World, Car & Ghost state
    let currentTrack: SampledTrack = buildSampledTrack(getTrackById(stateRef.current.trackId));
    let currentWorld: WorldBuildResult | null = null;
    let playerCarRig: CarRig | null = null;
    let ghostCarRig: CarRig | null = null;
    let carState: CarPhysicsState = createInitialCarState(currentTrack);
    let record = getTrackRecord(currentTrack.def.id);
    let checkpointSplitsBuffer: number[] = [];
    let ghostRecording: GhostFrame[] = [];
    let ghostSampleAccum = 0;
    let clockStarted = false;
    let splitShowTimer = 0;
    let trauma = 0;
    let prevGameState: GameState = stateRef.current.gameState;
    let cameraSnapPending = true;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let mountedTrackId = stateRef.current.trackId;
    let mountedSeason: SeasonId = stateRef.current.season;

    const mountWorld = (id: string, targetSeason: SeasonId) => {
      if (currentWorld) {
        scene.remove(currentWorld.group);
        currentWorld.dispose();
        currentWorld = null;
      }
      mountedTrackId = id;
      mountedSeason = targetSeason;
      currentTrack = buildSampledTrack(getTrackById(id));
      record = getTrackRecord(currentTrack.def.id);
      currentWorld = buildTrackWorld(currentTrack, maxAniso, !isSoftwareGl, targetSeason);
      scene.add(currentWorld.group);
      scene.background = new THREE.Color(currentWorld.themePalette.skyColor);
      scene.fog = new THREE.FogExp2(currentWorld.themePalette.fogColor, 0.0022);
      sunLight.color.setHex(currentWorld.themePalette.sunColor);
      sunLight.intensity = currentWorld.themePalette.sunIntensity;
      hemiLight.color.setHex(currentWorld.themePalette.hemiSkyColor);
      hemiLight.groundColor.setHex(currentWorld.themePalette.hemiGroundColor);
    };

    const mountCars = (custom: CarCustomization) => {
      if (playerCarRig) {
        scene.remove(playerCarRig.root);
        playerCarRig.dispose();
      }
      if (ghostCarRig) {
        scene.remove(ghostCarRig.root);
        ghostCarRig.dispose();
      }
      playerCarRig = buildCarRig(custom, false);
      scene.add(playerCarRig.root);

      ghostCarRig = buildCarRig(custom, true);
      ghostCarRig.root.visible = false;
      scene.add(ghostCarRig.root);
    };

    const resetRun = () => {
      carState = createInitialCarState(currentTrack);
      record = getTrackRecord(currentTrack.def.id);
      checkpointSplitsBuffer = [];
      ghostRecording = [];
      ghostSampleAccum = 0;
      clockStarted = false;
      splitShowTimer = 0;
      trauma = 0;
      cameraSnapPending = true;
      pushHudSnapshot();
    };

    const respawnCp = () => {
      carState = respawnAtCheckpoint(carState, currentTrack);
      cameraSnapPending = true;
      audio.playImpact(0.25);
    };

    simRef.current.rebuildWorld = (id: string, targetSeason: SeasonId) => {
      const trackChanged = id !== mountedTrackId;
      if (trackChanged || targetSeason !== mountedSeason) {
        mountWorld(id, targetSeason);
      }
      if (trackChanged) {
        resetRun();
      }
    };
    simRef.current.rebuildCar = (c: CarCustomization) => {
      mountCars(c);
    };
    simRef.current.restartRun = resetRun;
    simRef.current.respawnCp = respawnCp;

    controllerRef.current = {
      restartRun: resetRun,
      respawnCheckpoint: respawnCp,
      setTouchInput: (key, pressed) => {
        audio.init();
        simRef.current.touchInput[key] = pressed;
      },
    };

    mountWorld(stateRef.current.trackId, stateRef.current.season);
    mountCars(stateRef.current.customization);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Input Tracking (unified held codes + logical keys for all layouts + focus hygiene)
    const codesDown = new Set<string>();
    const charsDown = new Set<string>();

    const focusCanvas = () => {
      try {
        (document.activeElement as HTMLElement | null)?.blur?.();
        renderer.domElement.focus({ preventScroll: true });
      } catch {
        // ignore focus errors
      }
    };

    const clearInputs = () => {
      codesDown.clear();
      charsDown.clear();
      simRef.current.touchInput = {
        throttle: false,
        brake: false,
        left: false,
        right: false,
        drift: false,
      };
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const code = e.code || '';
      const key = (e.key || '').toLowerCase();
      const gs = stateRef.current.gameState;

      if (gs === 'title') {
        if (code === 'Enter' || code === 'Space' || key === 'enter' || key === ' ') {
          e.preventDefault();
          audio.init();
          clearInputs();
          stateRef.current.onStartFromTitle();
          focusCanvas();
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP' || key === 'escape' || key === 'p') {
        if (gs === 'playing' || gs === 'paused') {
          e.preventDefault();
          stateRef.current.onTogglePause();
        }
        return;
      }

      if (code === 'KeyM' || key === 'm') {
        e.preventDefault();
        stateRef.current.onToggleMute();
        return;
      }

      if ((code === 'KeyV' || key === 'v') && gs === 'playing') {
        e.preventDefault();
        stateRef.current.onCycleCamera();
        return;
      }

      if ((code === 'KeyR' || key === 'r') && (gs === 'playing' || gs === 'gameover')) {
        e.preventDefault();
        audio.init();
        resetRun();
        if (gs === 'gameover') {
          stateRef.current.onStartFromTitle();
        }
        return;
      }

      if ((code === 'Backspace' || code === 'KeyC' || key === 'backspace' || key === 'c') && gs === 'playing') {
        e.preventDefault();
        respawnCp();
        return;
      }

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space' ||
        key === ' '
      ) {
        e.preventDefault();
      }

      audio.init();
      if (code) codesDown.add(code);
      if (key) charsDown.add(key);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code) codesDown.delete(e.code);
      if (e.key) charsDown.delete(e.key.toLowerCase());
    };

    const onPointerDown = () => {
      audio.init();
      if (stateRef.current.gameState === 'playing') {
        focusCanvas();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibilityChange);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // ResizeObserver for crisp responsive viewport
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Helper: sample ghost pose at runTime
    let lastGhostX: number | null = null;
    let lastGhostZ: number | null = null;

    const updateGhostCar = (t: number) => {
      if (!ghostCarRig) return;
      const frames = record.ghost;
      if (!frames || frames.length < 2 || stateRef.current.gameState !== 'playing') {
        ghostCarRig.root.visible = false;
        lastGhostX = null;
        lastGhostZ = null;
        return;
      }
      ghostCarRig.root.visible = true;
      // Binary or linear scan (frames are ~600 items max, linear cursor or binary search)
      let lo = 0;
      let hi = frames.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (frames[mid].time <= t) lo = mid;
        else hi = mid;
      }
      const f0 = frames[lo];
      const f1 = frames[hi];
      const span = f1.time - f0.time;
      const alpha = span > 1e-4 ? THREE.MathUtils.clamp((t - f0.time) / span, 0, 1) : 0;

      const gx = THREE.MathUtils.lerp(f0.x, f1.x, alpha);
      const gy = THREE.MathUtils.lerp(f0.y, f1.y, alpha);
      const gz = THREE.MathUtils.lerp(f0.z, f1.z, alpha);

      // Shortest angle lerp for yaw
      let dyaw = f1.yaw - f0.yaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;

      ghostCarRig.root.position.set(gx, gy, gz);
      _carEuler.set(
        THREE.MathUtils.lerp(f0.pitch, f1.pitch, alpha),
        f0.yaw + dyaw * alpha,
        THREE.MathUtils.lerp(f0.roll, f1.roll, alpha),
        'YXZ'
      );
      ghostCarRig.root.quaternion.setFromEuler(_carEuler);
      lastGhostX = gx;
      lastGhostZ = gz;
    };

    const pushHudSnapshot = () => {
      stateRef.current.onHudUpdate({
        speedKmh: Math.round(Math.abs(carState.speed) * 3.6),
        runTime: carState.runTime,
        bestTime: record.bestTime,
        currentLap: carState.currentLap,
        totalLaps: currentTrack.def.totalLaps,
        checkpointsPassed: carState.checkpointsPassed,
        totalCheckpoints: currentTrack.def.checkpointCount,
        driftCharge: carState.driftCharge,
        isDrifting: carState.drifting,
        isBoosting: carState.boostTimer > 0,
        grounded: carState.grounded,
        splitDelta: splitShowTimer > 0 ? carState.lastCheckpointDelta : null,
        splitTimestamp: splitShowTimer,
        carX: carState.pos.x,
        carZ: carState.pos.z,
        carYaw: carState.yaw,
        ghostX: lastGhostX,
        ghostZ: lastGhostZ,
      });
    };

    // Main loop
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let titleAngle = 0.55;
    let hudSyncAccum = 0;
    let particleAccum = 0;
    let weatherAccum = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const { gameState: gs, cameraMode: camMode, garageOpen: isGarage } = stateRef.current;

      // Handle transitions into playing
      if (gs !== prevGameState) {
        if (gs === 'playing' && (prevGameState === 'title' || prevGameState === 'gameover')) {
          resetRun();
        }
        if (gs === 'playing') {
          focusCanvas();
        } else {
          clearInputs();
        }
        audio.setPlayingActive(gs === 'playing');
        prevGameState = gs;
      }

      // Gently drift clouds
      if (currentWorld) {
        currentWorld.clouds.rotation.y += dt * 0.008;
      }

      // Build combined input (matches both physical e.code and logical e.key for all keyboard layouts)
      const ti = simRef.current.touchInput;
      const input: InputState = {
        throttle:
          codesDown.has('KeyW') ||
          charsDown.has('w') ||
          codesDown.has('ArrowUp') ||
          charsDown.has('arrowup') ||
          ti.throttle,
        brake:
          codesDown.has('KeyS') ||
          charsDown.has('s') ||
          codesDown.has('ArrowDown') ||
          charsDown.has('arrowdown') ||
          ti.brake,
        left:
          codesDown.has('KeyA') ||
          charsDown.has('a') ||
          codesDown.has('ArrowLeft') ||
          charsDown.has('arrowleft') ||
          ti.left,
        right:
          codesDown.has('KeyD') ||
          charsDown.has('d') ||
          codesDown.has('ArrowRight') ||
          charsDown.has('arrowright') ||
          ti.right,
        drift:
          codesDown.has('Space') ||
          charsDown.has(' ') ||
          codesDown.has('ShiftLeft') ||
          codesDown.has('ShiftRight') ||
          charsDown.has('shift') ||
          ti.drift,
      };

      if (gs === 'playing') {
        if (!clockStarted && (input.throttle || input.brake || input.left || input.right)) {
          clockStarted = true;
        }

        const events = stepCarPhysics(
          carState,
          input,
          currentTrack,
          stateRef.current.customization.handlingTune,
          dt,
          record.checkpointSplits,
          clockStarted
        );

        // Record ghost frame every 0.06s
        if (clockStarted && !carState.finished) {
          ghostSampleAccum += dt;
          if (ghostSampleAccum >= 0.06) {
            ghostSampleAccum -= 0.06;
            ghostRecording.push({
              time: carState.runTime,
              x: Number(carState.pos.x.toFixed(2)),
              y: Number(carState.pos.y.toFixed(2)),
              z: Number(carState.pos.z.toFixed(2)),
              yaw: Number(carState.yaw.toFixed(3)),
              pitch: Number(carState.pitch.toFixed(3)),
              roll: Number(carState.roll.toFixed(3)),
            });
          }
        }

        if (events.boostTriggered) {
          audio.playBoost();
          trauma = Math.min(1, trauma + 0.16);
        }
        if (events.wallHit) {
          audio.playImpact(carState.wallHitImpulse);
          trauma = Math.min(1, trauma + carState.wallHitImpulse * 0.35);
          // Wall sparks
          for (let k = 0; k < 5; k++) {
            particles.emit(
              carState.pos.x,
              carState.pos.y + 0.5,
              carState.pos.z,
              (Math.random() - 0.5) * 8,
              2 + Math.random() * 4,
              (Math.random() - 0.5) * 8,
              0.55,
              0.35,
              0xfbbf24
            );
          }
        }
        if (events.landed) {
          audio.playImpact(carState.landingImpulse * 0.65);
          trauma = Math.min(1, trauma + carState.landingImpulse * 0.25);
        }
        if (events.checkpointPassed !== null && events.checkpointPassed > 0) {
          checkpointSplitsBuffer[events.checkpointPassed - 1] = carState.runTime;
          splitShowTimer = 2.6;
          const ahead = carState.lastCheckpointDelta !== null && carState.lastCheckpointDelta <= 0;
          audio.playCheckpoint(ahead);
          pushHudSnapshot();
        }
        if (events.lapFinished) {
          const finalTime = carState.runTime;
          const prevBest = record.bestTime;
          const isNewBest = prevBest === null || finalTime < prevBest;
          if (isNewBest) {
            ghostRecording.push({
              time: finalTime,
              x: Number(carState.pos.x.toFixed(2)),
              y: Number(carState.pos.y.toFixed(2)),
              z: Number(carState.pos.z.toFixed(2)),
              yaw: Number(carState.yaw.toFixed(3)),
              pitch: Number(carState.pitch.toFixed(3)),
              roll: Number(carState.roll.toFixed(3)),
            });
            saveTrackRecord(currentTrack.def.id, {
              bestTime: finalTime,
              checkpointSplits: checkpointSplitsBuffer,
              ghost: ghostRecording,
            });
            record = getTrackRecord(currentTrack.def.id);
          }
          audio.playFinish(isNewBest);
          audio.setPlayingActive(false);
          // Confetti burst
          const confettiCols = [0xe85d44, 0xfbbf24, 0x34d399, 0x38bdf8, 0xfaf3e8];
          for (let k = 0; k < 24; k++) {
            particles.emit(
              carState.pos.x + (Math.random() - 0.5) * 3,
              carState.pos.y + 1.5,
              carState.pos.z + (Math.random() - 0.5) * 3,
              (Math.random() - 0.5) * 14,
              6 + Math.random() * 8,
              (Math.random() - 0.5) * 14,
              0.9,
              1.1,
              confettiCols[k % confettiCols.length]
            );
          }
          pushHudSnapshot();
          stateRef.current.onFinishRun(finalTime, isNewBest, prevBest);
        }

        // Highlight next checkpoint arch
        if (currentWorld) {
          const nextCp =
            carState.checkpointsPassed < currentTrack.def.checkpointCount
              ? carState.checkpointsPassed + 1
              : 0;
          currentWorld.checkpointRings.forEach((ring, idx) => {
            const mat = ring.material as THREE.MeshStandardMaterial;
            if (idx === nextCp) {
              mat.emissive.setHex(0x10b981);
              mat.color.setHex(0x34d399);
              mat.emissiveIntensity = 1.4;
            } else if (idx === 0) {
              mat.emissive.setHex(0xf59e0b);
              mat.color.setHex(0xfbbf24);
              mat.emissiveIntensity = 0.7;
            } else {
              mat.emissive.setHex(0x0ea5e9);
              mat.color.setHex(0x38bdf8);
              mat.emissiveIntensity = 0.35;
            }
          });
        }

        // Continuous audio & particles
        audio.updateContinuous(carState.speed, carState.drifting, carState.boostTimer > 0);
        particleAccum += dt;
        if (particleAccum >= 0.04) {
          particleAccum = 0;
          const fwdX = Math.sin(carState.yaw);
          const fwdZ = Math.cos(carState.yaw);
          const rightX = -fwdZ;
          const rightZ = fwdX;
          if (carState.drifting && carState.grounded) {
            for (const side of [-0.9, 0.9]) {
              particles.emit(
                carState.pos.x - fwdX * 1.3 + rightX * side,
                carState.pos.y + 0.18,
                carState.pos.z - fwdZ * 1.3 + rightZ * side,
                (Math.random() - 0.5) * 1.6,
                0.8 + Math.random() * 1.0,
                (Math.random() - 0.5) * 1.6,
                0.75 + carState.driftCharge * 0.45,
                0.48,
                carState.driftCharge > 0.45 ? 0xfde68a : 0xf1f5f9
              );
            }
          }
          if (carState.boostTimer > 0) {
            particles.emit(
              carState.pos.x - fwdX * 2.1 + (Math.random() - 0.5) * 0.6,
              carState.pos.y + 0.32,
              carState.pos.z - fwdZ * 2.1 + (Math.random() - 0.5) * 0.6,
              -fwdX * 6,
              0.6,
              -fwdZ * 6,
              0.8,
              0.3,
              0x2dd4bf
            );
          }
        }
      } else {
        audio.updateContinuous(0, false, false);
      }

      // Subtle seasonal ambient weather particles (snow, autumn leaves, spring blossoms, summer motes)
      if (gs === 'playing' || gs === 'title') {
        weatherAccum += dt;
        if (weatherAccum >= 0.085) {
          weatherAccum = 0;
          const activeSeason = stateRef.current.season;
          const fwdX = Math.sin(carState.yaw);
          const fwdZ = Math.cos(carState.yaw);
          const spawnX = carState.pos.x + fwdX * (8 + Math.random() * 26) + (Math.random() - 0.5) * 32;
          const spawnY = carState.pos.y + 7 + Math.random() * 9;
          const spawnZ = carState.pos.z + fwdZ * (8 + Math.random() * 26) + (Math.random() - 0.5) * 32;
          if (activeSeason === 'winter') {
            particles.emit(
              spawnX,
              spawnY,
              spawnZ,
              (Math.random() - 0.5) * 1.4,
              -2.2 - Math.random() * 1.4,
              (Math.random() - 0.5) * 1.4,
              0.45 + Math.random() * 0.3,
              2.6,
              0xf8fafc
            );
          } else if (activeSeason === 'fall') {
            const leafCols = [0xd9532f, 0xeba32a, 0xc2410c];
            particles.emit(
              spawnX,
              spawnY,
              spawnZ,
              1.1 + (Math.random() - 0.5) * 1.6,
              -1.6 - Math.random() * 1.1,
              (Math.random() - 0.5) * 1.6,
              0.55 + Math.random() * 0.25,
              2.4,
              leafCols[Math.floor(Math.random() * leafCols.length)]
            );
          } else if (activeSeason === 'spring') {
            particles.emit(
              spawnX,
              spawnY,
              spawnZ,
              0.8 + (Math.random() - 0.5) * 1.3,
              -1.3 - Math.random() * 0.9,
              (Math.random() - 0.5) * 1.3,
              0.42 + Math.random() * 0.22,
              2.4,
              currentTrack.def.theme === 'sakura' ? 0xf9a8d4 : 0xfce7f3
            );
          } else {
            particles.emit(
              spawnX,
              carState.pos.y + 1.5 + Math.random() * 5,
              spawnZ,
              (Math.random() - 0.5) * 0.8,
              0.25 + Math.random() * 0.35,
              (Math.random() - 0.5) * 0.8,
              0.28 + Math.random() * 0.16,
              1.8,
              0xfef08a
            );
          }
        }
      }

      if (splitShowTimer > 0) {
        splitShowTimer = Math.max(0, splitShowTimer - dt);
      }
      trauma = Math.max(0, trauma - dt * 1.9);
      particles.update(dt);

      // Sync Player Car Visual Rig
      if (playerCarRig) {
        playerCarRig.root.position.set(carState.pos.x, carState.pos.y, carState.pos.z);
        _carEuler.set(carState.pitch, carState.yaw, carState.roll, 'YXZ');
        playerCarRig.root.quaternion.setFromEuler(_carEuler);

        // Suspension squash-and-stretch + brake light brightness
        playerCarRig.chassisGroup.position.y = carState.suspensionOffset;
        for (const fw of playerCarRig.frontWheels) {
          fw.rotation.y = carState.steerAngle;
        }
        for (const wm of playerCarRig.wheelSpinMeshes) {
          wm.rotation.x = carState.wheelSpin;
        }
        playerCarRig.brakeMat.emissiveIntensity = input.brake ? 2.2 : 0.65;
      }

      updateGhostCar(carState.runTime);

      // Update Shadow light target to follow car
      sunLight.position.set(carState.pos.x + 75, carState.pos.y + 125, carState.pos.z + 45);
      sunLight.target.position.set(carState.pos.x, carState.pos.y, carState.pos.z);
      sunLight.target.updateMatrixWorld();

      // Camera Choreography
      if (isGarage) {
        // Smooth polar turntable showcase framing car clearly above the bottom Garage dock
        titleAngle += dt * 0.28;
        const radius = 6.6;
        const orbitAngle = -1.05 + Math.sin(titleAngle * 0.55) * 0.55;
        _camTargetPos.set(
          carState.pos.x + Math.sin(carState.yaw + orbitAngle + Math.PI) * radius,
          carState.pos.y + 2.15,
          carState.pos.z + Math.cos(carState.yaw + orbitAngle + Math.PI) * radius
        );
        // Look slightly below car center so car sits in upper-middle viewport above bottom dock
        _camTargetLook.set(carState.pos.x, carState.pos.y + 0.15, carState.pos.z);
        _camCurrentPos.lerp(_camTargetPos, 1 - Math.exp(-5.5 * dt));
        _camCurrentLook.lerp(_camTargetLook, 1 - Math.exp(-7 * dt));
        camera.fov = THREE.MathUtils.lerp(camera.fov, 48, 1 - Math.exp(-6 * dt));
        camera.updateProjectionMatrix();
        camera.position.copy(_camCurrentPos);
        camera.lookAt(_camCurrentLook);
      } else if (gs === 'title') {
        // Scenic 3/4 hero framing: car clearly visible in center-right, Start arch + valley ahead, calm sky upper-left
        titleAngle += dt * 0.14;
        const swayX = Math.sin(titleAngle) * 1.1;
        const swayY = Math.cos(titleAngle * 1.3) * 0.3;
        const fwdX = Math.sin(carState.yaw);
        const fwdZ = Math.cos(carState.yaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;
        _camTargetPos.set(
          carState.pos.x - fwdX * 7.2 + rightX * (3.6 + swayX),
          carState.pos.y + 2.6 + swayY,
          carState.pos.z - fwdZ * 7.2 + rightZ * (3.6 + swayX)
        );
        _camTargetLook.set(
          carState.pos.x + fwdX * 1.8 - rightX * 1.3,
          carState.pos.y + 0.95,
          carState.pos.z + fwdZ * 1.8 - rightZ * 1.3
        );
        if (cameraSnapPending) {
          _camCurrentPos.copy(_camTargetPos);
          _camCurrentLook.copy(_camTargetLook);
          cameraSnapPending = false;
        } else {
          _camCurrentPos.lerp(_camTargetPos, 1 - Math.exp(-4.5 * dt));
          _camCurrentLook.lerp(_camTargetLook, 1 - Math.exp(-4.5 * dt));
        }
        camera.fov = THREE.MathUtils.lerp(camera.fov, 54, 1 - Math.exp(-5 * dt));
        camera.updateProjectionMatrix();
        camera.position.copy(_camCurrentPos);
        camera.lookAt(_camCurrentLook);
      } else {
        // Gameplay Chase / Close / Hood camera
        const fwdX = Math.sin(carState.yaw);
        const fwdZ = Math.cos(carState.yaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;

        let distBack = 8.4;
        let heightUp = 3.5;
        let lookAhead = 7.5;
        let targetFov = 62;

        if (camMode === 'close') {
          distBack = 5.8;
          heightUp = 2.35;
          lookAhead = 9.0;
          targetFov = 65;
        } else if (camMode === 'hood') {
          distBack = -0.65;
          heightUp = 1.42;
          lookAhead = 18.0;
          targetFov = 70;
        }

        const speedRatio = THREE.MathUtils.clamp(Math.abs(carState.speed) / 56, 0, 1.2);
        targetFov += speedRatio * 12 + (carState.boostTimer > 0 ? 7 : 0);

        const lateralLead =
          camMode === 'hood' ? 0 : THREE.MathUtils.clamp(carState.lateralSpeed * 0.08, -1.2, 1.2);

        _camTargetPos.set(
          carState.pos.x - fwdX * distBack + rightX * lateralLead,
          carState.pos.y + heightUp,
          carState.pos.z - fwdZ * distBack + rightZ * lateralLead
        );
        _camTargetLook.set(
          carState.pos.x + fwdX * lookAhead,
          carState.pos.y + (camMode === 'hood' ? 1.15 : 1.35),
          carState.pos.z + fwdZ * lookAhead
        );

        if (cameraSnapPending) {
          _camCurrentPos.copy(_camTargetPos);
          _camCurrentLook.copy(_camTargetLook);
          cameraSnapPending = false;
        } else if (camMode === 'hood') {
          _camCurrentPos.copy(_camTargetPos);
          _camCurrentLook.copy(_camTargetLook);
        } else {
          const posAlpha = 1 - Math.exp(-10.5 * dt);
          const lookAlpha = 1 - Math.exp(-14.0 * dt);
          _camCurrentPos.lerp(_camTargetPos, posAlpha);
          _camCurrentLook.lerp(_camTargetLook, lookAlpha);
        }

        // Trauma shake
        const shakeAmt = trauma * trauma * 0.35;
        camera.position.set(
          _camCurrentPos.x + (Math.random() - 0.5) * shakeAmt,
          _camCurrentPos.y + (Math.random() - 0.5) * shakeAmt,
          _camCurrentPos.z + (Math.random() - 0.5) * shakeAmt
        );
        camera.lookAt(_camCurrentLook);
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
        camera.updateProjectionMatrix();
      }

      // Update fast 60fps HUD DOM refs & 15Hz React state
      if (gs === 'playing') {
        stateRef.current.onFastHudTick(
          Math.round(Math.abs(carState.speed) * 3.6),
          carState.runTime,
          carState.driftCharge,
          carState.boostTimer > 0
        );
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.066) {
          hudSyncAccum = 0;
          pushHudSnapshot();
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      audio.dispose();
      particles.dispose();
      if (currentWorld) currentWorld.dispose();
      if (playerCarRig) playerCarRig.dispose();
      if (ghostCarRig) ghostCarRig.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [controllerRef]);

  return (
    <div
      ref={mountRef}
      data-testid="game-canvas-container"
      className="fixed inset-0 w-full h-full bg-[#d9ecfa]"
    />
  );
}
