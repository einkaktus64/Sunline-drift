import type {
  CarCustomization,
  CarPhysicsState,
  InputState,
  SampledTrack,
  TrackSample,
} from './types';

export interface HandlingParams {
  maxSpeed: number;
  accel: number;
  brakeDecel: number;
  steerRate: number;
  lateralGrip: number;
  driftGrip: number;
  driftTurnBoost: number;
  miniTurboSpeed: number;
}

export function getHandlingParams(tune: CarCustomization['handlingTune']): HandlingParams {
  switch (tune) {
    case 'grip':
      return {
        maxSpeed: 54,
        accel: 34,
        brakeDecel: 46,
        steerRate: 1.92,
        lateralGrip: 12.0,
        driftGrip: 4.6,
        driftTurnBoost: 1.18,
        miniTurboSpeed: 64,
      };
    case 'drift':
      return {
        maxSpeed: 55,
        accel: 33,
        brakeDecel: 44,
        steerRate: 1.72,
        lateralGrip: 8.6,
        driftGrip: 3.0,
        driftTurnBoost: 1.32,
        miniTurboSpeed: 68,
      };
    case 'balanced':
    default:
      return {
        maxSpeed: 55,
        accel: 34,
        brakeDecel: 45,
        steerRate: 1.80,
        lateralGrip: 10.2,
        driftGrip: 3.6,
        driftTurnBoost: 1.24,
        miniTurboSpeed: 66,
      };
  }
}

export function createInitialCarState(track: SampledTrack): CarPhysicsState {
  // Spawn right behind the start/finish arch (index 14) at index 5
  const spawnIdx = 5;
  const s = track.samples[spawnIdx];
  const yaw = Math.atan2(s.tangent.x, s.tangent.z);
  const pitch = -Math.asin(Math.max(-0.9, Math.min(0.9, s.tangent.y)));

  return {
    pos: { x: s.pos.x, y: s.pos.y + 0.05, z: s.pos.z },
    vel: { x: 0, y: 0, z: 0 },
    yaw,
    pitch,
    roll: s.bank,
    angularVel: 0,
    steerAngle: 0,
    speed: 0,
    lateralSpeed: 0,
    grounded: true,
    onRoad: true,
    onBoost: false,
    drifting: false,
    driftCharge: 0,
    boostTimer: 0,
    airTime: 0,
    wheelSpin: 0,
    suspensionOffset: 0,
    suspensionVel: 0,
    closestSampleIdx: spawnIdx,
    currentCheckpoint: 0,
    checkpointsPassed: 0,
    currentLap: 1,
    runTime: 0,
    finished: false,
    lastCheckpointSplit: null,
    lastCheckpointDelta: null,
    wallHitImpulse: 0,
    landingImpulse: 0,
  };
}

export function respawnAtCheckpoint(
  state: CarPhysicsState,
  track: SampledTrack
): CarPhysicsState {
  const cpIdx =
    state.currentCheckpoint === 0
      ? 5
      : track.checkpointSampleIndices[state.currentCheckpoint] ?? 5;
  const s = track.samples[cpIdx];
  const yaw = Math.atan2(s.tangent.x, s.tangent.z);
  const pitch = -Math.asin(Math.max(-0.9, Math.min(0.9, s.tangent.y)));

  return {
    ...state,
    pos: { x: s.pos.x, y: s.pos.y + 0.15, z: s.pos.z },
    vel: { x: s.tangent.x * 10, y: 0, z: s.tangent.z * 10 },
    yaw,
    pitch,
    roll: s.bank,
    angularVel: 0,
    steerAngle: 0,
    speed: 10,
    lateralSpeed: 0,
    grounded: true,
    onRoad: true,
    onBoost: false,
    drifting: false,
    driftCharge: 0,
    boostTimer: 0,
    airTime: 0,
    closestSampleIdx: cpIdx,
    wallHitImpulse: 0,
    landingImpulse: 0,
  };
}

export function findClosestSampleIndex(
  pos: { x: number; y: number; z: number },
  track: SampledTrack,
  hintIdx: number,
  windowRadius = 22
): number {
  const samples = track.samples;
  const n = samples.length;
  let bestIdx = hintIdx % n;
  let bestDistSq = Infinity;

  const searchAll = windowRadius >= n / 2;
  if (searchAll) {
    for (let i = 0; i < n; i++) {
      const s = samples[i];
      const dx = pos.x - s.pos.x;
      const dy = (pos.y - s.pos.y) * 0.5;
      const dz = pos.z - s.pos.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  for (let offset = -windowRadius; offset <= windowRadius; offset++) {
    const i = (hintIdx + offset + n) % n;
    const s = samples[i];
    const dx = pos.x - s.pos.x;
    const dy = (pos.y - s.pos.y) * 0.5;
    const dz = pos.z - s.pos.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }

  // Fallback global search if car jumped far away
  if (bestDistSq > 900) {
    return findClosestSampleIndex(pos, track, hintIdx, n);
  }
  return bestIdx;
}

function projectToSample(
  pos: { x: number; y: number; z: number },
  s: TrackSample
): { along: number; lateral: number; height: number } {
  const dx = pos.x - s.pos.x;
  const dy = pos.y - s.pos.y;
  const dz = pos.z - s.pos.z;
  return {
    along: dx * s.tangent.x + dy * s.tangent.y + dz * s.tangent.z,
    lateral: dx * s.right.x + dy * s.right.y + dz * s.right.z,
    height: dx * s.normal.x + dy * s.normal.y + dz * s.normal.z,
  };
}

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export interface StepEvents {
  checkpointPassed: number | null; // 1..N or 0 for finish
  lapFinished: boolean;
  boostTriggered: boolean;
  wallHit: boolean;
  landed: boolean;
}

export function stepCarPhysics(
  state: CarPhysicsState,
  input: InputState,
  track: SampledTrack,
  tune: CarCustomization['handlingTune'],
  dt: number,
  bestSplits: number[],
  clockRunning: boolean
): StepEvents {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);
  const events: StepEvents = {
    checkpointPassed: null,
    lapFinished: false,
    boostTriggered: false,
    wallHit: false,
    landed: false,
  };

  if (state.finished || safeDt <= 0) return events;

  const params = getHandlingParams(tune);
  const subSteps = safeDt > 0.02 ? 3 : 2;
  const subDt = safeDt / subSteps;

  state.wallHitImpulse = Math.max(0, state.wallHitImpulse - safeDt * 4);
  state.landingImpulse = Math.max(0, state.landingImpulse - safeDt * 4);

  if (clockRunning) {
    state.runTime += safeDt;
  }

  for (let step = 0; step < subSteps; step++) {
    const prevClosest = state.closestSampleIdx;
    const sampleIdx = findClosestSampleIndex(state.pos, track, prevClosest);
    state.closestSampleIdx = sampleIdx;
    const sample = track.samples[sampleIdx];

    const proj = projectToSample(state.pos, sample);
    const halfWidth = sample.width * 0.5;
    const withinCorridor = Math.abs(proj.lateral) <= halfWidth + 1.0 && !sample.isGap;

    // Ground height is road surface if within road corridor, otherwise terrain floor (y = 0)
    const roadHeightAtPos = sample.pos.y + proj.lateral * sample.right.y + proj.along * sample.tangent.y;
    const terrainHeight = 0;
    const surfaceY = withinCorridor && state.pos.y >= roadHeightAtPos - 1.4
      ? roadHeightAtPos
      : terrainHeight;

    const wasGrounded = state.grounded;
    const heightAboveSurface = state.pos.y - surfaceY;
    const fwdXPre = Math.sin(state.yaw);
    const fwdZPre = Math.cos(state.yaw);
    const horizSpeedPre = state.vel.x * fwdXPre + state.vel.z * fwdZPre;
    const slopeDotPre = fwdXPre * sample.tangent.x + fwdZPre * sample.tangent.z;
    const expectedRoadVelY = withinCorridor ? horizSpeedPre * sample.tangent.y * slopeDotPre : 0;
    const isNearGround =
      heightAboveSurface <= 0.18 && state.vel.y <= expectedRoadVelY + 4.0;

    if (isNearGround) {
      if (!wasGrounded && state.airTime > 0.18) {
        state.landingImpulse = clamp(state.airTime * 1.4, 0.2, 1.0);
        state.suspensionVel = -clamp(Math.abs(state.vel.y - expectedRoadVelY) * 0.25, 0.5, 2.5);
        events.landed = true;
      }
      state.grounded = true;
      state.airTime = 0;
      state.pos.y = surfaceY;
      // Follow road slope velocity vertically when grounded
      state.vel.y = expectedRoadVelY;
    } else {
      state.grounded = false;
      state.airTime += subDt;
      state.vel.y -= 26.0 * subDt; // Crisp arcade gravity
    }

    state.onRoad = state.grounded && withinCorridor;

    // Boost pad detection
    if (state.onRoad && sample.isBoost) {
      if (!state.onBoost) {
        events.boostTriggered = true;
      }
      state.onBoost = true;
      state.boostTimer = Math.max(state.boostTimer, 0.75);
    } else {
      state.onBoost = false;
    }

    if (state.boostTimer > 0) {
      state.boostTimer = Math.max(0, state.boostTimer - subDt);
    }

    // Forward and right unit vectors in XZ
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    let forwardSpeed = state.vel.x * fwdX + state.vel.z * fwdZ;
    let lateralSpeed = state.vel.x * rightX + state.vel.z * rightZ;

    // Steering input: Left (+1 -> +yaw), Right (-1 -> -yaw)
    const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    state.steerAngle = damp(state.steerAngle, steerInput * 0.5, 16, subDt);

    // Drift state: hold drift while steering at speed on ground
    const wantsDrift =
      state.grounded &&
      input.drift &&
      Math.abs(forwardSpeed) > 14 &&
      (Math.abs(steerInput) > 0 || state.drifting);

    if (wantsDrift) {
      if (!state.drifting) {
        state.drifting = true;
      }
      state.driftCharge = Math.min(1, state.driftCharge + subDt * (0.65 + Math.abs(steerInput) * 0.45));
    } else {
      if (state.drifting) {
        // Release mini-turbo if charged!
        if (state.driftCharge >= 0.42 && forwardSpeed > 14) {
          state.boostTimer = Math.max(state.boostTimer, 0.55 + state.driftCharge * 0.35);
          forwardSpeed = Math.max(forwardSpeed, Math.min(params.miniTurboSpeed, forwardSpeed + 9));
          events.boostTriggered = true;
        }
        state.drifting = false;
        state.driftCharge = 0;
      }
    }

    // Longitudinal acceleration / braking
    const boostActive = state.boostTimer > 0;
    const surfaceSpeedMult = state.onRoad || !state.grounded ? 1.0 : 0.72; // Grass drag
    const effectiveMaxSpeed =
      (boostActive ? params.miniTurboSpeed + 6 : params.maxSpeed) * surfaceSpeedMult;

    if (state.grounded) {
      if (input.throttle) {
        const speedRatio = clamp(forwardSpeed / effectiveMaxSpeed, 0, 1);
        // Stronger launch torque at low speed, tapers smoothly near maxSpeed
        const torqueMult = boostActive ? 1.65 : 1.25 - 0.55 * speedRatio;
        forwardSpeed += params.accel * torqueMult * subDt;
        if (forwardSpeed > effectiveMaxSpeed) {
          forwardSpeed = damp(forwardSpeed, effectiveMaxSpeed, 4.5, subDt);
        }
      } else if (input.brake) {
        if (forwardSpeed > 1.5) {
          forwardSpeed -= params.brakeDecel * subDt;
        } else {
          // Reverse gear
          forwardSpeed = Math.max(-18, forwardSpeed - 22 * subDt);
        }
      } else {
        // Cozy smooth coasting roll resistance
        const drag = state.onRoad ? 0.55 : 2.2;
        forwardSpeed = damp(forwardSpeed, 0, drag, subDt);
      }

      if (boostActive && input.throttle) {
        forwardSpeed = Math.max(forwardSpeed, Math.min(effectiveMaxSpeed, forwardSpeed + 22 * subDt));
      }
    } else {
      // Air drag minimal
      forwardSpeed = damp(forwardSpeed, 0, 0.08, subDt);
    }

    // Steering angular velocity (speed-sensitive Trackmania curve)
    const absSpeed = Math.abs(forwardSpeed);
    const reverseSign = forwardSpeed >= -0.5 ? 1 : -1;
    const speedFactor = clamp(absSpeed / 12, 0, 1) * (1 - clamp((absSpeed - 38) / 90, 0, 0.32));
    const driftSteerMult = state.drifting ? params.driftTurnBoost : 1.0;
    const airSteerMult = state.grounded ? 1.0 : 0.35;
    const targetAngVel =
      steerInput * reverseSign * params.steerRate * speedFactor * driftSteerMult * airSteerMult;

    state.angularVel = damp(state.angularVel, targetAngVel, state.grounded ? 18 : 6, subDt);
    state.yaw = normalizeAngle(state.yaw + state.angularVel * subDt);

    // Lateral grip (keeps Trackmania cars planted, loosens slightly on drift)
    if (state.grounded) {
      const grip = state.drifting
        ? params.driftGrip
        : state.onRoad
        ? params.lateralGrip
        : params.lateralGrip * 0.65;
      lateralSpeed = damp(lateralSpeed, 0, grip, subDt);
    } else {
      lateralSpeed = damp(lateralSpeed, 0, 0.3, subDt);
    }

    // Reconstruct world XZ velocity from updated yaw
    const newFwdX = Math.sin(state.yaw);
    const newFwdZ = Math.cos(state.yaw);
    const newRightX = -newFwdZ;
    const newRightZ = newFwdX;

    state.vel.x = newFwdX * forwardSpeed + newRightX * lateralSpeed;
    state.vel.z = newFwdZ * forwardSpeed + newRightZ * lateralSpeed;

    // Integrate position
    state.pos.x += state.vel.x * subDt;
    state.pos.y += state.vel.y * subDt;
    state.pos.z += state.vel.z * subDt;

    // Guardrail collision on elevated/curbed road edges
    const guardLimit = halfWidth - 0.85;
    const updatedProj = projectToSample(state.pos, sample);
    if (
      !sample.isGap &&
      Math.abs(updatedProj.lateral) > guardLimit &&
      Math.abs(updatedProj.lateral) < halfWidth + 1.6 &&
      state.pos.y >= roadHeightAtPos - 1.2 &&
      state.pos.y <= roadHeightAtPos + 2.0
    ) {
      const sideSign = Math.sign(updatedProj.lateral);
      const penetration = Math.abs(updatedProj.lateral) - guardLimit;
      state.pos.x -= sample.right.x * sideSign * penetration;
      state.pos.z -= sample.right.z * sideSign * penetration;

      // Slide velocity along track tangent, scrub outward component
      const vDotRight = state.vel.x * sample.right.x + state.vel.z * sample.right.z;
      if (vDotRight * sideSign > 0) {
        state.vel.x -= sample.right.x * vDotRight * 1.05;
        state.vel.z -= sample.right.z * vDotRight * 1.05;
        state.vel.x *= 0.992;
        state.vel.z *= 0.992;

        // Gently guide yaw back along tangent so wall taps don't spin you
        const tangentYaw = Math.atan2(sample.tangent.x, sample.tangent.z);
        const yawDiff = normalizeAngle(tangentYaw - state.yaw);
        state.yaw = normalizeAngle(state.yaw + yawDiff * 0.28);

        if (Math.abs(vDotRight) > 4.5) {
          state.wallHitImpulse = clamp(Math.abs(vDotRight) / 18, 0.2, 1.0);
          events.wallHit = true;
        }
      }
    }

    // Update orientation pitch & roll smoothly to match road or air attitude
    if (state.grounded && withinCorridor) {
      const fwdDotTangent = newFwdX * sample.tangent.x + newFwdZ * sample.tangent.z;
      const fwdDotRight = newFwdX * sample.right.x + newFwdZ * sample.right.z;
      const targetPitch = -Math.asin(
        clamp(sample.tangent.y * fwdDotTangent + sample.right.y * fwdDotRight, -0.8, 0.8)
      );
      const targetRoll = sample.bank * fwdDotTangent + steerInput * 0.045 * speedFactor;
      state.pitch = damp(state.pitch, targetPitch, 14, subDt);
      state.roll = damp(state.roll, targetRoll, 12, subDt);
    } else {
      // Airborne leveling
      state.pitch = damp(state.pitch, clamp(-state.vel.y * 0.02, -0.35, 0.35), 4, subDt);
      state.roll = damp(state.roll, 0, 5, subDt);
    }

    // Suspension spring visual offset
    const springAcc = -90 * state.suspensionOffset - 12 * state.suspensionVel;
    state.suspensionVel += springAcc * subDt;
    state.suspensionOffset = clamp(state.suspensionOffset + state.suspensionVel * subDt, -0.22, 0.22);

    state.speed = forwardSpeed;
    state.lateralSpeed = lateralSpeed;
    state.wheelSpin += forwardSpeed * subDt * 2.2;

    // Checkpoint & Start/Finish crossing detection
    const nextCpIdx =
      state.checkpointsPassed < track.def.checkpointCount
        ? state.checkpointsPassed + 1
        : 0;
    const targetSampleIdx = track.checkpointSampleIndices[nextCpIdx];
    const n = track.samples.length;
    const distSamples = Math.min(
      Math.abs(sampleIdx - targetSampleIdx),
      n - Math.abs(sampleIdx - targetSampleIdx)
    );

    if (distSamples <= 4 && Math.abs(updatedProj.lateral) <= halfWidth + 3.0) {
      if (nextCpIdx > 0) {
        state.checkpointsPassed = nextCpIdx;
        state.currentCheckpoint = nextCpIdx;
        state.lastCheckpointSplit = state.runTime;
        const bestAtCp = bestSplits[nextCpIdx - 1];
        state.lastCheckpointDelta =
          typeof bestAtCp === 'number' && Number.isFinite(bestAtCp)
            ? state.runTime - bestAtCp
            : null;
        events.checkpointPassed = nextCpIdx;
      } else if (state.checkpointsPassed === track.def.checkpointCount) {
        // Crossed finish!
        if (state.currentLap >= track.def.totalLaps) {
          state.finished = true;
          events.checkpointPassed = 0;
          events.lapFinished = true;
        } else {
          state.currentLap += 1;
          state.checkpointsPassed = 0;
          state.currentCheckpoint = 0;
          events.checkpointPassed = 0;
        }
      }
    }
  }

  return events;
}
