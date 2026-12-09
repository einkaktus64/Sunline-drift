export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type CarBodyStyle = 'apex_gt' | 'baja_rally' | 'proto_open';
export type PaintFinish = 'gloss' | 'satin';
export type RimStyle = 'five_spoke' | 'turbofan' | 'rally_mesh';
export type SpoilerStyle = 'gt_wing' | 'lip' | 'none';
export type HandlingTune = 'balanced' | 'grip' | 'drift';
export type CameraMode = 'chase' | 'close' | 'hood';

export interface CarCustomization {
  bodyStyle: CarBodyStyle;
  primaryColor: string;
  accentColor: string;
  rimColor: string;
  paintFinish: PaintFinish;
  rimStyle: RimStyle;
  spoilerStyle: SpoilerStyle;
  handlingTune: HandlingTune;
}

export type MedalTier = 'author' | 'gold' | 'silver' | 'bronze' | 'none';

export interface TrackControlPoint {
  x: number;
  y: number;
  z: number;
  bank?: number; // radians
  width?: number;
}

export interface TrackBoostZone {
  startT: number; // 0..1 along spline
  endT: number;
  power: number;
}

export type SeasonId = 'spring' | 'summer' | 'fall' | 'winter';
export type SeasonMode = 'auto' | SeasonId;

export type TrackTheme =
  | 'meadow'
  | 'terrace'
  | 'skyline'
  | 'coastal'
  | 'autumn_forest'
  | 'glacier'
  | 'desert_mesa'
  | 'sakura';

export interface TrackDefinition {
  id: string;
  name: string;
  subtitle: string;
  difficulty: 'Chill' | 'Technical' | 'High-Speed' | 'Alpine';
  theme: TrackTheme;
  defaultSeason: SeasonId;
  hasWater?: 'ocean' | 'ice';
  totalLaps: number;
  roadWidth: number;
  checkpointCount: number;
  medalTimes: {
    author: number; // seconds
    gold: number;
    silver: number;
    bronze: number;
  };
  controlPoints: TrackControlPoint[];
  boostZones: TrackBoostZone[];
  /** Gap indices [startT, endT] where road surface drops away for a jump */
  jumpGaps?: Array<{ startT: number; endT: number }>;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface TrackSample {
  t: number;
  dist: number;
  pos: Vec3;
  tangent: Vec3;
  right: Vec3;
  normal: Vec3;
  width: number;
  bank: number;
  isBoost: boolean;
  isGap: boolean;
  isCheckpoint: boolean;
  checkpointIndex: number; // -1 if not a checkpoint, 0 = start/finish, 1..N = checkpoints
}

export interface SampledTrack {
  def: TrackDefinition;
  samples: TrackSample[];
  totalLength: number;
  checkpointSampleIndices: number[]; // index 0 is start/finish, 1..K are ordered checkpoints
}

export interface GhostFrame {
  time: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
}

export interface TrackRecord {
  bestTime: number | null;
  checkpointSplits: number[]; // cumulative time at each checkpoint
  ghost: GhostFrame[];
}

export interface InputState {
  throttle: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
}

export interface CarPhysicsState {
  pos: Vec3;
  vel: Vec3;
  yaw: number; // heading in radians (0 = +Z? Wait: let's standardize: forward = (sin(yaw), 0, cos(yaw)))
  pitch: number;
  roll: number;
  angularVel: number;
  steerAngle: number;
  speed: number; // signed forward speed m/s
  lateralSpeed: number;
  grounded: boolean;
  onRoad: boolean;
  onBoost: boolean;
  drifting: boolean;
  driftCharge: number; // 0..1
  boostTimer: number; // seconds remaining of boost surge
  airTime: number;
  wheelSpin: number;
  suspensionOffset: number;
  suspensionVel: number;
  /** Closest track sample index */
  closestSampleIdx: number;
  /** Last safe checkpoint index passed */
  currentCheckpoint: number;
  checkpointsPassed: number;
  currentLap: number;
  runTime: number;
  finished: boolean;
  lastCheckpointSplit: number | null;
  lastCheckpointDelta: number | null;
  wallHitImpulse: number; // 0..1 transient for hit feedback
  landingImpulse: number; // 0..1 transient for landing squash/audio
}

export interface HudSnapshot {
  speedKmh: number;
  runTime: number;
  bestTime: number | null;
  currentLap: number;
  totalLaps: number;
  checkpointsPassed: number;
  totalCheckpoints: number;
  driftCharge: number;
  isDrifting: boolean;
  isBoosting: boolean;
  grounded: boolean;
  splitDelta: number | null;
  splitTimestamp: number;
  carX: number;
  carZ: number;
  carYaw: number;
  ghostX: number | null;
  ghostZ: number | null;
}
