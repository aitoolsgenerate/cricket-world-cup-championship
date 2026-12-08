import { soundEngine } from '../audio/soundEngine';
import { getBallStyle, getBatStyle } from '../data/customization';
import { StadiumVenue } from '../data/stadiums';
import {
  BallColorId,
  BatStyleId,
  BowlPace,
  BowlVariation,
  CameraAngle,
  Difficulty,
  MatchTime,
  ShotType,
  Team,
} from '../types/cricket';
import { BallOutcomeInput } from './matchLogic';

export type EnginePhase =
  | 'IDLE_READY'
  | 'BOWL_AIM'
  | 'BOWL_METER'
  | 'RUN_UP'
  | 'BALL_IN_FLIGHT'
  | 'BALL_OUTFIELD'
  | 'CELEBRATION';

export interface BannerEvent {
  title: string;
  subtitle: string;
  tone: 'gold' | 'emerald' | 'crimson' | 'slate';
}

export interface DeliverySetup {
  pace: BowlPace;
  variation: BowlVariation;
  targetX: number;
  targetY: number;
  accuracy: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface FielderEntity {
  id: number;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  z: number;
  stride: number;
  isKeeper?: boolean;
  celebrating: number;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  scale: number;
  depth: number;
  visible: boolean;
}

export interface EngineCallbacks {
  onPhaseChange: (phase: EnginePhase) => void;
  onBallOutcome: (outcome: BallOutcomeInput, timingQuality?: string) => void;
  onBanner: (banner: BannerEvent | null, outcome?: BallOutcomeInput) => void;
}

export interface EngineConfig {
  battingTeam: Team;
  bowlingTeam: Team;
  timeOfDay: MatchTime;
  cameraAngle: CameraAngle;
  difficulty: Difficulty;
  userIsBatting: boolean;
  isPractice: boolean;
  practicePace: BowlPace;
  batterHand: 'R' | 'L';
  bowlerPace: BowlPace;
  venue?: StadiumVenue;
  ballColor?: BallColorId;
  batStyle?: BatStyleId;
  strikerShirtName?: string;
  nonStrikerShirtName?: string;
  bowlerShirtName?: string;
  fielderShirtNames?: string[];
}

const BOUNDARY_RX = 62;
const BOUNDARY_RY = 64;
const FIELD_CENTER_Y = 10;

export class StadiumCricketEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private offscreenBg: HTMLCanvasElement | null = null;
  private bgCacheKey = '';

  private width = 800;
  private height = 500;
  private dpr = 1;

  private config: EngineConfig;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTime = 0;
  private paused = false;

  public phase: EnginePhase = 'IDLE_READY';
  private phaseTimer = 0;
  private hitstopTimer = 0;
  private shakeMagnitude = 0;

  // Camera state
  private camPos: Vec3 = { x: 1.55, y: 27.5, z: 6.2 };
  private camLook: Vec3 = { x: 0, y: 2.2, z: 0.9 };
  private camFovFactor = 1.65;

  // Delivery & Ball state
  private delivery: DeliverySetup = {
    pace: 'FAST',
    variation: 'STOCK',
    targetX: 0.28,
    targetY: 5.5,
    accuracy: 0.9,
  };
  private bowlMeterCursor = 0;
  private bowlMeterDir = 1;

  private ballPos: Vec3 = { x: 0.5, y: 20.5, z: 2.0 };
  private ballVel: Vec3 = { x: 0, y: 0, z: 0 };
  private ballTrail: Vec3[] = [];
  private ballBouncedOnPitch = false;
  private ballOutfieldBounced = false;
  private flightProgress = 0;
  private flightDuration = 0.56;
  private ballStartPos: Vec3 = { x: 0.5, y: 20.2, z: 2.05 };
  private bouncePos: Vec3 = { x: 0.25, y: 5.5, z: 0 };
  private arrivalPos: Vec3 = { x: 0.15, y: 0.4, z: 0.75 };

  // Boundary crossing marker so user clearly sees 4 vs 6 at rope
  private boundaryCrossing: {
    x: number;
    y: number;
    z: number;
    kind: 'FOUR' | 'SIX';
  } | null = null;

  // Shot & Batter animation + Running between wickets
  private bufferedShot: ShotType | null = null;
  private shotSwingProgress = 0;
  private activeShotType: ShotType | null = null;
  private shotResolvedThisBall = false;
  private pendingOutcome: BallOutcomeInput | null = null;
  private pendingTimingLabel = '';

  // Running between wickets state
  private runnersActive = false;
  private runProgress = 0; // 0..3+ laps across pitch
  private targetRunsVisual = 0;
  private strikerPosY = 0.8;
  private nonStrikerPosY = 18.6;

  // Stumps & Umpire signal state
  private stumpsBroken = false;
  private bailsOffset = 0;
  private umpireSignal: 'NONE' | 'SIX' | 'FOUR' | 'OUT' | 'WIDE' = 'NONE';

  // Bowler run-up
  private bowlerY = 27.0;
  private bowlerStride = 0;

  // Fielders & Crowd
  private fielders: FielderEntity[] = [];
  private particles: Particle[] = [];
  private crowdFlash = 0;
  private boundaryFlash = 0;
  private elapsedTotal = 0;

  private crowdSeats: Array<{
    angle: number;
    tier: number;
    shirtColor: string;
    hasFlag: boolean;
    flagColor: string;
    phase: number;
  }> = [];

  constructor(
    canvas: HTMLCanvasElement,
    config: EngineConfig,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D rendering context');
    }
    this.ctx = context;
    this.config = config;
    this.callbacks = callbacks;

    this.initCrowdSeats();
    this.resetFielders();
    this.resize(canvas.clientWidth || 800, canvas.clientHeight || 500);
    this.snapCameraToSetup();
  }

  private initCrowdSeats(): void {
    const colors = [
      this.config.battingTeam.primaryColor,
      this.config.battingTeam.secondaryColor,
      this.config.bowlingTeam.primaryColor,
      this.config.bowlingTeam.secondaryColor,
      '#F8FAFC',
      '#F59E0B',
      '#38BDF8',
    ];
    this.crowdSeats = [];
    // Two visible tiers of seated spectators encircling the stadium
    for (let tier = 0; tier < 2; tier++) {
      const count = tier === 0 ? 115 : 135;
      for (let i = 0; i < count; i++) {
        this.crowdSeats.push({
          angle: (i / count) * Math.PI * 2 + (tier * 0.025),
          tier,
          shirtColor: colors[(i + tier * 3) % colors.length],
          hasFlag: i % 7 === 0,
          flagColor: i % 2 === 0 ? this.config.battingTeam.secondaryColor : this.config.bowlingTeam.secondaryColor,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  private resetFielders(): void {
    const positions: Array<{ x: number; y: number; isKeeper?: boolean }> = [
      { x: 0.1, y: -3.2, isKeeper: true },
      { x: 2.6, y: -2.5 },
      { x: 23, y: 12 },
      { x: 17, y: 27 },
      { x: -16, y: 28 },
      { x: -26, y: 8 },
      { x: -40, y: 23 },
      { x: 39, y: 25 },
      { x: -22, y: -25 },
      { x: 25, y: -23 },
    ];
    this.fielders = positions.map((pos, idx) => ({
      id: idx,
      baseX: pos.x,
      baseY: pos.y,
      x: pos.x,
      y: pos.y,
      z: 0,
      stride: 0,
      isKeeper: pos.isKeeper,
      celebrating: 0,
    }));
  }

  public updateConfig(partial: Partial<EngineConfig>): void {
    const timeChanged =
      partial.timeOfDay && partial.timeOfDay !== this.config.timeOfDay;
    const venueChanged =
      partial.venue && partial.venue.id !== this.config.venue?.id;
    const teamsChanged =
      (partial.battingTeam && partial.battingTeam.id !== this.config.battingTeam.id) ||
      (partial.bowlingTeam && partial.bowlingTeam.id !== this.config.bowlingTeam.id);

    this.config = { ...this.config, ...partial };
    if (timeChanged || venueChanged) {
      this.bgCacheKey = '';
    }
    if (teamsChanged) {
      this.initCrowdSeats();
    }
  }

  public resize(clientW: number, clientH: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(300, clientW);
    this.height = Math.max(260, clientH);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.bgCacheKey = '';
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.paused) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  private setPhase(next: EnginePhase): void {
    this.phase = next;
    this.phaseTimer = 0;
    this.callbacks.onPhaseChange(next);
  }

  public prepareNextBall(): void {
    this.stumpsBroken = false;
    this.bailsOffset = 0;
    this.umpireSignal = 'NONE';
    this.boundaryCrossing = null;
    this.ballTrail = [];
    this.shotSwingProgress = 0;
    this.activeShotType = null;
    this.bufferedShot = null;
    this.shotResolvedThisBall = false;
    this.pendingOutcome = null;
    this.ballBouncedOnPitch = false;
    this.ballOutfieldBounced = false;
    this.runnersActive = false;
    this.runProgress = 0;
    this.targetRunsVisual = 0;
    this.strikerPosY = 0.8;
    this.nonStrikerPosY = 18.6;
    this.bowlerY = 27.0;
    this.resetFielders();
    this.callbacks.onBanner(null);

    if (this.config.userIsBatting) {
      this.generateAIDelivery();
      this.setPhase('IDLE_READY');
    } else {
      this.delivery = {
        ...this.delivery,
        pace: this.config.bowlerPace,
      };
      this.setPhase('BOWL_AIM');
    }
  }

  private generateAIDelivery(): void {
    const pace = this.config.isPractice
      ? this.config.practicePace
      : this.config.bowlerPace;
    const variations: BowlVariation[] =
      pace === 'SPIN'
        ? ['STOCK', 'GOOGLY']
        : ['STOCK', 'SWING', 'YORKER', 'BOUNCER'];
    const variation = variations[Math.floor(Math.random() * variations.length)];

    let targetX = (Math.random() - 0.45) * 1.1;
    let targetY = 4.2 + Math.random() * 4.5;

    if (variation === 'YORKER') targetY = 1.4 + Math.random() * 1.1;
    if (variation === 'BOUNCER') targetY = 8.4 + Math.random() * 1.8;

    if (this.config.difficulty === 'beginner') {
      targetX *= 0.65;
      if (variation === 'BOUNCER') targetY = 7.4;
    }

    this.delivery = {
      pace,
      variation,
      targetX,
      targetY,
      accuracy: 0.85,
    };
  }

  public setBowlingAim(targetX: number, targetY: number, pace: BowlPace, variation: BowlVariation): void {
    this.delivery = {
      ...this.delivery,
      pace,
      variation,
      targetX: Math.max(-1.35, Math.min(1.35, targetX)),
      targetY: Math.max(0.8, Math.min(10.8, targetY)),
    };
  }

  public handleCanvasPointerAim(clientX: number, clientY: number): void {
    if (this.phase !== 'BOWL_AIM' || this.config.userIsBatting) return;
    const rect = this.canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;

    const tx = (nx - 0.5) * 3.2;
    const ty =
      this.config.cameraAngle === 'bowler'
        ? 1.0 + (0.68 - ny) * 18
        : 1.0 + (ny - 0.35) * 16;

    this.setBowlingAim(tx, ty, this.delivery.pace, this.delivery.variation);
  }

  public triggerBowlingAction(): void {
    if (this.config.userIsBatting) return;
    if (this.phase === 'BOWL_AIM') {
      this.bowlMeterCursor = 0.08;
      this.bowlMeterDir = 1;
      this.setPhase('BOWL_METER');
      return;
    }
    if (this.phase === 'BOWL_METER') {
      const distFromCenter = Math.abs(this.bowlMeterCursor - 0.5);
      const accuracy = Math.max(0, 1 - distFromCenter * 2.2);
      this.delivery.accuracy = accuracy;
      this.beginRunUp();
    }
  }

  public beginRunUp(): void {
    this.bowlerY = 27.0;
    this.ballPos = { x: 0.55, y: this.bowlerY, z: 1.55 };
    this.setPhase('RUN_UP');
  }

  public triggerBatShot(shot: ShotType): void {
    if (!this.config.userIsBatting) return;
    if (this.shotResolvedThisBall) return;

    if (this.phase === 'RUN_UP') {
      this.bufferedShot = shot;
      return;
    }

    if (this.phase === 'BALL_IN_FLIGHT') {
      if (this.flightProgress < 0.45) {
        this.bufferedShot = shot;
      } else {
        this.executeBatSwing(shot);
      }
    }
  }

  private executeBatSwing(shot: ShotType): void {
    if (this.shotResolvedThisBall) return;
    this.activeShotType = shot;
    this.shotSwingProgress = 0.01;
    this.bufferedShot = null;

    const ideal = 0.96;
    const delta = this.flightProgress - ideal;
    this.resolveBatterContact(shot, delta);
  }

  private resolveBatterContact(shot: ShotType, timingDelta: number): void {
    this.shotResolvedThisBall = true;

    const diffScale =
      this.config.difficulty === 'beginner'
        ? 1.25
        : this.config.difficulty === 'pro'
        ? 1.0
        : 0.82;

    const absD = Math.abs(timingDelta);
    const perfectThreshold = 0.11 * diffScale;
    const goodThreshold = 0.23 * diffScale;
    const edgeThreshold = 0.36 * diffScale;

    const line = this.delivery.targetX;
    const length = this.delivery.targetY;
    const handFlip = this.config.batterHand === 'L' ? -1 : 1;
    const offSide = line * handFlip;

    let matchupScore = 0.72;
    if (shot === 'DEFEND') matchupScore = 0.95;
    if (shot === 'DRIVE' && length < 6.4) matchupScore = 0.96;
    if (shot === 'LOFT' && length < 7.2) matchupScore = 0.92;
    if (shot === 'CUT' && offSide > 0.1 && length > 4.6) matchupScore = 0.97;
    if (shot === 'PULL' && length > 5.8) matchupScore = 0.97;

    if (absD > edgeThreshold) {
      this.pendingTimingLabel = timingDelta < 0 ? 'TOO EARLY' : 'TOO LATE';
      return;
    }

    const isSweet = absD <= perfectThreshold && matchupScore > 0.84;
    const isGood = absD <= goodThreshold;

    let contactKind: 'sweet' | 'good' | 'edge' | 'block' = 'good';
    if (shot === 'DEFEND') contactKind = 'block';
    else if (isSweet) contactKind = 'sweet';
    else if (isGood) contactKind = 'good';
    else contactKind = 'edge';

    this.pendingTimingLabel = isSweet
      ? 'PERFECT TIMING'
      : isGood
      ? timingDelta < 0
        ? 'SLIGHTLY EARLY'
        : 'GOOD TIMING'
      : 'OUTSIDE EDGE';

    soundEngine.playBatHit(contactKind);

    let baseAngle = 0;
    if (shot === 'DRIVE') baseAngle = 0.32 * handFlip;
    else if (shot === 'LOFT') baseAngle = 0.18 * handFlip;
    else if (shot === 'CUT') baseAngle = 1.28 * handFlip;
    else if (shot === 'PULL') baseAngle = -1.25 * handFlip;
    else if (shot === 'DEFEND') baseAngle = 0.25 * handFlip;

    baseAngle += timingDelta * 1.1 * handFlip;

    let speed = 26;
    let launchZ = 3.2;

    if (shot === 'DEFEND') {
      speed = isSweet ? 10.5 : 5.5;
      launchZ = 1.2;
    } else if (shot === 'LOFT') {
      speed = isSweet ? 33.5 : isGood ? 25.5 : 16.5;
      launchZ = isSweet ? 18.5 : isGood ? 16.0 : 12.5;
    } else if (shot === 'DRIVE' || shot === 'CUT' || shot === 'PULL') {
      speed = isSweet ? 32.0 : isGood ? 23.5 : 14.5;
      launchZ = isSweet ? 4.2 : isGood ? 6.5 : 9.5;
    }

    if (contactKind === 'edge') {
      baseAngle = (Math.random() > 0.5 ? 2.65 : -2.65) * handFlip;
      speed = 16 + Math.random() * 6;
      launchZ = 7.5 + Math.random() * 4;
    }

    if (isSweet && shot === 'LOFT') {
      this.hitstopTimer = 0.045;
      this.shakeMagnitude = 7;
    } else if (isSweet) {
      this.hitstopTimer = 0.025;
      this.shakeMagnitude = 3.5;
    }

    this.ballVel = {
      x: Math.sin(baseAngle) * speed,
      y: Math.cos(baseAngle) * speed,
      z: launchZ,
    };

    // Start runners sprinting for medium/safe drives or outfield shots
    if (shot !== 'DEFEND' || isSweet) {
      this.runnersActive = true;
      this.runProgress = 0;
      this.targetRunsVisual = shot === 'LOFT' && isSweet ? 0 : 1;
    }

    this.ballPos = { x: this.arrivalPos.x, y: 0.65, z: Math.max(0.45, this.arrivalPos.z) };
    this.ballOutfieldBounced = false;
    this.ballTrail = [{ ...this.ballPos }];
    this.setPhase('BALL_OUTFIELD');
  }

  private resolveAIBatterShot(): void {
    const diff = this.config.difficulty;
    const acc = this.delivery.accuracy;
    const isYorker = this.delivery.targetY < 2.4;
    const isGoodLine = Math.abs(this.delivery.targetX) < 0.36;

    const bowledChance =
      (isYorker && isGoodLine ? 0.24 : isGoodLine ? 0.11 : 0.04) *
      (0.55 + acc * 0.7) *
      (diff === 'beginner' ? 1.25 : diff === 'pro' ? 1.0 : 0.82);

    if (Math.random() < bowledChance) {
      this.pendingTimingLabel = 'BEATEN!';
      return;
    }

    const shots: ShotType[] = ['DEFEND', 'DRIVE', 'LOFT', 'CUT', 'PULL'];
    let chosen: ShotType = 'DRIVE';
    if (this.delivery.targetY > 6.6) chosen = Math.random() > 0.45 ? 'PULL' : 'CUT';
    else if (this.delivery.targetY < 3.0) chosen = Math.random() > 0.3 ? 'DEFEND' : 'DRIVE';
    else chosen = shots[Math.floor(Math.random() * shots.length)];

    const errorScale = (acc - 0.35) * 0.22;
    const aiDelta = (Math.random() - 0.5) * (0.28 + errorScale);
    this.resolveBatterContact(chosen, aiDelta);
  }

  private update(dt: number): void {
    this.elapsedTotal += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.shakeMagnitude > 0.1) {
      this.shakeMagnitude *= Math.pow(0.03, dt);
    } else {
      this.shakeMagnitude = 0;
    }

    if (this.crowdFlash > 0) this.crowdFlash = Math.max(0, this.crowdFlash - dt * 0.55);
    if (this.boundaryFlash > 0) this.boundaryFlash = Math.max(0, this.boundaryFlash - dt * 1.1);

    this.updateParticles(dt);

    if (this.shotSwingProgress > 0 && this.shotSwingProgress < 1) {
      this.shotSwingProgress = Math.min(1, this.shotSwingProgress + dt * 4.4);
    }

    // Update running between wickets smoothly
    if (this.runnersActive) {
      const targetLaps = Math.max(1, this.targetRunsVisual);
      if (this.runProgress < targetLaps) {
        this.runProgress = Math.min(targetLaps, this.runProgress + dt * 1.45);
      }
      const lapIdx = Math.floor(this.runProgress);
      const frac = this.runProgress - lapIdx;
      const forward = lapIdx % 2 === 0;
      const t = forward ? frac : 1 - frac;
      this.strikerPosY = 0.8 + t * 17.8;
      this.nonStrikerPosY = 18.6 - t * 17.8;
    }

    this.phaseTimer += dt;

    if (this.phase === 'IDLE_READY') {
      this.updateCamera(dt, 'setup');
      if (this.phaseTimer >= 0.65) {
        this.beginRunUp();
      }
    } else if (this.phase === 'BOWL_AIM') {
      this.updateCamera(dt, 'setup');
    } else if (this.phase === 'BOWL_METER') {
      this.updateCamera(dt, 'setup');
      const speed = this.config.difficulty === 'world_class' ? 1.75 : 1.35;
      this.bowlMeterCursor += this.bowlMeterDir * speed * dt;
      if (this.bowlMeterCursor >= 1) {
        this.bowlMeterCursor = 1;
        this.bowlMeterDir = -1;
      } else if (this.bowlMeterCursor <= 0) {
        this.bowlMeterCursor = 0;
        this.bowlMeterDir = 1;
      }
    } else if (this.phase === 'RUN_UP') {
      this.updateCamera(dt, 'delivery');
      const runDur = 0.85;
      const t = Math.min(1, this.phaseTimer / runDur);
      this.bowlerY = 27.0 - t * 6.8;
      this.bowlerStride += dt * 14;
      this.ballPos = {
        x: 0.52,
        y: this.bowlerY,
        z: 1.45 + Math.sin(t * Math.PI) * 0.65,
      };
      if (t >= 1) {
        this.launchDelivery();
      }
    } else if (this.phase === 'BALL_IN_FLIGHT') {
      this.updateCamera(dt, 'delivery');
      this.updateBallInFlight(dt);
    } else if (this.phase === 'BALL_OUTFIELD') {
      this.updateCamera(dt, 'outfield');
      this.updateOutfieldBall(dt);
    } else if (this.phase === 'CELEBRATION') {
      this.updateCamera(dt, 'outfield');
      if (this.stumpsBroken) {
        this.bailsOffset = Math.min(2.2, this.bailsOffset + dt * 6);
      }
      // Allow extra time when running 2 or 3 runs so player sees the full sprint!
      const celebDur = this.targetRunsVisual >= 2 ? 1.95 : 1.65;
      if (this.phaseTimer >= celebDur && this.pendingOutcome) {
        const out = this.pendingOutcome;
        const tLabel = this.pendingTimingLabel;
        this.pendingOutcome = null;
        this.callbacks.onBallOutcome(out, tLabel);
      }
    }
  }

  private launchDelivery(): void {
    const pace = this.delivery.pace;
    const diffMul =
      this.config.difficulty === 'beginner'
        ? 1.15
        : this.config.difficulty === 'pro'
        ? 1.0
        : 0.88;

    this.flightDuration =
      (pace === 'FAST' ? 0.52 : pace === 'MEDIUM' ? 0.6 : 0.68) * diffMul;

    const missDrift = (1 - this.delivery.accuracy) * (Math.random() - 0.5) * 0.9;
    const bounceX = this.delivery.targetX + missDrift;
    const bounceY = this.delivery.targetY;

    let swingTurn = 0;
    if (this.delivery.variation === 'SWING') swingTurn = 0.24 * (Math.random() > 0.5 ? 1 : -1);
    if (this.delivery.variation === 'GOOGLY') swingTurn = -0.34;
    else if (pace === 'SPIN') swingTurn = 0.28;

    const arrivalZ =
      bounceY > 7.5 ? 1.18 : bounceY < 2.5 ? 0.22 : 0.68;

    this.ballStartPos = { x: 0.52, y: 20.1, z: 2.05 };
    this.bouncePos = { x: bounceX, y: bounceY, z: 0.08 };
    this.arrivalPos = {
      x: bounceX + swingTurn,
      y: 0.2,
      z: arrivalZ,
    };

    this.flightProgress = 0;
    this.ballBouncedOnPitch = false;
    this.ballTrail = [{ ...this.ballStartPos }];
    this.setPhase('BALL_IN_FLIGHT');
  }

  private updateBallInFlight(dt: number): void {
    this.flightProgress += dt / this.flightDuration;

    if (this.bufferedShot && this.flightProgress >= 0.86) {
      const s = this.bufferedShot;
      this.bufferedShot = null;
      this.executeBatSwing(s);
      return;
    }

    if (!this.config.userIsBatting && !this.shotResolvedThisBall && this.flightProgress >= 0.93) {
      this.resolveAIBatterShot();
      if (this.phase !== 'BALL_IN_FLIGHT') return;
    }

    const totalY = this.ballStartPos.y - this.arrivalPos.y;
    const bounceFrac = Math.max(
      0.25,
      Math.min(0.88, (this.ballStartPos.y - this.bouncePos.y) / totalY)
    );

    if (this.flightProgress <= bounceFrac) {
      const u = this.flightProgress / bounceFrac;
      this.ballPos.x = this.ballStartPos.x + (this.bouncePos.x - this.ballStartPos.x) * u;
      this.ballPos.y = this.ballStartPos.y + (this.bouncePos.y - this.ballStartPos.y) * u;
      this.ballPos.z = this.ballStartPos.z * (1 - u * u) + this.bouncePos.z * u;
    } else {
      if (!this.ballBouncedOnPitch) {
        this.ballBouncedOnPitch = true;
        soundEngine.playBounce();
      }
      const u = Math.min(1.15, (this.flightProgress - bounceFrac) / (1 - bounceFrac));
      this.ballPos.x = this.bouncePos.x + (this.arrivalPos.x - this.bouncePos.x) * u;
      this.ballPos.y = this.bouncePos.y + (this.arrivalPos.y - this.bouncePos.y) * u;
      this.ballPos.z = Math.max(0.08, Math.sin(Math.min(1, u) * Math.PI * 0.65) * this.arrivalPos.z + 0.08);
    }

    this.ballTrail.push({ ...this.ballPos });
    if (this.ballTrail.length > 16) this.ballTrail.shift();

    if (this.flightProgress >= 1.06) {
      const isWide = Math.abs(this.arrivalPos.x) > 0.85;
      const hitsStumps =
        Math.abs(this.arrivalPos.x) <= 0.24 && this.arrivalPos.z <= 0.78;

      if (isWide) {
        this.finishBallCelebration(
          {
            runs: 0,
            isWicket: false,
            isWide: true,
            commentary: 'Wide down the channel — 1 extra added.',
          },
          { title: 'WIDE BALL', subtitle: '+1 Extra', tone: 'slate' }
        );
      } else if (hitsStumps) {
        this.stumpsBroken = true;
        this.shakeMagnitude = 9;
        this.crowdFlash = 1;
        soundEngine.playWicket();
        soundEngine.playCrowdCheer(true);
        this.spawnBurst(0, 0, 0.5, '#F59E0B', 26);
        this.finishBallCelebration(
          {
            runs: 0,
            isWicket: true,
            dismissalType: 'BOWLED',
            commentary: 'TIMBER! Clean bowled — the bails fly!',
          },
          { title: 'BOWLED! OUT!', subtitle: 'Clean through the gate', tone: 'crimson' }
        );
      } else {
        this.finishBallCelebration(
          {
            runs: 0,
            isWicket: false,
            commentary: 'Well left through to the wicketkeeper. Dot ball.',
          },
          { title: 'DOT BALL', subtitle: this.pendingTimingLabel || 'No run', tone: 'slate' }
        );
      }
    }
  }

  private updateOutfieldBall(dt: number): void {
    this.ballVel.z -= 11.5 * dt;
    this.ballPos.x += this.ballVel.x * dt;
    this.ballPos.y += this.ballVel.y * dt;
    this.ballPos.z += this.ballVel.z * dt;

    if (this.ballPos.z <= 0.08) {
      this.ballPos.z = 0.08;
      if (!this.ballOutfieldBounced && Math.abs(this.ballVel.z) > 2.2) {
        soundEngine.playBounce();
      }
      this.ballOutfieldBounced = true;
      this.ballVel.z = Math.abs(this.ballVel.z) * 0.44;
      this.ballVel.x *= 0.82;
      this.ballVel.y *= 0.82;
      if (this.ballVel.z < 0.7) this.ballVel.z = 0;
    }

    if (this.ballOutfieldBounced && this.ballPos.z <= 0.14) {
      const friction = Math.pow(0.48, dt);
      this.ballVel.x *= friction;
      this.ballVel.y *= friction;
    }

    this.ballTrail.push({ ...this.ballPos });
    if (this.ballTrail.length > 22) this.ballTrail.shift();

    let nearestDist = Infinity;
    let nearestFielder: FielderEntity | null = null;
    for (const f of this.fielders) {
      const dx = this.ballPos.x - f.x;
      const dy = this.ballPos.y - f.y;
      const dist = Math.hypot(dx, dy);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestFielder = f;
      }

      if (dist > 0.3 && !f.isKeeper) {
        const speed = dist < 14 ? 7.8 : 6.4;
        f.x += (dx / dist) * speed * dt;
        f.y += (dy / dist) * speed * dt;
        f.stride += dt * 13;
      }
    }

    // Catch check while airborne
    if (
      !this.ballOutfieldBounced &&
      nearestFielder &&
      nearestDist < 1.9 &&
      this.ballPos.z < 2.2 &&
      this.phaseTimer > 0.32
    ) {
      nearestFielder.celebrating = 1;
      this.runnersActive = false;
      this.crowdFlash = 1;
      soundEngine.playCrowdCheer(true);
      this.spawnBurst(this.ballPos.x, this.ballPos.y, 1.2, '#EF4444', 24);
      this.finishBallCelebration(
        {
          runs: 0,
          isWicket: true,
          dismissalType: 'CAUGHT',
          commentary: 'OUT! Caught cleanly in the outfield!',
        },
        { title: 'OUT! CAUGHT!', subtitle: 'Fielder holds on', tone: 'crimson' }
      );
      return;
    }

    // Boundary Rope Crossing Check
    const normBoundary =
      (this.ballPos.x / BOUNDARY_RX) ** 2 +
      ((this.ballPos.y - FIELD_CENTER_Y) / BOUNDARY_RY) ** 2;

    if (normBoundary >= 1.0) {
      this.runnersActive = false;
      if (!this.ballOutfieldBounced) {
        this.crowdFlash = 1.2;
        this.boundaryFlash = 1.2;
        this.boundaryCrossing = {
          x: this.ballPos.x,
          y: this.ballPos.y,
          z: Math.max(0.5, this.ballPos.z),
          kind: 'SIX',
        };
        soundEngine.playCrowdCheer(true);
        this.spawnBurst(this.ballPos.x, this.ballPos.y, Math.max(2, this.ballPos.z), '#F59E0B', 38);
        this.finishBallCelebration(
          {
            runs: 6,
            isWicket: false,
            isSix: true,
            commentary: 'MAXIMUM SIX! Flew straight over the boundary rope!',
          },
          { title: 'SIX! 6 RUNS', subtitle: 'Cleared the boundary rope', tone: 'gold' }
        );
      } else {
        this.crowdFlash = 1.0;
        this.boundaryFlash = 1.0;
        this.boundaryCrossing = {
          x: this.ballPos.x,
          y: this.ballPos.y,
          z: 0.2,
          kind: 'FOUR',
        };
        soundEngine.playCrowdCheer(true);
        this.spawnBurst(this.ballPos.x, this.ballPos.y, 0.8, '#10B981', 28);
        this.finishBallCelebration(
          {
            runs: 4,
            isWicket: false,
            isFour: true,
            commentary: 'FOUR RUNS! Raced across the turf over the boundary!',
          },
          { title: 'FOUR! 4 RUNS', subtitle: 'Bounced inside · Crossed rope', tone: 'emerald' }
        );
      }
      return;
    }

    // Fielder intercepts rolling ball or ball stops
    const groundSpeed = Math.hypot(this.ballVel.x, this.ballVel.y);
    const intercepted =
      this.ballOutfieldBounced && nearestFielder && nearestDist < 1.35 && this.phaseTimer > 0.4;

    if (intercepted || (groundSpeed < 1.1 && this.phaseTimer > 0.65) || this.phaseTimer > 3.6) {
      const distFromCrease = Math.hypot(this.ballPos.x, this.ballPos.y);

      // Tight throw run-out chance when batters push on a fast infield intercept
      if (
        intercepted &&
        !this.config.isPractice &&
        distFromCrease > 14 &&
        distFromCrease < 29 &&
        this.phaseTimer < 1.05 &&
        Math.random() < 0.14
      ) {
        this.runnersActive = false;
        this.stumpsBroken = true;
        this.shakeMagnitude = 7;
        this.crowdFlash = 1.0;
        soundEngine.playWicket();
        soundEngine.playCrowdCheer(true);
        this.spawnBurst(0, 0, 0.5, '#EF4444', 24);
        this.finishBallCelebration(
          {
            runs: 0,
            isWicket: true,
            dismissalType: 'RUN OUT',
            commentary: 'RUN OUT! Bullet throw from the fielder breaks the stumps!',
          },
          { title: 'RUN OUT! OUT!', subtitle: 'Direct hit at the stumps', tone: 'crimson' }
        );
        return;
      }

      let runs = 0;
      if (distFromCrease > 40) runs = 3;
      else if (distFromCrease > 22) runs = 2;
      else if (distFromCrease > 7.5) runs = 1;

      if (runs > 0) {
        this.runnersActive = true;
        this.targetRunsVisual = runs;
      } else {
        this.runnersActive = false;
      }

      if (runs >= 2) soundEngine.playCrowdCheer(false);

      const subtitleMap: Record<number, string> = {
        0: 'Fielded cleanly · Dot ball',
        1: 'Batters cross for 1 run',
        2: 'Fast running · 2 runs',
        3: 'Great placement · 3 runs',
      };

      this.finishBallCelebration(
        {
          runs,
          isWicket: false,
          commentary:
            runs === 0
              ? 'Crisp stop inside the ring — no run.'
              : `Ran ${runs} run${runs > 1 ? 's' : ''} between the wickets!`,
        },
        {
          title: runs === 0 ? 'NO RUN' : `${runs} RUN${runs > 1 ? 'S' : ''}`,
          subtitle: subtitleMap[runs],
          tone: runs > 0 ? 'emerald' : 'slate',
        }
      );
    }
  }

  private finishBallCelebration(outcome: BallOutcomeInput, banner: BannerEvent): void {
    if (outcome.isWicket) this.umpireSignal = 'OUT';
    else if (outcome.isSix) this.umpireSignal = 'SIX';
    else if (outcome.isFour) this.umpireSignal = 'FOUR';
    else if (outcome.isWide) this.umpireSignal = 'WIDE';
    else this.umpireSignal = 'NONE';
    this.pendingOutcome = outcome;
    this.callbacks.onBanner(banner, outcome);
    this.setPhase('CELEBRATION');
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 9;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 4 + Math.random() * 8,
        color,
        size: 3.5 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vz -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
    }
  }

  private getTargetCamera(mode: 'setup' | 'delivery' | 'outfield'): {
    pos: Vec3;
    look: Vec3;
    fov: number;
  } {
    if (this.config.cameraAngle === 'batter') {
      if (mode === 'outfield') {
        return {
          pos: { x: this.ballPos.x * 0.14, y: -24, z: 16.5 },
          look: { x: this.ballPos.x * 0.35, y: Math.max(7, this.ballPos.y * 0.42), z: 0.6 },
          fov: 1.05,
        };
      }
      return {
        pos: { x: -1.1, y: -8.2, z: 3.5 },
        look: { x: 0, y: 12.5, z: 1.05 },
        fov: 1.58,
      };
    }

    if (mode === 'outfield') {
      return {
        pos: { x: this.ballPos.x * 0.14, y: 44, z: 20.5 },
        look: { x: this.ballPos.x * 0.35, y: this.ballPos.y * 0.45, z: 0.5 },
        fov: 1.04,
      };
    }
    // Closer, zoomed-in broadcast lens so all players appear larger & crisper!
    return {
      pos: { x: 1.5, y: 27.6, z: 6.2 },
      look: { x: 0, y: 2.2, z: 0.9 },
      fov: 1.66,
    };
  }

  private snapCameraToSetup(): void {
    const t = this.getTargetCamera('setup');
    this.camPos = { ...t.pos };
    this.camLook = { ...t.look };
    this.camFovFactor = t.fov;
  }

  private updateCamera(dt: number, mode: 'setup' | 'delivery' | 'outfield'): void {
    const target = this.getTargetCamera(mode);
    const rate = Math.min(1, dt * (mode === 'outfield' ? 4.2 : 5.5));
    this.camPos.x += (target.pos.x - this.camPos.x) * rate;
    this.camPos.y += (target.pos.y - this.camPos.y) * rate;
    this.camPos.z += (target.pos.z - this.camPos.z) * rate;
    this.camLook.x += (target.look.x - this.camLook.x) * rate;
    this.camLook.y += (target.look.y - this.camLook.y) * rate;
    this.camLook.z += (target.look.z - this.camLook.z) * rate;
    this.camFovFactor += (target.fov - this.camFovFactor) * rate;
  }

  private project(wx: number, wy: number, wz: number): ProjectedPoint {
    const fx = this.camLook.x - this.camPos.x;
    const fy = this.camLook.y - this.camPos.y;
    const fz = this.camLook.z - this.camPos.z;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    const Fx = fx / fLen;
    const Fy = fy / fLen;
    const Fz = fz / fLen;

    const rLen = Math.hypot(Fy, -Fx) || 1;
    const Rx = Fy / rLen;
    const Ry = -Fx / rLen;
    const Rz = 0;

    const Ux = Ry * Fz - Rz * Fy;
    const Uy = Rz * Fx - Rx * Fz;
    const Uz = Rx * Fy - Ry * Fx;

    const dx = wx - this.camPos.x;
    const dy = wy - this.camPos.y;
    const dz = wz - this.camPos.z;

    const cx = dx * Rx + dy * Ry + dz * Rz;
    const cy = dx * Ux + dy * Uy + dz * Uz;
    const cz = dx * Fx + dy * Fy + dz * Fz;

    if (cz <= 0.6) {
      return { sx: 0, sy: 0, scale: 0, depth: cz, visible: false };
    }

    const focal = Math.min(this.width * 1.12, this.height * 0.92) * this.camFovFactor;
    const shakeX = this.shakeMagnitude > 0 ? (Math.random() - 0.5) * this.shakeMagnitude : 0;
    const shakeY = this.shakeMagnitude > 0 ? (Math.random() - 0.5) * this.shakeMagnitude : 0;

    return {
      sx: this.width * 0.5 + (cx / cz) * focal + shakeX,
      sy: this.height * 0.54 - (cy / cz) * focal + shakeY,
      scale: focal / cz,
      depth: cz,
      visible: true,
    };
  }

  private ensureStaticBackground(): void {
    const venue = this.config.venue;
    const key = `${this.width}x${this.height}_${this.config.timeOfDay}_${venue?.id ?? 'default'}`;
    if (this.offscreenBg && this.bgCacheKey === key) return;

    const bg = document.createElement('canvas');
    bg.width = Math.floor(this.width * this.dpr);
    bg.height = Math.floor(this.height * this.dpr);
    const bctx = bg.getContext('2d');
    if (!bctx) return;

    bctx.scale(this.dpr, this.dpr);
    const isNight = this.config.timeOfDay === 'night';

    const skyGrad = bctx.createLinearGradient(0, 0, 0, this.height * 0.45);
    if (isNight) {
      skyGrad.addColorStop(0, venue?.skyTopNight ?? '#040914');
      skyGrad.addColorStop(1, venue?.skyBottomNight ?? '#172554');
    } else {
      skyGrad.addColorStop(0, venue?.skyTopDay ?? '#1D4ED8');
      skyGrad.addColorStop(1, venue?.skyBottomDay ?? '#93C5FD');
    }
    bctx.fillStyle = skyGrad;
    bctx.fillRect(0, 0, this.width, this.height);

    const turfGrad = bctx.createLinearGradient(0, this.height * 0.28, 0, this.height);
    if (isNight) {
      turfGrad.addColorStop(0, venue?.turfNightA ?? '#0E4F33');
      turfGrad.addColorStop(1, '#062115');
    } else {
      turfGrad.addColorStop(0, venue?.turfDayA ?? '#16A34A');
      turfGrad.addColorStop(1, '#14532D');
    }
    bctx.fillStyle = turfGrad;
    bctx.fillRect(0, this.height * 0.24, this.width, this.height * 0.76);

    const towers = [0.14, 0.34, 0.66, 0.86];
    towers.forEach((txRatio) => {
      const tx = this.width * txRatio;
      const topY = this.height * 0.08;
      const baseY = this.height * 0.25;

      bctx.strokeStyle = isNight ? '#334155' : '#475569';
      bctx.lineWidth = 4;
      bctx.beginPath();
      bctx.moveTo(tx, baseY);
      bctx.lineTo(tx, topY);
      bctx.stroke();

      bctx.fillStyle = isNight ? '#F8FAFC' : '#CBD5E1';
      bctx.fillRect(tx - 16, topY - 6, 32, 10);

      if (isNight) {
        const glow = bctx.createRadialGradient(tx, topY, 2, tx, topY, 76);
        glow.addColorStop(0, 'rgba(255, 250, 220, 0.9)');
        glow.addColorStop(0.35, 'rgba(253, 230, 138, 0.24)');
        glow.addColorStop(1, 'rgba(253, 230, 138, 0)');
        bctx.fillStyle = glow;
        bctx.beginPath();
        bctx.arc(tx, topY, 76, 0, Math.PI * 2);
        bctx.fill();
      }
    });

    this.offscreenBg = bg;
    this.bgCacheKey = key;
  }

  private render(): void {
    this.ensureStaticBackground();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.offscreenBg) {
      ctx.drawImage(this.offscreenBg, 0, 0, this.width, this.height);
    }

    this.drawStadiumOvalAndPitch(ctx);
    this.drawPitchTargetMarker(ctx);
    this.drawWorldEntities(ctx);

    if (this.config.timeOfDay === 'night') {
      this.drawNightMist(ctx);
    }

    this.drawParticles(ctx);
    this.drawActiveMeters(ctx);

    ctx.restore();
  }

  private drawStadiumOvalAndPitch(ctx: CanvasRenderingContext2D): void {
    const isNight = this.config.timeOfDay === 'night';
    const venue = this.config.venue;

    const drawOvalPoly = (rx: number, ry: number, fill: string, stroke?: string, lineWidth = 2) => {
      ctx.beginPath();
      const steps = 58;
      let started = false;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        const p = this.project(Math.cos(ang) * rx, FIELD_CENTER_Y + Math.sin(ang) * ry, 0);
        if (!p.visible) continue;
        if (!started) {
          ctx.moveTo(p.sx, p.sy);
          started = true;
        } else {
          ctx.lineTo(p.sx, p.sy);
        }
      }
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    };

    // Tiered Stadium Stands in signature stadium colors
    drawOvalPoly(
      BOUNDARY_RX + 20,
      BOUNDARY_RY + 20,
      venue?.standColor ?? '#1E3A8A',
      venue?.standTrimColor ?? '#F59E0B',
      2.5
    );
    drawOvalPoly(BOUNDARY_RX + 11, BOUNDARY_RY + 11, isNight ? '#0B1324' : '#1E293B');
    // Perimeter Track
    drawOvalPoly(BOUNDARY_RX + 4.5, BOUNDARY_RY + 4.5, isNight ? '#0A2E1E' : '#15803D');

    // Alternating mowed turf grass rings in stadium palette
    const turfA = isNight ? (venue?.turfNightA ?? '#0E4F33') : (venue?.turfDayA ?? '#16A34A');
    const turfB = isNight ? (venue?.turfNightB ?? '#146240') : (venue?.turfDayB ?? '#22C55E');

    const rings = [
      { scale: 1.0, color: turfA },
      { scale: 0.78, color: turfB },
      { scale: 0.56, color: turfA },
      { scale: 0.36, color: turfB },
    ];
    rings.forEach((r) => {
      drawOvalPoly(BOUNDARY_RX * r.scale, BOUNDARY_RY * r.scale, r.color);
    });

    // 30-yard Inner Fielding Circle
    ctx.save();
    ctx.setLineDash([6, 6]);
    drawOvalPoly(27, 29, '', 'rgba(255,255,255,0.32)', 1.6);
    ctx.restore();

    // High-visibility Boundary Cushions & Rope (flashes emerald on 4, gold on 6)
    const cushionStroke =
      this.boundaryFlash > 0
        ? this.umpireSignal === 'SIX'
          ? `rgba(251, 191, 36, ${0.75 + this.boundaryFlash * 0.25})`
          : `rgba(16, 185, 129, ${0.75 + this.boundaryFlash * 0.25})`
        : venue?.cushionColor ?? '#2563EB';
    drawOvalPoly(BOUNDARY_RX + 0.8, BOUNDARY_RY + 0.8, '', cushionStroke, this.boundaryFlash > 0 ? 7.5 : 5.5);
    drawOvalPoly(BOUNDARY_RX, BOUNDARY_RY, '', '#FFFFFF', 2.4);

    // Periodic Boundary "4 | 6" Markers around the rope
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const bx = Math.cos(ang) * (BOUNDARY_RX + 1.8);
      const by = FIELD_CENTER_Y + Math.sin(ang) * (BOUNDARY_RY + 1.8);
      const bp = this.project(bx, by, 0.35);
      if (!bp.visible || bp.sy < this.height * 0.14 || bp.sy > this.height * 0.96) continue;
      const bw = Math.max(12, Math.min(24, bp.scale * 0.85));
      const bh = bw * 0.52;
      ctx.fillStyle = i % 2 === 0 ? '#0F172A' : '#F59E0B';
      ctx.fillRect(bp.sx - bw * 0.5, bp.sy - bh * 0.5, bw, bh);
      ctx.fillStyle = i % 2 === 0 ? '#FDE68A' : '#0F172A';
      ctx.font = `800 ${Math.max(7, Math.round(bh * 0.72))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(i % 2 === 0 ? '4' : '6', bp.sx, bp.sy);
    }

    // Boundary Crossing Glow Marker (shows exact 4 vs 6 spot!)
    if (this.boundaryCrossing) {
      const bc = this.project(this.boundaryCrossing.x, this.boundaryCrossing.y, this.boundaryCrossing.z);
      if (bc.visible) {
        const isSix = this.boundaryCrossing.kind === 'SIX';
        ctx.save();
        ctx.fillStyle = isSix ? '#F59E0B' : '#10B981';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bc.sx, bc.sy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#050A14';
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isSix ? '6' : '4', bc.sx, bc.sy + 1);
        ctx.restore();
      }
    }

    // Visible Seated Spectators in Stands (stand up & raise arms/flags on 4/6/W!)
    const cheering = this.crowdFlash > 0;
    this.crowdSeats.forEach((seat) => {
      const radiusFactor = seat.tier === 0 ? 1.07 : 1.15;
      const wx = Math.cos(seat.angle) * (BOUNDARY_RX + 6) * radiusFactor;
      const wy = FIELD_CENTER_Y + Math.sin(seat.angle) * (BOUNDARY_RY + 6) * radiusFactor;
      const jump = cheering ? Math.abs(Math.sin(this.elapsedTotal * 12 + seat.phase)) * 1.3 : 0;
      const baseZ = (seat.tier === 0 ? 1.5 : 3.3) + jump;

      const p = this.project(wx, wy, baseZ);
      if (!p.visible || p.sy < this.height * 0.1 || p.sy > this.height * 0.98) return;

      const sz = Math.max(2.8, Math.min(7.5, p.scale * 0.42));
      // Seated Torso
      ctx.fillStyle = seat.shirtColor;
      ctx.fillRect(p.sx - sz * 0.45, p.sy - sz * 0.25, sz * 0.9, sz * 0.85);
      // Head
      ctx.fillStyle = '#E2B492';
      ctx.beginPath();
      ctx.arc(p.sx, p.sy - sz * 0.52, sz * 0.32, 0, Math.PI * 2);
      ctx.fill();

      // Cheering raised arms & waving flags when 4 / 6 / OUT!
      if (cheering) {
        ctx.strokeStyle = seat.shirtColor;
        ctx.lineWidth = Math.max(1.2, sz * 0.2);
        ctx.beginPath();
        ctx.moveTo(p.sx - sz * 0.4, p.sy - sz * 0.1);
        ctx.lineTo(p.sx - sz * 0.72, p.sy - sz * 0.95);
        ctx.moveTo(p.sx + sz * 0.4, p.sy - sz * 0.1);
        ctx.lineTo(p.sx + sz * 0.72, p.sy - sz * 0.95);
        ctx.stroke();

        if (seat.hasFlag) {
          const wave = Math.sin(this.elapsedTotal * 14 + seat.phase) * sz * 0.4;
          ctx.fillStyle = seat.flagColor;
          ctx.fillRect(p.sx + sz * 0.55 + wave * 0.2, p.sy - sz * 1.45, sz * 0.85, sz * 0.5);
        }
      }
    });

    // Cricket Pitch Strip
    const p1 = this.project(-1.52, -1.2, 0);
    const p2 = this.project(1.52, -1.2, 0);
    const p3 = this.project(1.52, 21.3, 0);
    const p4 = this.project(-1.52, 21.3, 0);
    if (p1.visible && p2.visible && p3.visible && p4.visible) {
      const pitchGrad = ctx.createLinearGradient(0, p3.sy, 0, p1.sy);
      pitchGrad.addColorStop(0, venue?.pitchColorTop ?? '#C5A678');
      pitchGrad.addColorStop(1, venue?.pitchColorBottom ?? '#A4865C');
      ctx.fillStyle = pitchGrad;
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.lineTo(p3.sx, p3.sy);
      ctx.lineTo(p4.sx, p4.sy);
      ctx.closePath();
      ctx.fill();

      const w1 = this.project(-0.45, 0, 0);
      const w2 = this.project(0.45, 0, 0);
      const w3 = this.project(0.45, 20.1, 0);
      const w4 = this.project(-0.45, 20.1, 0);
      if (w1.visible && w3.visible) {
        ctx.fillStyle = 'rgba(110, 80, 42, 0.16)';
        ctx.beginPath();
        ctx.moveTo(w1.sx, w1.sy);
        ctx.lineTo(w2.sx, w2.sy);
        ctx.lineTo(w3.sx, w3.sy);
        ctx.lineTo(w4.sx, w4.sy);
        ctx.closePath();
        ctx.fill();
      }
    }

    const drawLine = (x1: number, y1: number, x2: number, y2: number, lw = 2.2) => {
      const a = this.project(x1, y1, 0.01);
      const b = this.project(x2, y2, 0.01);
      if (!a.visible || !b.visible) return;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    };

    drawLine(-1.8, 1.22, 1.8, 1.22, 2.2);
    drawLine(-1.32, 0, 1.32, 0, 1.6);
    drawLine(-1.32, -1.2, -1.32, 1.22, 1.6);
    drawLine(1.32, -1.2, 1.32, 1.22, 1.6);

    drawLine(-1.8, 18.9, 1.8, 18.9, 2.2);
    drawLine(-1.32, 20.12, 1.32, 20.12, 1.6);
    drawLine(-1.32, 18.9, -1.32, 21.3, 1.6);
    drawLine(1.32, 18.9, 1.32, 21.3, 1.6);
  }

  private drawPitchTargetMarker(ctx: CanvasRenderingContext2D): void {
    const showAim = !this.config.userIsBatting && (this.phase === 'BOWL_AIM' || this.phase === 'BOWL_METER');
    const showBounce =
      this.config.userIsBatting &&
      (this.phase === 'BALL_IN_FLIGHT' || this.phase === 'RUN_UP');

    if (!showAim && !showBounce) return;

    const tx = showAim ? this.delivery.targetX : this.bouncePos.x;
    const ty = showAim ? this.delivery.targetY : this.bouncePos.y;
    const p = this.project(tx, ty, 0.02);
    if (!p.visible) return;

    const pulse = 1 + Math.sin(this.elapsedTotal * 7) * 0.14;
    const radX = Math.max(9, p.scale * 0.36 * pulse);
    const radY = radX * 0.42;

    const color = ty < 2.5 ? '#EF4444' : ty > 6.8 ? '#F59E0B' : '#10B981';

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, radX, radY, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `${color}44`;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, radX * 0.65, radY * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawWorldEntities(ctx: CanvasRenderingContext2D): void {
    interface Drawable {
      depth: number;
      draw: () => void;
    }

    const list: Drawable[] = [];

    const addStumps = (y: number, broken: boolean) => {
      const p = this.project(0, y, 0);
      if (!p.visible) return;
      list.push({
        depth: p.depth,
        draw: () => this.drawStumps(ctx, y, broken),
      });
    };
    addStumps(0, this.stumpsBroken);
    addStumps(20.12, false);

    // Main Umpire (Bowler's end — larger & prominent with animated arm signals!)
    const umpP = this.project(-1.65, 21.8, 0);
    if (umpP.visible) {
      list.push({
        depth: umpP.depth,
        draw: () => this.drawUmpire(ctx, -1.65, 21.8, true),
      });
    }

    // Square-Leg Umpire
    const sqUmpP = this.project(-14.5, 1.0, 0);
    if (sqUmpP.visible) {
      list.push({
        depth: sqUmpP.depth,
        draw: () => this.drawUmpire(ctx, -14.5, 1.0, false),
      });
    }

    // Non-striker (larger & animates sprinting down the pitch during runs!)
    const nsX = this.runnersActive ? -0.95 : -1.1;
    const nsP = this.project(nsX, this.nonStrikerPosY, 0);
    if (nsP.visible) {
      const nsLabel =
        this.config.nonStrikerShirtName ||
        this.config.battingTeam.players[1]?.name.split(' ').pop()?.toUpperCase() ||
        'BAT';
      list.push({
        depth: nsP.depth,
        draw: () =>
          this.drawPlayerFigure(
            ctx,
            nsX,
            this.nonStrikerPosY,
            this.config.battingTeam.primaryColor,
            this.config.battingTeam.secondaryColor,
            1.65,
            false,
            false,
            this.runnersActive ? this.elapsedTotal * 14 : 0,
            true,
            nsLabel
          ),
      });
    }

    // Fielders (larger, with running stride animation & shirt names)
    this.fielders.forEach((f, idx) => {
      const fp = this.project(f.x, f.y, 0);
      if (!fp.visible) return;
      const fLabel =
        this.config.fielderShirtNames?.[idx] ||
        this.config.bowlingTeam.players[idx % this.config.bowlingTeam.players.length]?.name
          .split(' ')
          .pop()
          ?.toUpperCase();
      list.push({
        depth: fp.depth,
        draw: () =>
          this.drawPlayerFigure(
            ctx,
            f.x,
            f.y,
            this.config.bowlingTeam.primaryColor,
            this.config.bowlingTeam.secondaryColor,
            1.56,
            false,
            Boolean(f.isKeeper),
            f.stride,
            false,
            fLabel
          ),
      });
    });

    // Bowler
    const bp = this.project(0.55, this.bowlerY, 0);
    if (bp.visible) {
      list.push({
        depth: bp.depth,
        draw: () =>
          this.drawBowler(
            ctx,
            0.55,
            this.bowlerY,
            this.config.bowlingTeam.primaryColor,
            this.config.bowlingTeam.secondaryColor
          ),
      });
    }

    // Striker Batter (larger, stands at crease or sprints down pitch during runs!)
    const handOffset = this.config.batterHand === 'L' ? 0.52 : -0.52;
    const batX = this.runnersActive ? 0.85 : handOffset;
    const batP = this.project(batX, this.strikerPosY, 0);
    if (batP.visible) {
      const strikerLabel =
        this.config.strikerShirtName ||
        this.config.battingTeam.players[0]?.name.split(' ').pop()?.toUpperCase() ||
        'STAR';
      list.push({
        depth: batP.depth,
        draw: () =>
          this.runnersActive
            ? this.drawPlayerFigure(
                ctx,
                batX,
                this.strikerPosY,
                this.config.battingTeam.primaryColor,
                this.config.battingTeam.secondaryColor,
                1.68,
                false,
                false,
                this.elapsedTotal * 14,
                true,
                strikerLabel
              )
            : this.drawBatter(ctx, handOffset, this.strikerPosY, strikerLabel),
      });
    }

    // Ball
    if (
      this.phase === 'RUN_UP' ||
      this.phase === 'BALL_IN_FLIGHT' ||
      this.phase === 'BALL_OUTFIELD' ||
      this.phase === 'CELEBRATION'
    ) {
      const ballProj = this.project(this.ballPos.x, this.ballPos.y, this.ballPos.z);
      if (ballProj.visible) {
        list.push({
          depth: ballProj.depth,
          draw: () => this.drawBallAndTrail(ctx),
        });
      }
    }

    list.sort((a, b) => b.depth - a.depth);
    list.forEach((item) => item.draw());
  }

  private drawStumps(ctx: CanvasRenderingContext2D, y: number, broken: boolean): void {
    const xs = [-0.13, 0, 0.13];
    xs.forEach((x, idx) => {
      const tilt = broken ? (idx - 1) * 0.34 : 0;
      const base = this.project(x, y, 0);
      const top = this.project(x + tilt, y - (broken ? 0.42 : 0), broken ? 0.62 : 0.84);
      if (!base.visible || !top.visible) return;
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = Math.max(2.2, base.scale * 0.036);
      ctx.beginPath();
      ctx.moveTo(base.sx, base.sy);
      ctx.lineTo(top.sx, top.sy);
      ctx.stroke();
    });

    if (!broken) {
      const bL = this.project(-0.13, y, 0.85);
      const bR = this.project(0.13, y, 0.85);
      if (bL.visible && bR.visible) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = Math.max(2, bL.scale * 0.03);
        ctx.beginPath();
        ctx.moveTo(bL.sx, bL.sy);
        ctx.lineTo(bR.sx, bR.sy);
        ctx.stroke();
      }
    } else {
      const b1 = this.project(-0.45 - this.bailsOffset * 0.3, y - this.bailsOffset * 0.4, 0.9 + this.bailsOffset * 0.4);
      const b2 = this.project(0.45 + this.bailsOffset * 0.3, y - this.bailsOffset * 0.3, 1.0 + this.bailsOffset * 0.3);
      [b1, b2].forEach((b) => {
        if (!b.visible) return;
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(b.sx - 4, b.sy - 2, 8, 4);
      });
    }
  }

  private drawUmpire(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    isMain: boolean
  ): void {
    const foot = this.project(wx, wy, 0);
    const head = this.project(wx, wy, 2.75);
    if (!foot.visible || !head.visible) return;

    const h = Math.max(20, foot.sy - head.sy);
    const w = h * 0.46;

    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(foot.sx, foot.sy, w * 0.72, w * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark trousers
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(foot.sx - w * 0.3, foot.sy - h * 0.44, w * 0.24, h * 0.44);
    ctx.fillRect(foot.sx + w * 0.06, foot.sy - h * 0.44, w * 0.24, h * 0.44);

    // Crisp White Umpire Coat
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(foot.sx - w * 0.44, foot.sy - h * 0.84, w * 0.88, h * 0.44, 4);
    ctx.fill();

    // Red/Black Tie or Collar Trim
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(foot.sx - w * 0.06, foot.sy - h * 0.82, w * 0.12, h * 0.2);

    // Head & Wide-brimmed Umpire Hat
    ctx.fillStyle = '#E2B492';
    ctx.beginPath();
    ctx.arc(foot.sx, foot.sy - h * 0.92, Math.max(3, w * 0.26), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(foot.sx, foot.sy - h * 0.98, w * 0.48, w * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(foot.sx - w * 0.24, foot.sy - h * 1.07, w * 0.48, h * 0.1);

    // Animated Umpire Arm Signals
    if (isMain && this.umpireSignal !== 'NONE') {
      const sy = foot.sy - h * 0.78;
      const arm = h * 0.42;
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = Math.max(2.5, w * 0.18);
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (this.umpireSignal === 'SIX') {
        ctx.moveTo(foot.sx - w * 0.38, sy);
        ctx.lineTo(foot.sx - w * 0.55, sy - arm);
        ctx.moveTo(foot.sx + w * 0.38, sy);
        ctx.lineTo(foot.sx + w * 0.55, sy - arm);
      } else if (this.umpireSignal === 'OUT') {
        ctx.moveTo(foot.sx + w * 0.38, sy);
        ctx.lineTo(foot.sx + w * 0.4, sy - arm * 1.15);
      } else if (this.umpireSignal === 'WIDE') {
        ctx.moveTo(foot.sx - w * 0.38, sy);
        ctx.lineTo(foot.sx - w * 1.05, sy);
        ctx.moveTo(foot.sx + w * 0.38, sy);
        ctx.lineTo(foot.sx + w * 1.05, sy);
      } else if (this.umpireSignal === 'FOUR') {
        const wave = Math.sin(this.elapsedTotal * 12) * arm * 0.45;
        ctx.moveTo(foot.sx + w * 0.38, sy);
        ctx.lineTo(foot.sx + w * 1.15, sy - arm * 0.15 + wave);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawJerseyName(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    jerseyW: number,
    jerseyH: number,
    label?: string,
    lightJersey = false
  ): void {
    if (!label || jerseyH < 14 || jerseyW < 10) return;
    const clean = label.trim().slice(0, 10).toUpperCase();
    if (!clean) return;
    const fontSize = Math.max(7, Math.min(13, jerseyH * 0.28));
    ctx.save();
    ctx.font = `800 ${fontSize.toFixed(1)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (lightJersey) {
      ctx.fillStyle = '#0F172A';
      ctx.fillText(clean, cx, cy, jerseyW * 1.15);
    } else {
      ctx.lineWidth = Math.max(2, fontSize * 0.28);
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.strokeText(clean, cx, cy, jerseyW * 1.15);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(clean, cx, cy, jerseyW * 1.15);
    }
    ctx.restore();
  }

  private drawBatGraphic(
    ctx: CanvasRenderingContext2D,
    batW: number,
    batLen: number
  ): void {
    const style = getBatStyle(this.config.batStyle);
    const handleH = batLen * 0.28;
    const bladeH = batLen * 0.72;

    // Handle grip
    ctx.fillStyle = style.gripColor;
    ctx.fillRect(-Math.max(1.8, batW * 0.24), 0, Math.max(3.6, batW * 0.48), handleH);

    // Willow blade
    ctx.fillStyle = style.bladeColor;
    ctx.strokeStyle = style.edgeColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-batW * 0.5, handleH, batW, bladeH, 2);
    ctx.fill();
    ctx.stroke();

    // Custom bat sticker decals
    ctx.fillStyle = style.stickerPrimary;
    ctx.fillRect(-batW * 0.36, handleH + bladeH * 0.22, batW * 0.72, bladeH * 0.24);
    ctx.fillStyle = style.stickerSecondary;
    ctx.fillRect(-batW * 0.24, handleH + bladeH * 0.5, batW * 0.48, bladeH * 0.14);
  }

  private drawPlayerFigure(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    jersey: string,
    accent: string,
    heightScale: number,
    translucent: boolean,
    crouched: boolean,
    runStride = 0,
    carryingBat = false,
    shirtLabel?: string
  ): void {
    const foot = this.project(wx, wy, 0);
    const head = this.project(wx, wy, (crouched ? 1.42 : 1.92) * heightScale);
    if (!foot.visible || !head.visible) return;

    const h = Math.max(20, foot.sy - head.sy);
    const w = h * 0.46;
    const legSwing = runStride > 0 ? Math.sin(runStride) * w * 0.35 : 0;

    ctx.save();
    if (translucent) ctx.globalAlpha = 0.52;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(foot.sx, foot.sy, w * 0.72, w * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs (white pads if batter running, jersey pants if fielder)
    ctx.strokeStyle = carryingBat ? '#F8FAFC' : jersey;
    ctx.lineWidth = Math.max(2.8, w * 0.29);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(foot.sx - w * 0.18 - legSwing, foot.sy);
    ctx.lineTo(foot.sx - w * 0.14, foot.sy - h * 0.44);
    ctx.moveTo(foot.sx + w * 0.18 + legSwing, foot.sy);
    ctx.lineTo(foot.sx + w * 0.14, foot.sy - h * 0.44);
    ctx.stroke();

    // Torso
    const torsoH = h * 0.42;
    const torsoTop = foot.sy - h * 0.82;
    ctx.fillStyle = jersey;
    ctx.beginPath();
    ctx.roundRect(foot.sx - w * 0.45, torsoTop, w * 0.9, torsoH, 4);
    ctx.fill();

    // Accent chest band
    ctx.fillStyle = accent;
    ctx.fillRect(foot.sx - w * 0.43, foot.sy - h * 0.56, w * 0.86, Math.max(2.5, h * 0.075));

    // Shirt Name printed cleanly across jersey
    this.drawJerseyName(
      ctx,
      foot.sx,
      torsoTop + torsoH * 0.38,
      w * 0.9,
      torsoH,
      shirtLabel,
      jersey.toUpperCase() === '#F8FAFC'
    );

    // Bat held while running between wickets (uses selected Bat Style!)
    if (carryingBat) {
      ctx.save();
      ctx.translate(foot.sx + w * 0.36, foot.sy - h * 0.56);
      ctx.rotate(-0.62);
      this.drawBatGraphic(ctx, Math.max(4, w * 0.24), h * 0.48);
      ctx.restore();
    }

    // Head/Helmet/Cap
    ctx.fillStyle = '#E2B492';
    ctx.beginPath();
    ctx.arc(foot.sx, foot.sy - h * 0.91, Math.max(3.8, w * 0.29), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = carryingBat ? jersey : accent;
    ctx.beginPath();
    ctx.arc(foot.sx, foot.sy - h * 0.94, Math.max(3.8, w * 0.31), Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBowler(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    jersey: string,
    accent: string
  ): void {
    const translucent = this.config.cameraAngle === 'bowler' && wy > 23.2;
    const bowlerLabel =
      this.config.bowlerShirtName ||
      this.config.bowlingTeam.players[10]?.name.split(' ').pop()?.toUpperCase() ||
      'BOWL';
    this.drawPlayerFigure(
      ctx,
      wx,
      wy,
      jersey,
      accent,
      1.66,
      translucent,
      false,
      this.phase === 'RUN_UP' ? this.bowlerStride : 0,
      false,
      bowlerLabel
    );

    if (this.phase === 'RUN_UP') {
      const shoulder = this.project(wx, wy, 2.25);
      if (!shoulder.visible) return;
      const armAng = this.bowlerStride * 0.7;
      const armLen = Math.max(12, shoulder.scale * 0.76);
      ctx.save();
      if (translucent) ctx.globalAlpha = 0.52;
      ctx.strokeStyle = '#E2B492';
      ctx.lineWidth = Math.max(2.8, armLen * 0.16);
      ctx.beginPath();
      ctx.moveTo(shoulder.sx, shoulder.sy);
      ctx.lineTo(
        shoulder.sx + Math.cos(armAng) * armLen * 0.45,
        shoulder.sy + Math.sin(armAng) * armLen
      );
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBatter(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    shirtLabel?: string
  ): void {
    const translucent = this.config.cameraAngle === 'batter';
    const team = this.config.battingTeam;
    const foot = this.project(wx, wy, 0);
    const head = this.project(wx, wy, 2.95);
    if (!foot.visible || !head.visible) return;

    const h = Math.max(28, foot.sy - head.sy);
    const w = h * 0.47;

    ctx.save();
    if (translucent) ctx.globalAlpha = 0.62;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(foot.sx, foot.sy, w * 0.76, w * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Batting Pads
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(foot.sx - w * 0.35, foot.sy - h * 0.44, w * 0.27, h * 0.44);
    ctx.fillRect(foot.sx + w * 0.08, foot.sy - h * 0.44, w * 0.27, h * 0.44);

    // Jersey
    const torsoTop = foot.sy - h * 0.83;
    const torsoH = h * 0.43;
    ctx.fillStyle = team.primaryColor;
    ctx.beginPath();
    ctx.roundRect(foot.sx - w * 0.45, torsoTop, w * 0.9, torsoH, 4);
    ctx.fill();

    ctx.fillStyle = team.secondaryColor;
    ctx.fillRect(foot.sx - w * 0.43, foot.sy - h * 0.57, w * 0.86, Math.max(3, h * 0.075));

    // Player Name printed on Striker's Shirt!
    this.drawJerseyName(
      ctx,
      foot.sx,
      torsoTop + torsoH * 0.37,
      w * 0.92,
      torsoH,
      shirtLabel,
      team.primaryColor.toUpperCase() === '#F8FAFC'
    );

    // Helmet & Grill
    ctx.fillStyle = team.primaryColor;
    ctx.beginPath();
    ctx.arc(foot.sx, foot.sy - h * 0.92, Math.max(4.5, w * 0.33), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(foot.sx, foot.sy - h * 0.9, Math.max(4.5, w * 0.32), 0.1, Math.PI - 0.1);
    ctx.stroke();

    // Custom Willow Bat & Swing
    const handSign = this.config.batterHand === 'L' ? -1 : 1;
    const pivotX = foot.sx + w * 0.22 * handSign;
    const pivotY = foot.sy - h * 0.54;
    const batLen = h * 0.58;

    let swingAngle = 0.25 * handSign;
    if (this.shotSwingProgress > 0) {
      const s = Math.sin(this.shotSwingProgress * Math.PI);
      if (this.activeShotType === 'LOFT') swingAngle = (0.25 - s * 2.2) * handSign;
      else if (this.activeShotType === 'DRIVE') swingAngle = (0.25 - s * 1.45) * handSign;
      else if (this.activeShotType === 'PULL') swingAngle = (0.4 - s * 2.5) * handSign;
      else if (this.activeShotType === 'CUT') swingAngle = (-0.2 + s * 2.1) * handSign;
      else swingAngle = (0.25 - s * 0.45) * handSign;
    }

    ctx.translate(pivotX, pivotY);
    ctx.rotate(swingAngle);
    this.drawBatGraphic(ctx, Math.max(5, w * 0.28), batLen);

    ctx.restore();
  }

  private drawBallAndTrail(ctx: CanvasRenderingContext2D): void {
    const ballStyle = getBallStyle(this.config.ballColor);

    if (this.ballTrail.length > 1) {
      for (let i = 1; i < this.ballTrail.length; i++) {
        const prev = this.project(this.ballTrail[i - 1].x, this.ballTrail[i - 1].y, this.ballTrail[i - 1].z);
        const cur = this.project(this.ballTrail[i].x, this.ballTrail[i].y, this.ballTrail[i].z);
        if (!prev.visible || !cur.visible) continue;
        const alpha = (i / this.ballTrail.length) * 0.72;
        ctx.strokeStyle =
          this.phase === 'BALL_OUTFIELD'
            ? `rgba(251, 191, 36, ${alpha})`
            : `rgba(${ballStyle.trailRgb}, ${alpha})`;
        ctx.lineWidth = Math.max(1.4, cur.scale * 0.058 * (i / this.ballTrail.length));
        ctx.beginPath();
        ctx.moveTo(prev.sx, prev.sy);
        ctx.lineTo(cur.sx, cur.sy);
        ctx.stroke();
      }
    }

    const shadow = this.project(this.ballPos.x, this.ballPos.y, 0.02);
    if (shadow.visible) {
      const sRad = Math.max(2.2, shadow.scale * 0.075);
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.beginPath();
      ctx.ellipse(shadow.sx, shadow.sy, sRad, sRad * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const ballP = this.project(this.ballPos.x, this.ballPos.y, this.ballPos.z);
    if (ballP.visible) {
      const r = Math.max(3, Math.min(8.2, ballP.scale * 0.072));
      const grad = ctx.createRadialGradient(
        ballP.sx - r * 0.3,
        ballP.sy - r * 0.3,
        r * 0.15,
        ballP.sx,
        ballP.sy,
        r
      );
      grad.addColorStop(0, ballStyle.highlight);
      grad.addColorStop(0.55, ballStyle.base);
      grad.addColorStop(1, ballStyle.shadow);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ballP.sx, ballP.sy, r, 0, Math.PI * 2);
      ctx.fill();

      // Cricket ball stitched seam
      ctx.strokeStyle = ballStyle.seam;
      ctx.lineWidth = Math.max(0.8, r * 0.18);
      ctx.beginPath();
      ctx.arc(ballP.sx, ballP.sy, r * 0.68, -0.8, 0.8);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(ballP.sx, ballP.sy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawNightMist(ctx: CanvasRenderingContext2D): void {
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.35,
      40,
      this.width * 0.5,
      this.height * 0.45,
      this.width * 0.65
    );
    grad.addColorStop(0, 'rgba(254, 243, 199, 0.06)');
    grad.addColorStop(1, 'rgba(4, 9, 17, 0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    this.particles.forEach((p) => {
      const proj = this.project(p.x, p.y, p.z);
      if (!proj.visible) return;
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(proj.sx, proj.sy, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  private drawActiveMeters(ctx: CanvasRenderingContext2D): void {
    if (
      this.config.userIsBatting &&
      (this.phase === 'RUN_UP' || this.phase === 'BALL_IN_FLIGHT') &&
      !this.shotResolvedThisBall
    ) {
      const barW = Math.min(280, this.width * 0.64);
      const barH = 12;
      const bx = (this.width - barW) * 0.5;
      const by = this.height * 0.18;

      ctx.save();
      ctx.fillStyle = 'rgba(5, 10, 20, 0.88)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx - 10, by - 22, barW + 20, barH + 34, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SHOT TIMING', this.width * 0.5, by - 7);

      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bx, by, barW, barH);

      const norm = (val: number) => Math.max(0, Math.min(1, val / 1.1));
      const goodStart = norm(0.73);
      const goodEnd = norm(1.06);
      const sweetStart = norm(0.85);
      const sweetEnd = norm(1.0);

      ctx.fillStyle = 'rgba(16, 185, 129, 0.5)';
      ctx.fillRect(bx + goodStart * barW, by, (goodEnd - goodStart) * barW, barH);

      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(bx + sweetStart * barW, by, (sweetEnd - sweetStart) * barW, barH);

      const progress =
        this.phase === 'RUN_UP'
          ? Math.min(0.14, (this.phaseTimer / 0.85) * 0.14)
          : 0.14 + Math.min(1, this.flightProgress) * 0.86;
      const cx = bx + Math.max(0, Math.min(1, progress)) * barW;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 2.5, by - 3, 5, barH + 6);
      ctx.restore();
    }

    if (!this.config.userIsBatting && this.phase === 'BOWL_METER') {
      const barW = Math.min(260, this.width * 0.62);
      const barH = 14;
      const bx = (this.width - barW) * 0.5;
      const by = this.height * 0.2;

      ctx.save();
      ctx.fillStyle = 'rgba(5, 10, 20, 0.9)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx - 12, by - 24, barW + 24, barH + 38, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAP BOWL / SPACE IN GREEN ZONE', this.width * 0.5, by - 8);

      ctx.fillStyle = '#334155';
      ctx.fillRect(bx, by, barW, barH);

      ctx.fillStyle = '#10B981';
      ctx.fillRect(bx + barW * 0.36, by, barW * 0.28, barH);

      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(bx + barW * 0.45, by, barW * 0.1, barH);

      const cx = bx + this.bowlMeterCursor * barW;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 3, by - 3, 6, barH + 6);
      ctx.restore();
    }
  }
}
