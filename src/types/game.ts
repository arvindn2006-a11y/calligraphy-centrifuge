export type GameState =
  | 'INTRO'
  | 'MENU'
  | 'LEVEL_SELECT'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'CREDITS'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export type OreType = 'light' | 'medium' | 'heavy' | 'rare';

export interface OreSpec {
  type: OreType;
  label: string;
  mass: number; // Higher mass requires stronger centrifugal force
  drag: number;
  radius: number;
  color: string;
  glowColor: string;
  points: number;
}

export interface OreParticle {
  id: number;
  type: OreType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  drag: number;
  centrifugeIndex: number;
  trail: Array<{ x: number; y: number }>;
  contaminated: boolean;
  collected: boolean;
  spawnTime: number;
}

export interface CollectorRing {
  id: string;
  centrifugeIndex: number;
  acceptedType: OreType;
  startAngle: number; // radians
  arcSpan: number; // radians
  angularSpeed: number; // rad/s for moving collectors
  innerRadius: number;
  outerRadius: number;
  pulse: number; // 0..1 animation
  collectedCount: number;
  targetCount: number;
}

export interface InkSpill {
  id: string;
  x: number;
  y: number;
  baseRadius: number;
  currentRadius: number;
  maxRadius: number;
  phase: number;
  cycleSpeed: number;
  active: boolean;
  warning: boolean;
  cleanedUntil: number;
  moveOrbit?: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    speed: number;
  };
}

export interface MechanicalBarrier {
  id: string;
  centrifugeIndex: number;
  angle: number;
  angularSpeed: number;
  innerRadius: number;
  outerRadius: number;
  thickness: number;
}

export interface CentrifugeUnit {
  index: number;
  x: number;
  y: number;
  drumRadius: number;
  outerRadius: number;
  angle: number;
  angularVelocity: number; // rad/s
  targetSpeed: number; // 0..100%
  direction: 1 | -1;
  instability: number; // 0..100
  isDashing: boolean;
  dashTimer: number;
  dashCooldown: number;
}

export interface VisualSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  difficulty: 'Easy' | 'Medium' | 'Medium-Hard' | 'Hard';
  description: string;
  timeLimit: number; // seconds, 0 = no strict fail timer (or generous)
  rotationBatteryMax: number;
  dashBatteryMax: number;
  rotationRegen: number;
  dashRegen: number;
  cleanupCharges: number;
  centrifuges: Array<{
    xRatio: number; // 0..1 of canvas width
    yRatio: number; // 0..1 of canvas height
    drumRadius: number;
    outerRadius: number;
    maxRpmSpeed: number;
  }>;
  collectors: Array<{
    centrifugeIndex: number;
    acceptedType: OreType;
    startAngle: number;
    arcSpan: number;
    angularSpeed: number;
    targetCount: number;
  }>;
  inkSpills: Array<{
    xRatio: number;
    yRatio: number;
    maxRadius: number;
    cycleSpeed: number;
    initialPhase: number;
    delaySeconds?: number;
    moveOrbit?: {
      rxRatio: number;
      ryRatio: number;
      speed: number;
    };
  }>;
  barriers?: Array<{
    centrifugeIndex: number;
    angle: number;
    angularSpeed: number;
    innerRadius: number;
    outerRadius: number;
  }>;
  orePool: Array<{ type: OreType; count: number }>;
  tutorialSteps?: string[];
  idealSpeedRange: [number, number]; // 0..100%
}

export interface LevelProgress {
  unlocked: boolean;
  completed: boolean;
  bestScore: number;
  stars: number;
}

export interface SaveData {
  levels: Record<number, LevelProgress>;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
}

export interface HudSnapshot {
  levelId: number;
  levelName: string;
  score: number;
  combo: number;
  timeRemaining: number;
  timeElapsed: number;
  rotationBattery: number;
  rotationBatteryMax: number;
  dashBattery: number;
  dashBatteryMax: number;
  speedPercent: number;
  direction: 1 | -1;
  instability: number;
  precisionMode: boolean;
  dashCooldown: number;
  cleanupCharges: number;
  collectedTotal: number;
  targetTotal: number;
  accuracy: number;
  tutorialHint: string | null;
  perfectRotation: boolean;
  collectorSummary: Array<{
    type: OreType;
    collected: number;
    target: number;
  }>;
}

export interface LevelResult {
  levelId: number;
  levelName: string;
  won: boolean;
  reason?: string;
  score: number;
  stars: number;
  accuracy: number;
  batteryRemaining: number;
  timeTaken: number;
  isNewBest: boolean;
  collectedSummary: Array<{
    type: OreType;
    collected: number;
    target: number;
  }>;
}
