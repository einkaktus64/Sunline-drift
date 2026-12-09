import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, buildSampledTrack } from './tracks';
import {
  createInitialCarState,
  respawnAtCheckpoint,
  stepCarPhysics,
} from './physics';
import type { InputState } from './types';

const NO_INPUT: InputState = {
  throttle: false,
  brake: false,
  left: false,
  right: false,
  drift: false,
};

test('all 8 tracks cover 8 themes, 4 seasons, clean loops, and non-overlapping road corridors', () => {
  assert.equal(TRACKS.length, 8);
  const themes = new Set(TRACKS.map((t) => t.theme));
  const seasons = new Set(TRACKS.map((t) => t.defaultSeason));
  assert.equal(themes.size, 8);
  assert.equal(seasons.size, 4);

  for (const def of TRACKS) {
    const sampled = buildSampledTrack(def, 360);
    assert.equal(sampled.samples.length, 360);
    assert.ok(sampled.totalLength > 300, `${def.id} should be >300m long`);
    assert.equal(sampled.checkpointSampleIndices.length, def.checkpointCount + 1);

    for (const s of sampled.samples) {
      assert.ok(Number.isFinite(s.pos.x) && Number.isFinite(s.pos.y) && Number.isFinite(s.pos.z));
      assert.ok(s.width >= 13, `${def.id} must be wide enough for cozy driving`);
      if (def.hasWater) {
        assert.ok(s.pos.y >= 1.2, `${def.id} road (${s.pos.y}) must stay above water plane`);
      }
    }

    // Check non-adjacent sample clearance so road loops never collide laterally at same height
    for (let i = 0; i < 360; i += 3) {
      const a = sampled.samples[i];
      for (let j = i + 28; j < 360; j += 3) {
        const ringDist = Math.min(j - i, 360 - (j - i));
        if (ringDist < 28) continue;
        const b = sampled.samples[j];
        const xzDist = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
        const minClear = (a.width + b.width) * 0.5 + 4;
        if (xzDist < minClear) {
          assert.ok(
            Math.abs(a.pos.y - b.pos.y) >= 8.0,
            `${def.id} overlaps at samples ${i} & ${j} (xzDist=${xzDist.toFixed(1)}, dy=${Math.abs(a.pos.y - b.pos.y).toFixed(1)})`
          );
        }
      }
    }

    // Verify clean forward acceleration launch on opening straight
    const car = createInitialCarState(sampled);
    for (let i = 0; i < 60; i++) {
      stepCarPhysics(car, { ...NO_INPUT, throttle: true }, sampled, 'balanced', 1 / 60, [], true);
    }
    assert.ok(car.speed > 26 && car.onRoad, `${def.id} should launch cleanly along opening road`);
  }
});

test('car survives first seconds idle without moving or falling through track', () => {
  const track = buildSampledTrack(TRACKS[0]);
  const car = createInitialCarState(track);
  const startY = car.pos.y;
  for (let i = 0; i < 60; i++) {
    stepCarPhysics(car, NO_INPUT, track, 'balanced', 1 / 60, [], false);
  }
  assert.ok(Math.abs(car.pos.y - startY) < 0.2);
  assert.equal(car.grounded, true);
  assert.equal(car.runTime, 0);
});

test('holding throttle accelerates smoothly up toward top speed along track', () => {
  const track = buildSampledTrack(TRACKS[0]);
  const car = createInitialCarState(track);
  const throttleInput: InputState = { ...NO_INPUT, throttle: true };

  // 1.5s covers the opening straightaway cleanly
  for (let i = 0; i < 90; i++) {
    stepCarPhysics(car, throttleInput, track, 'balanced', 1 / 60, [], true);
  }
  assert.ok(car.speed > 40, `expected high forward speed, got ${car.speed}`);
  assert.ok(car.runTime > 1.45 && car.runTime < 1.55);
  assert.ok(Number.isFinite(car.pos.x) && Number.isFinite(car.pos.z));
});

test('steering left turns heading counter-clockwise (+yaw) and right turns clockwise (-yaw)', () => {
  const track = buildSampledTrack(TRACKS[0]);
  const carLeft = createInitialCarState(track);
  const initialYaw = carLeft.yaw;

  for (let i = 0; i < 45; i++) {
    stepCarPhysics(
      carLeft,
      { ...NO_INPUT, throttle: true, left: true },
      track,
      'balanced',
      1 / 60,
      [],
      true
    );
  }
  assert.ok(carLeft.yaw > initialYaw + 0.2, 'left steer should increase yaw');

  const carRight = createInitialCarState(track);
  for (let i = 0; i < 45; i++) {
    stepCarPhysics(
      carRight,
      { ...NO_INPUT, throttle: true, right: true },
      track,
      'balanced',
      1 / 60,
      [],
      true
    );
  }
  assert.ok(carRight.yaw < initialYaw - 0.2, 'right steer should decrease yaw');
});

test('drifting builds charge and releases mini-turbo boost', () => {
  const track = buildSampledTrack(TRACKS[0]);
  const car = createInitialCarState(track);

  // Build speed on opening straight
  for (let i = 0; i < 65; i++) {
    stepCarPhysics(car, { ...NO_INPUT, throttle: true }, track, 'drift', 1 / 60, [], true);
  }
  assert.ok(car.speed > 25, `expected speed > 25 before drift, got ${car.speed}`);
  // Hold drift + steer left into the first left curve (~0.56s)
  for (let i = 0; i < 34; i++) {
    stepCarPhysics(
      car,
      { ...NO_INPUT, throttle: true, left: true, drift: true },
      track,
      'drift',
      1 / 60,
      [],
      true
    );
  }
  assert.equal(car.drifting, true);
  assert.ok(car.driftCharge >= 0.45, `expected driftCharge >= 0.45, got ${car.driftCharge}`);

  // Release drift -> triggers boost
  const ev = stepCarPhysics(
    car,
    { ...NO_INPUT, throttle: true, left: false, drift: false },
    track,
    'drift',
    1 / 60,
    [],
    true
  );
  assert.equal(ev.boostTriggered, true);
  assert.ok(car.boostTimer > 0.4);
});

test('checkpoint progression and respawn work deterministically', () => {
  const track = buildSampledTrack(TRACKS[0]);
  const car = createInitialCarState(track);

  // Teleport car onto checkpoint 1
  const cp1Sample = track.samples[track.checkpointSampleIndices[1]];
  car.pos = { ...cp1Sample.pos };
  car.closestSampleIdx = track.checkpointSampleIndices[1];

  const ev = stepCarPhysics(car, { ...NO_INPUT, throttle: true }, track, 'balanced', 1 / 60, [10], true);
  assert.equal(ev.checkpointPassed, 1);
  assert.equal(car.checkpointsPassed, 1);
  assert.equal(car.currentCheckpoint, 1);

  const respawned = respawnAtCheckpoint(car, track);
  assert.ok(Math.hypot(respawned.pos.x - cp1Sample.pos.x, respawned.pos.z - cp1Sample.pos.z) < 0.5);
  assert.equal(respawned.currentCheckpoint, 1);
});
