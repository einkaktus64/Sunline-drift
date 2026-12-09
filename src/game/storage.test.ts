import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS } from './tracks';
import { computeMedal, formatDelta, formatRaceTime } from './storage';

test('computeMedal awards accurate tier thresholds', () => {
  const meadow = TRACKS[0];
  assert.equal(computeMedal(null, meadow), 'none');
  assert.equal(computeMedal(25.0, meadow), 'author');
  assert.equal(computeMedal(28.5, meadow), 'gold');
  assert.equal(computeMedal(34.0, meadow), 'silver');
  assert.equal(computeMedal(42.0, meadow), 'bronze');
  assert.equal(computeMedal(70.0, meadow), 'none');
});

test('formatRaceTime and formatDelta produce clean tabular strings', () => {
  assert.equal(formatRaceTime(null), '--:--.--');
  assert.equal(formatRaceTime(0), '00:00.00');
  assert.equal(formatRaceTime(65.432), '01:05.43');
  assert.equal(formatDelta(-0.246), '-0.25s');
  assert.equal(formatDelta(1.2), '+1.20s');
});
