import { ChiptuneAudio } from './audio';
import { GamepadFrame, GamepadManager } from './gamepad';
import {
  BOSS_NAMES,
  BUFFER_H,
  BUFFER_W,
  DEFAULT_UPGRADES,
  DPI_SCALE,
  HIGH_SCORE_KEY,
  HORIZON_BASE_Y,
  INITIAL_CREDITS,
  LOCK_DURATION_SEC,
  MAX_FUEL,
  MAX_HP,
  MAX_MISSILES,
  MAX_UPGRADE_LEVEL,
  MISSION_PALETTES,
  PLAY_H,
  ROLL_COOLDOWN_SEC,
  ROLL_DURATION_SEC,
  SAVE_GAME_KEY,
  UPGRADES_KEY,
  VIEW_H,
  VIEW_W,
  WAVE_LABELS,
  getUpgradeCost,
} from './constants';
import {
  drawCarrierDeck,
  drawCloud,
  drawCockpitConsole,
  drawCrosshair,
  drawEnemy,
  drawLandingGuide,
  drawLockReticle,
  drawPickup,
  drawPlayerJet,
  drawSkyAndSea,
} from './sprites';
import {
  CloudProp,
  Enemy,
  EnemyKind,
  EnemyProjectile,
  FloatingCallout,
  GameState,
  HudSnapshot,
  InputState,
  LandingGrade,
  LandingState,
  MissionPalette,
  MissionStats,
  Particle,
  Pickup,
  PickupKind,
  PlayerBullet,
  PlayerMissile,
  SavedGameSummary,
  UpgradeKey,
  UpgradeLevels,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class ArcadeFlightEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  public audio = new ChiptuneAudio();
  public gamepad = new GamepadManager();
  private gpFrame: GamepadFrame = {
    connected: false,
    name: '',
    moveX: 0,
    moveY: 0,
    fire: false,
    missilePressed: false,
    rollPressed: false,
    startPressed: false,
    backPressed: false,
    confirmPressed: false,
  };

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudTimer = 0;
  private time = 0;
  private scrollZ = 0;
  private headingX = 0;

  private state: GameState = 'TITLE';
  private prevStateBeforePause: GameState = 'PLAYING';
  private scanlines = true;

  // Player flight state
  private playerX = 0; // -1..1 normalized across screen
  private playerY = 0; // -0.6..0.55 vertical steer offset
  private playerVx = 0;
  private playerVy = 0;
  private bank = 0;
  private rollTimer = 0;
  private rollCooldown = 0;
  private invulnTimer = 0;
  private playerHitFlash = 0;

  private hp = MAX_HP;
  private fuel = MAX_FUEL;
  private missiles = MAX_MISSILES;
  private score = 0;
  private highScore = 0;
  private isNewHighScore = false;
  private credits = INITIAL_CREDITS;
  private runCreditsEarned = 0;
  private missionCreditsEarned = 0;
  private upgrades: UpgradeLevels = { ...DEFAULT_UPGRADES };
  private savedGame: SavedGameSummary | null = null;
  private combo = 1;
  private maxCombo = 1;
  private comboTimer = 0;
  private kills = 0;
  private missionKills = 0;
  private missionMissileKills = 0;
  private shotsFired = 0;
  private shotsHit = 0;

  // Weapons & lock-on
  private fireCooldown = 0;
  private missileCooldown = 0;
  private missileKeyLatch = false;
  private rollKeyLatch = false;
  private gunSide = -1;
  private lockTargetId: number | null = null;
  private lockProgress = 0;
  private lockSoundPlayed = false;

  // Mission & wave script
  private mission = 1;
  private wave = 1;
  private totalWaves = 4;
  private waveTimer = 0;
  private waveSpawned = false;
  private bannerText = '';
  private bannerTimer = 0;
  private launchTimer = 0;
  private bossExplosionTimer = 0;
  private bossDyingPos: { x: number; y: number } | null = null;
  private missionStats: MissionStats | null = null;

  // Screen juice
  private shakeMag = 0;
  private hitstopTimer = 0;
  private lightningTimer = 0;
  private lightningFlash = 0;
  private nextEntityId = 1;

  // Entities
  private enemies: Enemy[] = [];
  private bullets: PlayerBullet[] = [];
  private playerMissiles: PlayerMissile[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private clouds: CloudProp[] = [];
  private callouts: FloatingCallout[] = [];
  private demoSpawnTimer = 0;

  // Carrier landing state
  private landing: LandingState = this.createFreshLanding();

  // Input state
  public input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    missile: false,
    roll: false,
    pointerActive: false,
    pointerX: 0,
    pointerY: 0,
    pointerFire: false,
    joyActive: false,
    joyX: 0,
    joyY: 0,
    virtualFire: false,
  };

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    this.canvas.width = BUFFER_W;
    this.canvas.height = BUFFER_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context');
    }
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.onHudUpdate = onHudUpdate;

    // Load saved high score
    try {
      const saved = window.localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) {
        this.highScore = Math.max(0, parseInt(saved, 10) || 0);
      }
    } catch {
      this.highScore = 0;
    }

    // Load saved credits & aircraft upgrades
    try {
      const savedUpgrades = window.localStorage.getItem(UPGRADES_KEY);
      if (savedUpgrades) {
        const parsed = JSON.parse(savedUpgrades) as { credits?: number; upgrades?: Partial<UpgradeLevels> };
        if (typeof parsed.credits === 'number' && Number.isFinite(parsed.credits)) {
          this.credits = Math.max(0, Math.floor(parsed.credits));
        }
        if (parsed.upgrades) {
          this.upgrades = {
            hull: clamp(Math.floor(parsed.upgrades.hull || 0), 0, MAX_UPGRADE_LEVEL),
            cannon: clamp(Math.floor(parsed.upgrades.cannon || 0), 0, MAX_UPGRADE_LEVEL),
            missiles: clamp(Math.floor(parsed.upgrades.missiles || 0), 0, MAX_UPGRADE_LEVEL),
            thrusters: clamp(Math.floor(parsed.upgrades.thrusters || 0), 0, MAX_UPGRADE_LEVEL),
          };
        }
      }
    } catch {
      this.credits = INITIAL_CREDITS;
      this.upgrades = { ...DEFAULT_UPGRADES };
    }

    // Load saved run progress if available
    try {
      const rawSave = window.localStorage.getItem(SAVE_GAME_KEY);
      if (rawSave) {
        const parsed = JSON.parse(rawSave) as Partial<SavedGameSummary>;
        if (typeof parsed.mission === 'number' && parsed.mission >= 1 && typeof parsed.score === 'number') {
          const missionNum = Math.max(1, Math.floor(parsed.mission));
          this.savedGame = {
            mission: missionNum,
            missionName:
              typeof parsed.missionName === 'string' && parsed.missionName
                ? parsed.missionName
                : MISSION_PALETTES[(missionNum - 1) % MISSION_PALETTES.length].name,
            wave: clamp(Math.floor(parsed.wave || 1), 1, this.totalWaves),
            score: Math.max(0, Math.floor(parsed.score)),
            kills: Math.max(0, Math.floor(parsed.kills || 0)),
            maxCombo: Math.max(1, Math.floor(parsed.maxCombo || 1)),
            hp: Math.max(1, Math.floor(parsed.hp || this.getMaxHp())),
            fuel: Math.max(10, Math.floor(parsed.fuel || this.getMaxFuel())),
            missiles: Math.max(0, Math.floor(parsed.missiles ?? this.getMaxMissiles())),
            runCreditsEarned: Math.max(0, Math.floor(parsed.runCreditsEarned || 0)),
            savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
          };
        }
      }
    } catch {
      this.savedGame = null;
    }

    this.hp = this.getMaxHp();
    this.fuel = this.getMaxFuel();
    this.missiles = this.getMaxMissiles();

    this.initClouds();
    this.audio.setTrack('title');
    this.emitHud();
  }

  private getMaxHp(): number {
    return MAX_HP + this.upgrades.hull * 20;
  }

  private getMaxFuel(): number {
    return MAX_FUEL + this.upgrades.thrusters * 15;
  }

  private getMaxMissiles(): number {
    return MAX_MISSILES + this.upgrades.missiles;
  }

  private getCannonDamage(): number {
    return Math.round(11 * (1 + this.upgrades.cannon * 0.2));
  }

  private getCannonCooldown(): number {
    return Math.max(0.048, 0.085 - this.upgrades.cannon * 0.007);
  }

  private getLockDuration(): number {
    return Math.max(0.18, LOCK_DURATION_SEC - this.upgrades.missiles * 0.045);
  }

  private getRollCooldownMax(): number {
    return Math.max(1.25, ROLL_COOLDOWN_SEC - this.upgrades.thrusters * 0.24);
  }

  private saveUpgrades(): void {
    try {
      window.localStorage.setItem(
        UPGRADES_KEY,
        JSON.stringify({
          credits: this.credits,
          upgrades: this.upgrades,
        }),
      );
    } catch {
      // Ignore storage restrictions
    }
  }

  public saveGame(override?: {
    mission: number;
    wave: number;
    hp: number;
    fuel: number;
    missiles: number;
  }): SavedGameSummary {
    const missionNum = Math.max(1, Math.floor(override?.mission ?? this.mission));
    const snapshot: SavedGameSummary = {
      mission: missionNum,
      missionName: MISSION_PALETTES[(missionNum - 1) % MISSION_PALETTES.length].name,
      wave: clamp(Math.floor(override?.wave ?? this.wave), 1, this.totalWaves),
      score: Math.round(this.score),
      kills: this.kills,
      maxCombo: this.maxCombo,
      hp: Math.max(1, Math.round(override?.hp ?? this.hp)),
      fuel: Math.max(10, Math.round(override?.fuel ?? this.fuel)),
      missiles: Math.max(0, Math.round(override?.missiles ?? this.missiles)),
      runCreditsEarned: this.runCreditsEarned,
      savedAt: new Date().toISOString(),
    };

    this.savedGame = snapshot;
    try {
      window.localStorage.setItem(SAVE_GAME_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage restrictions
    }
    this.saveHighScore();
    this.saveUpgrades();
    this.emitHud();
    return snapshot;
  }

  public clearSavedGame(): void {
    this.savedGame = null;
    try {
      window.localStorage.removeItem(SAVE_GAME_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }

  public continueSavedGame(): void {
    if (!this.savedGame) {
      this.startNewGame();
      return;
    }
    this.audio.unlock();
    const s = this.savedGame;
    this.mission = s.mission;
    this.score = s.score;
    this.isNewHighScore = this.score > this.highScore;
    this.kills = s.kills;
    this.combo = 1;
    this.maxCombo = s.maxCombo;
    this.comboTimer = 0;
    this.runCreditsEarned = s.runCreditsEarned;
    this.hp = clamp(s.hp, 1, this.getMaxHp());
    this.fuel = clamp(s.fuel, 15, this.getMaxFuel());
    this.missiles = clamp(s.missiles, 0, this.getMaxMissiles());
    this.missionStats = null;

    this.resetCombatEntities();
    this.playerX = 0;
    this.playerY = 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.bank = 0;
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.invulnTimer = 0.6;
    this.playerHitFlash = 0;
    this.wave = clamp(s.wave, 1, this.totalWaves);
    this.waveTimer = 0.35;
    this.waveSpawned = false;
    this.missionKills = 0;
    this.missionMissileKills = 0;
    this.missionCreditsEarned = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.lockTargetId = null;
    this.lockProgress = 0;
    this.lockSoundPlayed = false;
    this.bossDyingPos = null;
    this.bossExplosionTimer = 0;

    if (this.wave === 1) {
      this.state = 'LAUNCH';
      this.launchTimer = 0;
      this.setBanner(`MISSION ${this.mission} · ${this.getPalette().name}`, 2.4);
      this.audio.setTrack('combat');
      this.audio.playCatapultLaunch();
    } else {
      this.state = 'PLAYING';
      this.setBanner(WAVE_LABELS[this.wave - 1] || `MISSION ${this.mission} · WAVE ${this.wave}`, 2.2);
      this.audio.setTrack(this.wave === this.totalWaves ? 'boss' : 'combat');
    }
    this.emitHud();
  }

  public purchaseUpgrade(key: UpgradeKey): boolean {
    this.audio.unlock();
    const level = this.upgrades[key];
    const cost = getUpgradeCost(level);
    if (cost === null || this.credits < cost) return false;

    this.credits -= cost;
    this.upgrades = {
      ...this.upgrades,
      [key]: level + 1,
    };
    this.hp = this.getMaxHp();
    this.fuel = this.getMaxFuel();
    this.missiles = this.getMaxMissiles();
    this.saveUpgrades();
    this.audio.playPickup();
    this.emitHud();
    return true;
  }

  private createFreshLanding(): LandingState {
    return {
      phase: 'APPROACH',
      timer: 0,
      progress: 0,
      speed: 0.56,
      guideX: VIEW_W / 2,
      guideY: 112,
      grade: 'WIRE CATCH',
      bonus: 2500,
      feedbackText: 'LINE UP ON DECK',
    };
  }

  private initClouds(): void {
    this.clouds = [];
    for (let i = 0; i < 12; i++) {
      this.clouds.push({
        x: (Math.random() - 0.5) * 3.4,
        y: -0.22 - Math.random() * 0.42,
        z: 0.08 + Math.random() * 0.92,
        w: 24 + Math.random() * 28,
        h: 8 + Math.random() * 8,
        seed: i,
      });
    }
  }

  private getPalette(): MissionPalette {
    return MISSION_PALETTES[(this.mission - 1) % MISSION_PALETTES.length];
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.gamepad.attach();
    this.lastTimestamp = performance.now();
    const loop = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.update(dt);
      this.render();

      this.hudTimer += dt;
      if (this.hudTimer >= 0.06) {
        this.hudTimer = 0;
        this.emitHud();
      }

      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.gamepad.detach();
    this.audio.dispose();
  }

  public startNewGame(): void {
    this.audio.unlock();
    this.mission = 1;
    this.score = 0;
    this.isNewHighScore = false;
    this.runCreditsEarned = 0;
    this.kills = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.hp = this.getMaxHp();
    this.fuel = this.getMaxFuel();
    this.missiles = this.getMaxMissiles();
    this.missionStats = null;
    this.beginMissionLaunch();
  }

  public startNextMission(): void {
    this.audio.unlock();
    this.mission += 1;
    this.hp = Math.min(this.getMaxHp(), this.hp + Math.round(this.getMaxHp() * 0.35));
    this.fuel = this.getMaxFuel();
    this.missiles = this.getMaxMissiles();
    this.missionStats = null;
    this.beginMissionLaunch();
  }

  private beginMissionLaunch(): void {
    this.resetCombatEntities();
    this.playerX = 0;
    this.playerY = 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.bank = 0;
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.invulnTimer = 0;
    this.playerHitFlash = 0;
    this.wave = 1;
    this.waveTimer = 0;
    this.waveSpawned = false;
    this.missionKills = 0;
    this.missionMissileKills = 0;
    this.missionCreditsEarned = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.lockTargetId = null;
    this.lockProgress = 0;
    this.lockSoundPlayed = false;
    this.bossDyingPos = null;
    this.bossExplosionTimer = 0;

    this.state = 'LAUNCH';
    this.launchTimer = 0;
    this.setBanner(`MISSION ${this.mission} · ${this.getPalette().name}`, 2.4);
    this.audio.setTrack('combat');
    this.audio.playCatapultLaunch();
    this.emitHud();
  }

  public skipLaunchOrAdvance(): void {
    if (this.state === 'LAUNCH') {
      this.enterCombatWave();
    } else if (this.state === 'MISSION_CLEAR') {
      this.startNextMission();
    }
  }

  public togglePause(): void {
    if (this.state === 'PLAYING' || this.state === 'LAUNCH' || this.state === 'LANDING') {
      this.prevStateBeforePause = this.state;
      this.state = 'PAUSED';
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = this.prevStateBeforePause;
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.resetCombatEntities();
    this.mission = 1;
    this.state = 'TITLE';
    this.prevStateBeforePause = 'TITLE';
    this.playerX = 0;
    this.playerY = 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.bank = 0;
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.invulnTimer = 0;
    this.playerHitFlash = 0;
    this.lockTargetId = null;
    this.lockProgress = 0;
    this.lockSoundPlayed = false;
    this.bossDyingPos = null;
    this.bossExplosionTimer = 0;
    this.missionStats = null;
    this.bannerText = '';
    this.bannerTimer = 0;
    this.shakeMag = 0;
    this.hitstopTimer = 0;
    this.input.fire = false;
    this.input.missile = false;
    this.input.roll = false;
    this.input.pointerFire = false;
    this.audio.setTrack('title');
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.muted);
    this.emitHud();
  }

  public toggleMusicMute(): void {
    this.audio.unlock();
    this.audio.setMusicMuted(!this.audio.musicMuted);
    this.emitHud();
  }

  public toggleScanlines(): void {
    this.scanlines = !this.scanlines;
    this.emitHud();
  }

  public triggerMissileAction(): void {
    this.audio.unlock();
    if (this.state === 'PLAYING') {
      this.tryFireMissile();
    }
  }

  public triggerRollAction(): void {
    this.audio.unlock();
    if (this.state === 'PLAYING') {
      this.tryBarrelRoll();
    }
  }

  private resetCombatEntities(): void {
    this.enemies = [];
    this.bullets = [];
    this.playerMissiles = [];
    this.enemyProjectiles = [];
    this.pickups = [];
    this.particles = [];
    this.callouts = [];
  }

  private setBanner(text: string, duration: number): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  private enterCombatWave(): void {
    this.state = 'PLAYING';
    this.wave = 1;
    this.waveTimer = 0.25;
    this.waveSpawned = false;
    this.setBanner(WAVE_LABELS[0], 2.0);
    this.emitHud();
  }

  private project(x: number, y: number, z: number): { sx: number; sy: number; scale: number } {
    const horizonY = HORIZON_BASE_Y - this.playerY * 22;
    const clampedZ = Math.max(0.06, z);
    const inv = 1 / (0.35 + clampedZ * 2.15);
    const cx = VIEW_W / 2 - this.playerX * 16;
    const sx = cx + (x - this.playerX * 0.42) * 145 * inv;
    const sy = horizonY + y * 102 * inv + (1 - clampedZ) * 14;
    const scale = clamp(inv * 0.72, 0.22, 1.85);
    return { sx, sy, scale };
  }

  private getPlayerScreenPos(): { x: number; y: number } {
    if (this.state === 'LAUNCH') {
      const t = clamp(this.launchTimer / 2.2, 0, 1);
      return {
        x: VIEW_W / 2,
        y: lerp(136, 128, Math.sin(t * Math.PI * 0.5)),
      };
    }
    if (this.state === 'LANDING') {
      return {
        x: VIEW_W / 2 + this.playerX * 92,
        y: 122 + this.playerY * 36,
      };
    }
    return {
      x: VIEW_W / 2 + this.playerX * 96,
      y: 124 + this.playerY * 34,
    };
  }

  private getCrosshairPos(): { x: number; y: number } {
    const p = this.getPlayerScreenPos();
    return {
      x: clamp(p.x + this.playerX * 18, 28, VIEW_W - 28),
      y: clamp(p.y - 46 + this.playerY * 18, 20, PLAY_H - 42),
    };
  }

  // --- Update Loop ---
  private update(dt: number): void {
    // Always poll Xbox One controller (even while paused/menus so Start/Menu can resume!)
    this.gpFrame = this.gamepad.poll();
    if (this.gpFrame.connected) {
      if (this.gpFrame.startPressed) {
        this.audio.unlock();
        if (this.state === 'TITLE') {
          this.startNewGame();
          return;
        }
        if (this.state === 'PAUSED' || this.state === 'PLAYING' || this.state === 'LAUNCH' || this.state === 'LANDING') {
          this.togglePause();
          return;
        }
        if (this.state === 'MISSION_CLEAR') {
          this.startNextMission();
          return;
        }
        if (this.state === 'GAME_OVER') {
          this.startNewGame();
          return;
        }
      }
      if (this.gpFrame.backPressed) {
        if (this.state === 'LAUNCH') {
          this.skipLaunchOrAdvance();
          return;
        }
        if (this.state === 'PAUSED') {
          this.returnToTitle();
          return;
        }
      }
      if (this.gpFrame.confirmPressed) {
        this.audio.unlock();
        if (this.state === 'MISSION_CLEAR') {
          this.startNextMission();
          return;
        }
        if (this.state === 'GAME_OVER') {
          this.startNewGame();
          return;
        }
      }
    }

    if (this.state === 'PAUSED') return;

    this.time += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = '';
    }

    if (this.shakeMag > 0) {
      this.shakeMag = Math.max(0, this.shakeMag - dt * 16);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Occasional lightning flash on Typhoon night mission
    if (this.getPalette().isNight) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 4.5 + Math.random() * 6.5;
        this.lightningFlash = 1;
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);
    } else {
      this.lightningFlash = 0;
    }

    // Scroll world speed
    const speedFactor = this.state === 'LAUNCH'
      ? 1.5 + this.launchTimer * 3.8
      : this.state === 'LANDING'
      ? 1.4 + this.landing.speed * 2.2
      : 3.1;
    this.scrollZ += dt * speedFactor;

    this.updateClouds(dt, speedFactor * 0.14);
    this.updateParticles(dt);
    this.updateCallouts(dt);

    if (this.state === 'TITLE') {
      this.updateTitleDemo(dt);
      return;
    }

    if (this.state === 'LAUNCH') {
      this.updateLaunch(dt);
      return;
    }

    if (this.state === 'LANDING') {
      this.updateLanding(dt);
      return;
    }

    if (this.state === 'PLAYING') {
      this.updatePlaying(dt);
      return;
    }

    // MISSION_CLEAR / GAME_OVER gentle cruising
    this.bank = lerp(this.bank, Math.sin(this.time * 0.9) * 0.18, dt * 3);
    this.playerX = lerp(this.playerX, Math.sin(this.time * 0.5) * 0.18, dt * 2);
  }

  private updateClouds(dt: number, speed: number): void {
    for (const c of this.clouds) {
      c.z -= dt * speed;
      if (c.z <= 0.05) {
        c.z = 0.98 + Math.random() * 0.18;
        c.x = (Math.random() - 0.5) * 3.2;
        c.y = -0.22 - Math.random() * 0.44;
        c.w = 24 + Math.random() * 28;
        c.h = 8 + Math.random() * 8;
      }
    }
  }

  private updateTitleDemo(dt: number): void {
    this.playerX = Math.sin(this.time * 0.75) * 0.42;
    this.playerY = Math.sin(this.time * 1.15) * 0.14;
    this.bank = Math.cos(this.time * 0.75) * 0.45;
    this.headingX += this.playerX * dt * 0.35;

    // Distant ambient MiG flybys on title screen
    this.demoSpawnTimer -= dt;
    if (this.demoSpawnTimer <= 0 && this.enemies.length < 3) {
      this.demoSpawnTimer = 2.1;
      this.enemies.push({
        id: this.nextEntityId++,
        kind: 'mig',
        x: (Math.random() - 0.5) * 1.5,
        y: -0.25 - Math.random() * 0.25,
        z: 0.98,
        vx: (Math.random() - 0.5) * 0.35,
        vy: 0,
        vz: -0.32,
        hp: 10,
        maxHp: 10,
        score: 0,
        fireTimer: 99,
        patternPhase: Math.random() * 6,
        patternType: 0,
        hitFlash: 0,
        bank: Math.random() > 0.5 ? 0.45 : -0.45,
        alive: true,
        leaving: false,
        isBoss: false,
        shotCount: 0,
        lockedProgress: 0,
      });
    }

    for (const e of this.enemies) {
      e.z += e.vz * dt;
      e.x += e.vx * dt;
      if (e.z < 0.08) e.alive = false;
    }
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  private updateLaunch(dt: number): void {
    this.launchTimer += dt;
    const p = this.getPlayerScreenPos();

    // Catapult steam bursts across deck
    if (this.launchTimer < 1.55 && Math.random() < 0.85) {
      this.particles.push({
        x: p.x + (Math.random() - 0.5) * 44,
        y: p.y + 8 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 28,
        vy: -14 - Math.random() * 20,
        size: 5 + Math.random() * 5,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        color: '#e5e7eb',
        kind: 'steam',
      });
    }

    if (this.launchTimer >= 2.25) {
      this.enterCombatWave();
    }
  }

  private updatePlaying(dt: number): void {
    // Player movement: blend keyboard, Xbox One analog stick, virtual joystick & canvas pointer
    let moveX = 0;
    let moveY = 0;
    if (this.input.left) moveX -= 1;
    if (this.input.right) moveX += 1;
    if (this.input.up) moveY -= 1;
    if (this.input.down) moveY += 1;

    if (moveX === 0 && moveY === 0 && this.input.joyActive) {
      moveX = this.input.joyX;
      moveY = this.input.joyY;
    } else if (moveX === 0 && moveY === 0 && (Math.abs(this.gpFrame.moveX) > 0.01 || Math.abs(this.gpFrame.moveY) > 0.01)) {
      moveX = this.gpFrame.moveX;
      moveY = this.gpFrame.moveY;
    } else if (this.input.pointerActive && moveX === 0 && moveY === 0) {
      const dx = this.input.pointerX - this.playerX;
      const dy = this.input.pointerY - this.playerY;
      moveX = clamp(dx * 3.8, -1, 1);
      moveY = clamp(dy * 3.8, -1, 1);
    }

    const accel = 7.4;
    this.playerVx = lerp(this.playerVx, moveX * 1.18, clamp(dt * accel, 0, 1));
    this.playerVy = lerp(this.playerVy, moveY * 0.92, clamp(dt * accel, 0, 1));
    this.playerX = clamp(this.playerX + this.playerVx * dt, -0.94, 0.94);
    this.playerY = clamp(this.playerY + this.playerVy * dt, -0.62, 0.46);

    this.bank = lerp(this.bank, clamp(this.playerVx * 0.9, -1, 1), clamp(dt * 10, 0, 1));
    this.headingX += this.playerX * dt * 0.65;

    // Fuel drains gently during combat
    this.fuel = Math.max(0, this.fuel - dt * 1.32);
    if (this.fuel <= 0) {
      this.damagePlayer(100, 'OUT OF FUEL');
      return;
    }

    // Cooldowns
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.missileCooldown > 0) this.missileCooldown -= dt;
    if (this.rollCooldown > 0) this.rollCooldown = Math.max(0, this.rollCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.playerHitFlash > 0) this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);

    if (this.rollTimer > 0) {
      this.rollTimer = Math.max(0, this.rollTimer - dt);
      // Spawn chaff flare sparkles mid-roll
      if (Math.random() < 0.65) {
        const p = this.getPlayerScreenPos();
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 18,
          y: p.y + 4,
          vx: (Math.random() - 0.5) * 65,
          vy: 28 + Math.random() * 25,
          size: 2,
          life: 0,
          maxLife: 0.35,
          color: '#fff6b8',
          kind: 'spark',
        });
      }
    }

    // Combo decay
    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }

    // Vulcan cannon fire (keyboard, mouse, virtual Fire button, or Xbox One A/RT)
    if ((this.input.fire || this.input.pointerFire || this.input.virtualFire || this.gpFrame.fire) && this.fireCooldown <= 0) {
      this.fireCannon();
    }

    // Missile trigger (edge-latched keyboard or Xbox One X/RB)
    if (this.gpFrame.missilePressed) {
      this.tryFireMissile();
    }
    if (this.input.missile && !this.missileKeyLatch) {
      this.missileKeyLatch = true;
      this.tryFireMissile();
    } else if (!this.input.missile) {
      this.missileKeyLatch = false;
    }

    // Barrel roll dodge (edge-latched keyboard or Xbox One B/LB)
    if (this.gpFrame.rollPressed) {
      this.tryBarrelRoll();
    }
    if (this.input.roll && !this.rollKeyLatch) {
      this.rollKeyLatch = true;
      this.tryBarrelRoll();
    } else if (!this.input.roll) {
      this.rollKeyLatch = false;
    }

    // Boss death dramatic explosion sequence
    if (this.bossDyingPos) {
      this.bossExplosionTimer += dt;
      if (Math.random() < 0.48) {
        this.spawnExplosion(
          this.bossDyingPos.x + (Math.random() - 0.5) * 44,
          this.bossDyingPos.y + (Math.random() - 0.5) * 28,
          true,
        );
        this.audio.playExplosion(true);
        this.shakeMag = Math.max(this.shakeMag, 6);
      }
      if (this.bossExplosionTimer >= 1.75) {
        this.bossDyingPos = null;
        this.startCarrierLanding();
      }
      return;
    }

    this.updateWaveSpawner(dt);
    this.updateLockOn(dt);
    this.updateBullets(dt);
    this.updatePlayerMissiles(dt);
    this.updateEnemies(dt);
    this.updateEnemyProjectiles(dt);
    this.updatePickups(dt);
  }

  private fireCannon(): void {
    this.fireCooldown = this.getCannonCooldown();
    this.gunSide *= -1;
    const ch = this.getCrosshairPos();
    const tx = (ch.x - VIEW_W / 2) / 145 + this.playerX * 0.42;
    const ty = (ch.y - (HORIZON_BASE_Y - this.playerY * 22)) / 102;

    this.bullets.push({
      x: this.playerX + this.gunSide * 0.085,
      y: 0.28 + this.playerY * 0.45,
      z: 0.06,
      tx,
      ty,
      side: this.gunSide,
      alive: true,
    });
    this.shotsFired++;
    this.audio.playCannon();
  }

  private tryFireMissile(): void {
    if (this.missiles <= 0 || this.missileCooldown > 0) return;

    let targetId: number | null = this.lockTargetId;
    if (targetId === null) {
      // Grab closest living enemy ahead as soft fallback
      let bestDist = Infinity;
      for (const e of this.enemies) {
        if (!e.alive || e.z > 0.94) continue;
        const dist = Math.hypot(e.x - this.playerX, e.y - this.playerY);
        if (dist < bestDist) {
          bestDist = dist;
          targetId = e.id;
        }
      }
    }

    this.missiles -= 1;
    this.missileCooldown = 0.34;
    this.playerMissiles.push({
      id: this.nextEntityId++,
      x: this.playerX + (this.missiles % 2 === 0 ? -0.14 : 0.14),
      y: 0.34 + this.playerY * 0.4,
      z: 0.07,
      targetId,
      age: 0,
      smokeTimer: 0,
      alive: true,
    });

    this.lockProgress = 0;
    this.lockSoundPlayed = false;
    this.audio.playMissileLaunch();
    this.gamepad.rumble(0.45, 0.25, 110);
    this.shakeMag = Math.max(this.shakeMag, 2.5);
  }

  private tryBarrelRoll(): void {
    if (this.rollCooldown > 0 || this.rollTimer > 0) return;
    this.rollTimer = ROLL_DURATION_SEC;
    this.rollCooldown = this.getRollCooldownMax();
    this.invulnTimer = Math.max(this.invulnTimer, ROLL_DURATION_SEC + 0.12);
    this.audio.playBarrelRoll();

    // Shake off nearby homing enemy missiles!
    let dodged = 0;
    for (const proj of this.enemyProjectiles) {
      if (proj.kind === 'missile' && proj.z < 0.42) {
        proj.vx += (proj.x >= this.playerX ? 1.8 : -1.8);
        proj.vy -= 0.7;
        dodged++;
      }
    }
    if (dodged > 0) {
      const p = this.getPlayerScreenPos();
      this.addScore(150 * dodged, 'EVADED!', p.x, p.y - 24, '#fde047');
    }
  }

  private updateWaveSpawner(dt: number): void {
    if (!this.waveSpawned) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.spawnWave(this.wave);
        this.waveSpawned = true;
      }
      return;
    }

    const aliveCount = this.enemies.filter((e) => e.alive).length;
    if (aliveCount === 0) {
      if (this.wave < this.totalWaves) {
        this.wave += 1;
        this.waveSpawned = false;
        this.waveTimer = 1.65;
        this.setBanner(WAVE_LABELS[this.wave - 1] || `WAVE ${this.wave}`, 2.1);
        if (this.wave === this.totalWaves) {
          this.audio.setTrack('boss');
          this.setBanner(`WARNING: ${BOSS_NAMES[(this.mission - 1) % BOSS_NAMES.length]}`, 2.6);
        }
      }
    }
  }

  private spawnWave(waveNum: number): void {
    const diff = 1 + (this.mission - 1) * 0.28;

    if (waveNum === 1) {
      // Scout MiG V-formation
      const count = 4 + Math.min(2, this.mission - 1);
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.42;
        this.spawnEnemy('mig', spread, -0.18 - Math.abs(spread) * 0.14, 0.92 + i * 0.08, i % 3, diff);
      }
    } else if (waveNum === 2) {
      // Fast interceptors + 1 destroyer ship on ocean surface
      for (let i = 0; i < 4; i++) {
        this.spawnEnemy('mig', -0.9 + i * 0.6, -0.25 + (i % 2) * 0.16, 0.95 + i * 0.12, 1, diff);
      }
      this.spawnEnemy('destroyer', -0.25 + Math.random() * 0.5, 0.16, 0.96, 0, diff);
    } else if (waveNum === 3) {
      // Heavy Assault Bombers + escort drones
      this.spawnEnemy('bomber', -0.45, -0.22, 0.96, 0, diff);
      this.spawnEnemy('bomber', 0.48, -0.12, 1.08, 1, diff);
      this.spawnEnemy('drone', 0, -0.34, 0.88, 2, diff);
      this.spawnEnemy('mig', -0.82, -0.08, 1.15, 0, diff);
      this.spawnEnemy('mig', 0.82, -0.08, 1.22, 1, diff);
    } else {
      // Boss Ace + escort drones
      this.spawnEnemy('ace', 0, -0.22, 0.88, 0, diff);
      this.spawnEnemy('drone', -0.65, -0.15, 0.96, 1, diff);
      this.spawnEnemy('drone', 0.65, -0.15, 0.96, 2, diff);
    }
  }

  private spawnEnemy(
    kind: EnemyKind,
    x: number,
    y: number,
    z: number,
    patternType: number,
    diff: number,
  ): void {
    const baseHp: Record<EnemyKind, number> = {
      mig: 22,
      drone: 14,
      bomber: 56,
      destroyer: 74,
      ace: 210,
    };
    const scoreMap: Record<EnemyKind, number> = {
      mig: 250,
      drone: 180,
      bomber: 650,
      destroyer: 850,
      ace: 3000,
    };

    const maxHp = Math.round(baseHp[kind] * diff);
    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: kind === 'destroyer' ? -0.06 : kind === 'ace' ? -0.18 : -0.16,
      hp: maxHp,
      maxHp,
      score: scoreMap[kind],
      fireTimer: kind === 'ace' ? 1.2 : 1.1 + Math.random() * 1.4,
      patternPhase: Math.random() * Math.PI * 2,
      patternType,
      hitFlash: 0,
      bank: 0,
      alive: true,
      leaving: false,
      isBoss: kind === 'ace',
      shotCount: 0,
      lockedProgress: 0,
    });
  }

  private updateLockOn(dt: number): void {
    const ch = this.getCrosshairPos();
    let best: Enemy | null = null;
    let bestDist = 48; // generous arcade lock-on cone

    for (const e of this.enemies) {
      if (!e.alive || e.z > 0.95) continue;
      const proj = this.project(e.x, e.y, e.z);
      const dist = Math.hypot(proj.sx - ch.x, proj.sy - ch.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = e;
      }
    }

    if (best) {
      if (this.lockTargetId !== best.id) {
        this.lockTargetId = best.id;
        this.lockProgress = 0.22;
        this.lockSoundPlayed = false;
      } else {
        this.lockProgress = Math.min(1, this.lockProgress + dt / this.getLockDuration());
      }

      if (this.lockProgress < 1) {
        this.audio.playLockTick(this.lockProgress);
      } else if (!this.lockSoundPlayed) {
        this.lockSoundPlayed = true;
        this.audio.playLockAcquired();
      }
    } else {
      this.lockTargetId = null;
      this.lockProgress = Math.max(0, this.lockProgress - dt * 2.5);
      this.lockSoundPlayed = false;
    }
  }

  private updateBullets(dt: number): void {
    for (const b of this.bullets) {
      if (!b.alive) continue;
      b.z += dt * 2.4;
      b.x = lerp(b.x, b.tx, clamp(dt * 8.5, 0, 1));
      b.y = lerp(b.y, b.ty, clamp(dt * 8.5, 0, 1));

      if (b.z > 1.05) {
        b.alive = false;
        continue;
      }

      // Check collision against enemy missiles/flak (can shoot down incoming fire!)
      let hitSomething = false;
      for (const p of this.enemyProjectiles) {
        if (!p.alive) continue;
        if (Math.abs(p.z - b.z) < 0.14 && Math.abs(p.x - b.x) < 0.18 && Math.abs(p.y - b.y) < 0.18) {
          p.alive = false;
          b.alive = false;
          hitSomething = true;
          const sp = this.project(p.x, p.y, p.z);
          this.spawnExplosion(sp.sx, sp.sy, false);
          this.addScore(p.kind === 'missile' ? 120 : 60, 'INTERCEPT!', sp.sx, sp.sy - 8, '#fde047');
          this.audio.playHit();
          break;
        }
      }
      if (hitSomething) continue;

      // Check collision against enemies
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const hitRadius = e.isBoss ? 0.28 : e.kind === 'bomber' || e.kind === 'destroyer' ? 0.24 : 0.19;
        if (Math.abs(e.z - b.z) < 0.15 && Math.abs(e.x - b.x) < hitRadius && Math.abs(e.y - b.y) < hitRadius) {
          b.alive = false;
          this.shotsHit++;
          this.damageEnemy(e, this.getCannonDamage(), false);
          break;
        }
      }

      if (!b.alive) continue;

      // Allow shooting supply crates to collect them at range
      for (const pk of this.pickups) {
        if (!pk.alive) continue;
        if (Math.abs(pk.z - b.z) < 0.18 && Math.abs(pk.x - b.x) < 0.18 && Math.abs(pk.y - b.y) < 0.22) {
          b.alive = false;
          this.collectPickup(pk);
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.alive);
  }

  private updatePlayerMissiles(dt: number): void {
    for (const m of this.playerMissiles) {
      if (!m.alive) continue;
      m.age += dt;
      m.z += dt * 1.45;

      const target = m.targetId !== null
        ? this.enemies.find((e) => e.id === m.targetId && e.alive) || null
        : null;

      if (target) {
        m.x = lerp(m.x, target.x, clamp(dt * 8.2, 0, 1));
        m.y = lerp(m.y, target.y, clamp(dt * 8.2, 0, 1));
        if (Math.abs(target.z - m.z) < 0.15 && Math.hypot(target.x - m.x, target.y - m.y) < 0.26) {
          m.alive = false;
          this.shotsHit++;
          this.damageEnemy(target, 56, true);
          this.shakeMag = Math.max(this.shakeMag, 4.5);
          continue;
        }
      }

      m.smokeTimer -= dt;
      if (m.smokeTimer <= 0) {
        m.smokeTimer = 0.025;
        const sp = this.project(m.x, m.y, m.z);
        this.particles.push({
          x: sp.sx,
          y: sp.sy,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.5) * 8,
          size: Math.max(2, 5 * sp.scale),
          life: 0,
          maxLife: 0.34,
          color: '#f1f5f9',
          kind: 'smoke',
        });
      }

      if (m.z > 1.08 || m.age > 2.4) {
        m.alive = false;
      }
    }
    this.playerMissiles = this.playerMissiles.filter((m) => m.alive);
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.patternPhase += dt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.kind === 'destroyer') {
        // Ships cruise slowly across the sea horizon
        e.z = Math.max(0.46, e.z + e.vz * dt);
        e.x += Math.sin(e.patternPhase * 0.45) * dt * 0.18;
      } else if (e.kind === 'ace') {
        // Boss weaves boldly at mid-range and performs strafing sweeps
        const targetZ = 0.36 + Math.sin(e.patternPhase * 0.7) * 0.12;
        e.z = lerp(e.z, targetZ, dt * 1.4);
        const prevX = e.x;
        e.x = Math.sin(e.patternPhase * 1.05) * 0.68 + Math.cos(e.patternPhase * 2.1) * 0.16;
        e.y = -0.22 + Math.sin(e.patternPhase * 1.6) * 0.18;
        e.bank = clamp((e.x - prevX) * 18, -1, 1);
      } else if (e.kind === 'bomber') {
        const targetZ = 0.42;
        e.z = lerp(e.z, targetZ, dt * 0.75);
        const prevX = e.x;
        e.x += Math.sin(e.patternPhase * 0.8 + e.patternType * 2) * dt * 0.28;
        e.y = -0.18 + Math.cos(e.patternPhase * 1.1) * 0.08;
        e.bank = clamp((e.x - prevX) * 14, -0.7, 0.7);
      } else {
        // MiGs & drones weave inward then bank out and loop back if still alive
        const targetZ = 0.32 + (e.id % 3) * 0.08;
        if (e.z > targetZ) {
          e.z -= dt * 0.28;
        } else {
          e.z = targetZ + Math.sin(e.patternPhase * 1.5) * 0.08;
        }
        const prevX = e.x;
        const speed = e.kind === 'drone' ? 1.9 : 1.15;
        e.x = clamp(e.x + Math.sin(e.patternPhase * speed + e.id) * dt * 0.55, -0.95, 0.95);
        e.y = clamp(e.y + Math.cos(e.patternPhase * 1.2 + e.id) * dt * 0.24, -0.45, 0.08);
        e.bank = clamp((e.x - prevX) * 20, -1, 1);
      }

      // Enemy firing logic
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.z < 0.86) {
        this.enemyFire(e);
        const baseCooldown = e.isBoss
          ? Math.max(0.75, 1.45 - this.mission * 0.1)
          : e.kind === 'destroyer'
          ? 2.2
          : e.kind === 'bomber'
          ? 1.9
          : 2.35;
        e.fireTimer = Math.max(0.65, baseCooldown + Math.random() * 0.8 - (this.mission - 1) * 0.1);
      }
    }

    this.enemies = this.enemies.filter((e) => e.alive);
  }

  private enemyFire(e: Enemy): void {
    const dx = this.playerX - e.x;
    const dy = (this.playerY * 0.65) - e.y;

    if (e.isBoss) {
      e.shotCount++;
      if (e.shotCount % 3 === 0) {
        // Boss fires homing missile!
        this.enemyProjectiles.push({
          x: e.x,
          y: e.y + 0.04,
          z: e.z - 0.04,
          vx: dx * 0.6,
          vy: dy * 0.6,
          vz: -0.48,
          kind: 'missile',
          hp: 1,
          age: 0,
          smokeTimer: 0,
          alive: true,
        });
      } else {
        // Triple flak burst spread
        for (let s = -1; s <= 1; s++) {
          this.enemyProjectiles.push({
            x: e.x + s * 0.08,
            y: e.y,
            z: e.z - 0.04,
            vx: dx * 0.72 + s * 0.24,
            vy: dy * 0.68,
            vz: -0.58,
            kind: 'flak',
            hp: 1,
            age: 0,
            smokeTimer: 0,
            alive: true,
          });
        }
      }
    } else if (e.kind === 'destroyer') {
      // SAM launch straight up from deck
      this.enemyProjectiles.push({
        x: e.x,
        y: e.y - 0.08,
        z: e.z - 0.04,
        vx: dx * 0.55,
        vy: -0.2,
        vz: -0.44,
        kind: 'missile',
        hp: 1,
        age: 0,
        smokeTimer: 0,
        alive: true,
      });
    } else if (e.kind === 'bomber') {
      this.enemyProjectiles.push({
        x: e.x - 0.08,
        y: e.y,
        z: e.z - 0.04,
        vx: dx * 0.58 - 0.14,
        vy: dy * 0.55,
        vz: -0.52,
        kind: 'flak',
        hp: 1,
        age: 0,
        smokeTimer: 0,
        alive: true,
      });
      this.enemyProjectiles.push({
        x: e.x + 0.08,
        y: e.y,
        z: e.z - 0.04,
        vx: dx * 0.58 + 0.14,
        vy: dy * 0.55,
        vz: -0.52,
        kind: 'flak',
        hp: 1,
        age: 0,
        smokeTimer: 0,
        alive: true,
      });
    } else {
      // Single flak shot from MiG / drone
      this.enemyProjectiles.push({
        x: e.x,
        y: e.y,
        z: e.z - 0.04,
        vx: dx * 0.65,
        vy: dy * 0.65,
        vz: -0.56,
        kind: Math.random() < 0.22 + this.mission * 0.05 ? 'missile' : 'flak',
        hp: 1,
        age: 0,
        smokeTimer: 0,
        alive: true,
      });
    }
  }

  private updateEnemyProjectiles(dt: number): void {
    let anyIncomingMissile = false;
    for (const p of this.enemyProjectiles) {
      if (!p.alive) continue;
      p.age += dt;
      p.z += p.vz * dt;

      if (p.kind === 'missile') {
        anyIncomingMissile = true;
        // Soft homing while still mid-range (gives player fair time to dodge/roll!)
        if (p.z > 0.24 && this.rollTimer <= 0) {
          p.vx = lerp(p.vx, (this.playerX - p.x) * 1.1, dt * 2.1);
          p.vy = lerp(p.vy, (this.playerY * 0.6 - p.y) * 1.1, dt * 2.1);
        }
        p.smokeTimer -= dt;
        if (p.smokeTimer <= 0) {
          p.smokeTimer = 0.045;
          const sp = this.project(p.x, p.y, p.z);
          this.particles.push({
            x: sp.sx,
            y: sp.sy,
            vx: 0,
            vy: -4,
            size: Math.max(2, 3 * sp.scale),
            life: 0,
            maxLife: 0.28,
            color: '#e2e8f0',
            kind: 'smoke',
          });
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.z <= 0.1) {
        p.alive = false;
        const dist = Math.hypot(p.x - this.playerX, p.y - this.playerY * 0.6);
        if (dist < (p.kind === 'missile' ? 0.25 : 0.2)) {
          if (this.invulnTimer <= 0) {
            this.damagePlayer(p.kind === 'missile' ? 22 : 12, p.kind === 'missile' ? 'MISSILE HIT!' : 'FLAK HIT!');
          } else {
            const ps = this.getPlayerScreenPos();
            this.addCallout('DODGED!', ps.x, ps.y - 20, '#48e58b');
          }
        }
      }
    }

    if (anyIncomingMissile && this.state === 'PLAYING') {
      this.audio.playIncomingAlarm();
    }

    this.enemyProjectiles = this.enemyProjectiles.filter((p) => p.alive);
  }

  private damageEnemy(enemy: Enemy, dmg: number, fromMissile: boolean): void {
    enemy.hp -= dmg;
    enemy.hitFlash = 0.11;
    const sp = this.project(enemy.x, enemy.y, enemy.z);

    // Impact sparks
    for (let i = 0; i < (fromMissile ? 8 : 4); i++) {
      this.particles.push({
        x: sp.sx + (Math.random() - 0.5) * 6,
        y: sp.sy + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 75,
        vy: (Math.random() - 0.5) * 75,
        size: 2,
        life: 0,
        maxLife: 0.24,
        color: i % 2 === 0 ? '#fff5cc' : '#ff9933',
        kind: 'spark',
      });
    }

    if (enemy.hp <= 0) {
      enemy.alive = false;
      this.kills++;
      this.missionKills++;
      if (fromMissile) this.missionMissileKills++;

      this.combo = Math.min(8, this.combo + 1);
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboTimer = 4.2;

      const pts = enemy.score * (fromMissile ? 1.5 : 1) * this.combo;
      this.addScore(
        Math.round(pts),
        fromMissile ? `LOCK +${Math.round(pts)}` : `+${Math.round(pts)}`,
        sp.sx,
        sp.sy - 10,
        fromMissile ? '#ffcf48' : '#ffffff',
      );

      this.spawnExplosion(sp.sx, sp.sy, enemy.isBoss || enemy.kind === 'bomber' || enemy.kind === 'destroyer');
      this.audio.playExplosion(enemy.isBoss || enemy.kind === 'bomber');
      this.gamepad.rumble(enemy.isBoss ? 0.95 : enemy.kind === 'bomber' ? 0.55 : 0.3, 0.4, enemy.isBoss ? 320 : 120);
      this.shakeMag = Math.max(this.shakeMag, enemy.isBoss ? 8 : enemy.kind === 'bomber' ? 5 : 3);
      this.hitstopTimer = enemy.isBoss ? 0.08 : 0.025;

      if (this.lockTargetId === enemy.id) {
        this.lockTargetId = null;
        this.lockProgress = 0;
        this.lockSoundPlayed = false;
      }

      // Drop supply parachute occasionally
      if (!enemy.isBoss && (enemy.kind === 'bomber' || enemy.kind === 'destroyer' || Math.random() < 0.28)) {
        const dropKind: PickupKind =
          this.hp < 55 && Math.random() < 0.45
            ? 'repair'
            : this.fuel < 50 && Math.random() < 0.5
            ? 'fuel'
            : 'missile';
        this.pickups.push({
          x: enemy.x,
          y: enemy.y,
          z: Math.max(0.35, enemy.z),
          vy: 0.06,
          kind: dropKind,
          age: 0,
          alive: true,
        });
      }

      // Boss killed -> dramatic chain explosions then carrier landing!
      if (enemy.isBoss) {
        this.bossDyingPos = { x: sp.sx, y: sp.sy };
        this.bossExplosionTimer = 0;
        this.enemyProjectiles = [];
        this.enemies = []; // clear remaining drones dramatically
        this.setBanner(`${BOSS_NAMES[(this.mission - 1) % BOSS_NAMES.length]} DOWN!`, 2.2);
      }
    } else {
      this.audio.playHit();
    }
  }

  private damagePlayer(dmg: number, label: string): void {
    this.hp = Math.max(0, this.hp - dmg);
    this.playerHitFlash = 0.24;
    this.invulnTimer = 0.85;
    this.shakeMag = Math.max(this.shakeMag, 7);
    this.combo = 1;
    const ps = this.getPlayerScreenPos();
    this.addCallout(label, ps.x, ps.y - 24, '#ff4d4d');
    this.audio.playPlayerDamage();
    this.gamepad.rumble(0.9, 0.7, 260);

    if (this.hp <= 0) {
      this.triggerGameOver();
    }
  }

  private updatePickups(dt: number): void {
    for (const pk of this.pickups) {
      if (!pk.alive) continue;
      pk.age += dt;
      pk.z -= dt * 0.14;
      pk.y += pk.vy * dt;

      if (pk.z < 0.22) {
        const dist = Math.hypot(pk.x - this.playerX, pk.y - this.playerY * 0.6);
        if (dist < 0.34) {
          this.collectPickup(pk);
          continue;
        }
      }

      if (pk.z < 0.06 || pk.y > 0.55) {
        pk.alive = false;
      }
    }
    this.pickups = this.pickups.filter((pk) => pk.alive);
  }

  private collectPickup(pk: Pickup): void {
    pk.alive = false;
    const sp = this.project(pk.x, pk.y, pk.z);
    if (pk.kind === 'missile') {
      this.missiles = Math.min(this.getMaxMissiles(), this.missiles + 3);
      this.addCallout('+3 MISSILES', sp.sx, sp.sy - 8, '#fde047');
    } else if (pk.kind === 'fuel') {
      this.fuel = Math.min(this.getMaxFuel(), this.fuel + 35);
      this.addCallout('+FUEL', sp.sx, sp.sy - 8, '#38bdf8');
    } else {
      this.hp = Math.min(this.getMaxHp(), this.hp + 30);
      this.addCallout('+REPAIR', sp.sx, sp.sy - 8, '#48e58b');
    }
    this.audio.playPickup();
  }

  private startCarrierLanding(): void {
    this.state = 'LANDING';
    this.landing = this.createFreshLanding();
    this.playerX = (Math.random() - 0.5) * 0.4;
    this.playerY = -0.2;
    this.bank = 0;
    this.rollTimer = 0;
    this.audio.setTrack('landing');
    this.setBanner('APPROACH CARRIER DECK', 2.4);
    this.emitHud();
  }

  private updateLanding(dt: number): void {
    this.landing.timer += dt;

    if (this.landing.phase === 'APPROACH') {
      // Gentle steering & throttle control during nostalgic carrier landing mini-game
      let moveX = 0;
      let throttle = 0;
      if (this.input.left) moveX -= 1;
      if (this.input.right) moveX += 1;
      if (this.input.up) throttle += 1;
      if (this.input.down) throttle -= 1;

      if (moveX === 0 && throttle === 0 && this.input.joyActive) {
        moveX = this.input.joyX;
        throttle = -this.input.joyY;
      } else if (moveX === 0 && throttle === 0 && (Math.abs(this.gpFrame.moveX) > 0.01 || Math.abs(this.gpFrame.moveY) > 0.01)) {
        moveX = this.gpFrame.moveX;
        throttle = -this.gpFrame.moveY;
      } else if (this.input.pointerActive && moveX === 0 && throttle === 0) {
        moveX = clamp((this.input.pointerX - this.playerX) * 3, -1, 1);
        throttle = clamp((this.playerY - this.input.pointerY) * 2.5, -1, 1);
      }

      this.playerX = clamp(this.playerX + moveX * dt * 0.92, -0.78, 0.78);
      this.landing.speed = clamp(this.landing.speed + throttle * dt * 0.42, 0.18, 1.0);
      this.playerY = clamp(lerp(this.playerY, (0.55 - this.landing.speed) * 0.9, dt * 3.5), -0.45, 0.35);
      this.bank = lerp(this.bank, moveX * 0.42, dt * 7);

      // Carrier glides gently across horizon for exciting lineup
      this.landing.guideX = VIEW_W / 2 + Math.sin(this.landing.timer * 0.85) * 26;
      this.landing.guideY = 114;
      this.landing.progress = clamp(this.landing.timer / 5.4, 0, 1);

      if (this.landing.progress >= 1) {
        const ps = this.getPlayerScreenPos();
        const errX = Math.abs(ps.x - this.landing.guideX);
        const speedOk = this.landing.speed >= 0.42 && this.landing.speed <= 0.72;

        let grade: LandingGrade;
        let bonus: number;
        if (errX < 18 && speedOk) {
          grade = 'PERFECT TRAP';
          bonus = 5000;
        } else if (errX < 36 && this.landing.speed >= 0.3 && this.landing.speed <= 0.84) {
          grade = 'WIRE CATCH';
          bonus = 2500;
        } else if (errX < 56) {
          grade = 'HARD DECK';
          bonus = 1000;
        } else {
          grade = 'BOLTER';
          bonus = 500;
        }

        this.landing.grade = grade;
        this.landing.bonus = bonus;
        this.landing.feedbackText = grade;
        this.landing.phase = 'TOUCHDOWN';
        this.landing.timer = 0;

        this.shakeMag = grade === 'HARD DECK' ? 6 : 3;
        this.gamepad.rumble(grade === 'HARD DECK' ? 0.75 : 0.4, 0.3, 180);
        this.audio.playLandingCatch(grade === 'PERFECT TRAP');
        this.addCallout(`${grade}! +${bonus}`, VIEW_W / 2, 74, grade === 'PERFECT TRAP' ? '#fde047' : '#48e58b');
      }
    } else if (this.landing.phase === 'TOUCHDOWN') {
      // Deck tire steam/sparks
      if (Math.random() < 0.7) {
        const ps = this.getPlayerScreenPos();
        this.particles.push({
          x: ps.x + (Math.random() - 0.5) * 26,
          y: ps.y + 8,
          vx: (Math.random() - 0.5) * 40,
          vy: -12,
          size: 4,
          life: 0,
          maxLife: 0.38,
          color: '#e5e7eb',
          kind: 'steam',
        });
      }

      if (this.landing.timer >= 1.35) {
        this.completeMission();
      }
    }
  }

  private completeMission(): void {
    const missionBonus = 2000 * this.mission;
    const maxMissionCredits = Math.round(20 * Math.pow(1.05, this.mission - 1));
    const landingFactor =
      this.landing.grade === 'PERFECT TRAP'
        ? 1
        : this.landing.grade === 'WIRE CATCH'
        ? 0.75
        : this.landing.grade === 'HARD DECK'
        ? 0.5
        : 0.25;
    const clearCredits = Math.min(maxMissionCredits, Math.max(1, Math.round(maxMissionCredits * landingFactor)));
    this.credits += clearCredits;
    this.runCreditsEarned += clearCredits;
    this.missionCreditsEarned = clearCredits;
    this.score += this.landing.bonus + missionBonus;
    this.saveHighScore();
    this.saveUpgrades();

    // Auto-save progress ready for the next mission
    this.saveGame({
      mission: this.mission + 1,
      wave: 1,
      hp: Math.min(this.getMaxHp(), this.hp + Math.round(this.getMaxHp() * 0.35)),
      fuel: this.getMaxFuel(),
      missiles: this.getMaxMissiles(),
    });

    this.missionStats = {
      mission: this.mission,
      missionName: this.getPalette().name,
      kills: this.missionKills,
      missileKills: this.missionMissileKills,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      accuracy: this.shotsFired > 0 ? Math.min(100, Math.round((this.shotsHit / this.shotsFired) * 100)) : 100,
      landingGrade: this.landing.grade,
      landingBonus: this.landing.bonus,
      missionBonus,
      creditsEarned: this.missionCreditsEarned,
      totalScore: this.score,
    };

    this.state = 'MISSION_CLEAR';
    this.bannerText = '';
    this.emitHud();
  }

  private triggerGameOver(): void {
    const ps = this.getPlayerScreenPos();
    this.spawnExplosion(ps.x, ps.y, true);
    this.saveHighScore();
    this.saveUpgrades();
    this.clearSavedGame();
    this.state = 'GAME_OVER';
    this.bannerText = '';
    this.audio.setTrack('gameover');
    this.emitHud();
  }

  private addScore(points: number, label: string, x: number, y: number, color: string): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewHighScore = true;
    }
    this.addCallout(label, x, y, color);
  }

  private saveHighScore(): void {
    if (this.score >= this.highScore) {
      this.highScore = this.score;
      try {
        window.localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  private addCallout(text: string, x: number, y: number, color: string): void {
    this.callouts.push({
      text,
      x: clamp(x, 30, VIEW_W - 30),
      y: clamp(y, 16, PLAY_H - 16),
      color,
      life: 0,
      maxLife: 0.95,
    });
  }

  private spawnExplosion(x: number, y: number, large: boolean): void {
    // Expanding shockwave ring
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: large ? 10 : 6,
      life: 0,
      maxLife: large ? 0.42 : 0.28,
      color: '#fff6cc',
      kind: 'ring',
    });

    const count = large ? 18 : 10;
    const colors = ['#fffde0', '#ffe066', '#ff8c24', '#e03c28'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (large ? 48 : 30) + Math.random() * (large ? 75 : 45);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: (large ? 4 : 3) + Math.random() * 4,
        life: 0,
        maxLife: 0.28 + Math.random() * (large ? 0.35 : 0.2),
        color: colors[i % colors.length],
        kind: i % 3 === 0 ? 'debris' : 'fire',
      });
    }

    // Lingering smoke puffs
    for (let i = 0; i < (large ? 6 : 3); i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 16,
        vy: -14 - Math.random() * 14,
        size: large ? 7 : 5,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.3,
        color: '#2e2b33',
        kind: 'smoke',
      });
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'debris') {
        p.vy += 110 * dt;
      } else if (p.kind === 'ring') {
        p.size += (85) * dt;
      } else if (p.kind === 'fire') {
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
  }

  private updateCallouts(dt: number): void {
    for (const c of this.callouts) {
      c.life += dt;
      c.y -= 18 * dt;
    }
    this.callouts = this.callouts.filter((c) => c.life < c.maxLife);
  }

  // --- Render Loop ---
  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(DPI_SCALE, 0, 0, DPI_SCALE, 0, 0);

    // Screen shake offset (snapped to half-logical pixel = 1 buffer pixel)
    if (this.shakeMag > 0.2) {
      ctx.translate(
        Math.round((Math.random() - 0.5) * this.shakeMag * 2) / 2,
        Math.round((Math.random() - 0.5) * this.shakeMag * 2) / 2,
      );
    }

    const palette = this.getPalette();
    const isTitle = this.state === 'TITLE';
    const horizonY = Math.round((HORIZON_BASE_Y - this.playerY * 22) * 2) / 2;
    const rollRad = -this.bank * 0.085;

    // Always clear the entire pixel buffer so no cockpit HUD pixels persist when returning to TITLE
    ctx.fillStyle = palette.seaDark;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // 1. Sky, slatted retro sun, mountains & perspective sea
    drawSkyAndSea(
      ctx,
      palette,
      horizonY,
      rollRad,
      this.scrollZ,
      this.headingX,
      this.time,
      this.lightningFlash,
      isTitle ? VIEW_H : PLAY_H,
    );

    // 2. Parallax clouds (sorted back-to-front)
    const sortedClouds = [...this.clouds].sort((a, b) => b.z - a.z);
    for (const c of sortedClouds) {
      const p = this.project(c.x, c.y, c.z);
      if (p.sy < PLAY_H && p.sy > -20) {
        drawCloud(ctx, p.sx, p.sy, c.w * p.scale * 1.15, c.h * p.scale * 1.15, palette);
      }
    }

    // 3. Aircraft Carrier Deck on Title distant silhouette, Launch, or Landing
    if (this.state === 'LAUNCH') {
      const deckProg = clamp(1 - Math.max(0, this.launchTimer - 0.9) / 1.35, 0, 1);
      drawCarrierDeck(ctx, VIEW_W / 2, horizonY, deckProg, this.time, true);
    } else if (this.state === 'LANDING') {
      const cx = VIEW_W / 2 + (this.landing.guideX - VIEW_W / 2) * 0.7;
      drawCarrierDeck(ctx, cx, horizonY, clamp(this.landing.progress, 0.08, 1), this.time, false);
    }

    // 4. Enemies (back-to-front painter's sort)
    const sortedEnemies = [...this.enemies].sort((a, b) => b.z - a.z);
    for (const e of sortedEnemies) {
      if (!e.alive) continue;
      const p = this.project(e.x, e.y, e.z);
      drawEnemy(ctx, e, p.sx, p.sy, p.scale * 1.15, this.time, palette.ambientRim);

      // Boss / heavy mini health bar directly beneath sprite
      if ((e.kind === 'bomber' || e.kind === 'destroyer') && e.hp < e.maxHp) {
        const bw = 26 * Math.min(1, p.scale);
        const bx = Math.round((p.sx - bw / 2) * 2) / 2;
        const by = Math.round((p.sy + 12 * p.scale) * 2) / 2;
        ctx.fillStyle = '#0e111a';
        ctx.fillRect(bx - 0.5, by - 0.5, bw + 1, 3.5);
        ctx.fillStyle = '#ffcf48';
        ctx.fillRect(bx, by, bw * (e.hp / e.maxHp), 2.5);
        ctx.fillStyle = '#fff8c9';
        ctx.fillRect(bx, by, bw * (e.hp / e.maxHp), 0.8);
      }
    }

    // 5. Supply Parachutes
    for (const pk of this.pickups) {
      if (!pk.alive) continue;
      const p = this.project(pk.x, pk.y, pk.z);
      drawPickup(ctx, p.sx, p.sy, p.scale, pk.kind, this.time);
    }

    // 6. Player Vulcan Tracers (crisp hi-DPI glow streaks)
    for (const b of this.bullets) {
      if (!b.alive) continue;
      const p = this.project(b.x, b.y, b.z);
      const sz = Math.max(1.5, 3.6 * p.scale);
      const bx = Math.round(p.sx * 2) / 2;
      const by = Math.round(p.sy * 2) / 2;
      ctx.fillStyle = 'rgba(255, 110, 36, 0.35)';
      ctx.fillRect(bx - sz * 0.9, by - sz * 0.7, sz * 1.8, sz * 2.4);
      ctx.fillStyle = '#ff8c24';
      ctx.fillRect(bx - sz / 2, by - sz / 2, sz, sz * 1.8);
      ctx.fillStyle = '#fffde8';
      ctx.fillRect(bx - sz * 0.25, by - sz * 0.45, Math.max(0.8, sz * 0.5), sz * 1.1);
    }

    // 7. Player Sidewinder Missiles (hi-DPI body + flare)
    for (const m of this.playerMissiles) {
      if (!m.alive) continue;
      const p = this.project(m.x, m.y, m.z);
      const r = Math.max(1.5, 3.2 * p.scale);
      const mx = Math.round(p.sx * 2) / 2;
      const my = Math.round(p.sy * 2) / 2;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(mx - r * 0.45, my - r, r * 0.9, r * 1.9);
      ctx.fillStyle = '#e03e22';
      ctx.fillRect(mx - r * 0.45, my - r, r * 0.9, r * 0.45);
      ctx.fillStyle = '#ff8826';
      ctx.fillRect(mx - r * 0.5, my + r * 0.85, r, Math.max(1.5, r * 0.9));
      ctx.fillStyle = '#fffde0';
      ctx.fillRect(mx - r * 0.25, my + r * 0.85, r * 0.5, Math.max(1, r * 0.5));
    }

    // 8. Enemy Flak & Homing Missiles (multi-ring high-color ordnance)
    for (const ep of this.enemyProjectiles) {
      if (!ep.alive) continue;
      const p = this.project(ep.x, ep.y, ep.z);
      const r = Math.max(1.8, (ep.kind === 'missile' ? 4.4 : 3.4) * p.scale * 1.15);
      const ex = Math.round(p.sx * 2) / 2;
      const ey = Math.round(p.sy * 2) / 2;
      if (ep.kind === 'missile') {
        const flash = Math.floor(this.time * 24) % 2 === 0;
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = flash ? '#ff3b30' : '#ffcf48';
        ctx.beginPath();
        ctx.arc(ex, ey, r * 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = flash ? '#ff3b30' : '#ffbe3d';
        ctx.beginPath();
        ctx.arc(ex, ey, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fffde8';
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(0.8, r * 0.38), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#ff5f24';
        ctx.beginPath();
        ctx.arc(ex, ey, r * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#ff5f24';
        ctx.beginPath();
        ctx.arc(ex, ey, r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff6c2';
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(0.8, r * 0.42), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 9. Targeting Crosshair & Lock-On Diamond
    if (this.state === 'PLAYING') {
      const ch = this.getCrosshairPos();
      drawCrosshair(ctx, ch.x, ch.y, this.input.fire || this.input.pointerFire || this.input.virtualFire || this.gpFrame.fire);

      if (this.lockTargetId !== null) {
        const target = this.enemies.find((e) => e.id === this.lockTargetId && e.alive);
        if (target) {
          const tp = this.project(target.x, target.y, target.z);
          drawLockReticle(ctx, tp.sx, tp.sy, this.lockProgress, this.time);
        }
      }
    }

    // 10. Landing Glidepath Guide Box
    if (this.state === 'LANDING' && this.landing.phase === 'APPROACH') {
      const ps = this.getPlayerScreenPos();
      drawLandingGuide(ctx, this.landing.guideX, this.landing.guideY, ps.x, ps.y, this.landing.speed, this.time);
    }

    // 11. Subtle Mach speed streaks along screen edges when boosting or launching
    if (this.state === 'LAUNCH' || (this.state === 'PLAYING' && this.input.up)) {
      ctx.save();
      ctx.strokeStyle = palette.ambientRim;
      ctx.lineWidth = 0.75;
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const t = ((this.time * 4.5 + i * 0.37) % 1);
        const sx = VIEW_W / 2 + side * (58 + t * 110);
        const sy = horizonY + (i - 3.5) * 14 + t * (i % 2 === 0 ? 12 : -8);
        ctx.globalAlpha = (1 - t) * 0.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + side * (10 + t * 14), sy + (sy - horizonY) * 0.08);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 12. Player F-14 Tomcat
    if (this.state !== 'GAME_OVER') {
      const ps = this.getPlayerScreenPos();
      const rollAngle = this.rollTimer > 0
        ? (1 - this.rollTimer / ROLL_DURATION_SEC) * Math.PI * 2
        : 0;
      const jetScale = this.state === 'TITLE'
        ? 1.18
        : this.state === 'LAUNCH'
        ? lerp(1.32, 1.0, clamp(this.launchTimer / 2.2, 0, 1))
        : 1.05;
      drawPlayerJet(
        ctx,
        ps.x,
        ps.y,
        this.bank,
        rollAngle,
        jetScale,
        this.time,
        this.playerHitFlash,
        this.invulnTimer > 0 && this.rollTimer <= 0,
        this.state === 'LAUNCH' || (this.state === 'PLAYING' && (this.input.up || this.input.joyY < -0.5 || this.gpFrame.moveY < -0.5)),
        palette.ambientRim,
      );
    }

    // 13. High-color Particles & Shockwave Explosions
    for (const p of this.particles) {
      const alpha = clamp(1 - p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = p.kind === 'smoke' ? alpha * 0.58 : alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6 * alpha + 0.5;
        ctx.beginPath();
        ctx.arc(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'fire' || p.kind === 'smoke' || p.kind === 'steam') {
        const rad = Math.max(0.8, p.size * 0.55 * (p.kind === 'fire' ? alpha + 0.35 : 0.9 + (1 - alpha) * 0.5));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, rad, 0, Math.PI * 2);
        ctx.fill();
        if (p.kind === 'fire' && alpha > 0.45) {
          ctx.fillStyle = '#fffde8';
          ctx.beginPath();
          ctx.arc(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, rad * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = p.color;
        const sz = Math.max(0.75, p.size);
        ctx.fillRect(Math.round((p.x - sz / 2) * 2) / 2, Math.round((p.y - sz / 2) * 2) / 2, sz, sz);
      }
    }
    ctx.globalAlpha = 1;

    // 14. Crisp hi-DPI Floating Score Callouts
    ctx.font = 'bold 6.5px monospace';
    ctx.textAlign = 'center';
    for (const c of this.callouts) {
      const alpha = clamp(1 - (c.life / c.maxLife) * 0.85, 0, 1);
      ctx.globalAlpha = alpha;
      const cx = Math.round(c.x * 2) / 2;
      const cy = Math.round(c.y * 2) / 2;
      ctx.fillStyle = '#0c0814';
      ctx.fillText(c.text, cx + 0.5, cy + 0.5);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, cx, cy);
    }
    ctx.globalAlpha = 1;

    // 15. Crisp High-Color Event Banner (Wave / Boss / Launch)
    if (this.bannerText && this.state !== 'TITLE' && this.state !== 'MISSION_CLEAR' && this.state !== 'GAME_OVER') {
      ctx.save();
      ctx.font = 'bold 8.5px monospace';
      ctx.textAlign = 'center';
      const by = 32;
      ctx.fillStyle = 'rgba(10, 14, 24, 0.82)';
      ctx.fillRect(VIEW_W / 2 - 112, by - 10, 224, 15);
      ctx.fillStyle = '#ffcf48';
      ctx.fillRect(VIEW_W / 2 - 112, by - 10, 224, 0.8);
      ctx.fillRect(VIEW_W / 2 - 112, by + 4.2, 224, 0.8);
      ctx.fillStyle = '#0c0814';
      ctx.fillText(this.bannerText, VIEW_W / 2 + 0.5, by + 1);
      ctx.fillStyle = '#fff6d1';
      ctx.fillText(this.bannerText, VIEW_W / 2, by + 0.5);
      ctx.restore();
    }

    // 16. Missile Warning Side Chevrons during active combat
    const incoming = this.enemyProjectiles.some((p) => p.kind === 'missile' && p.alive);
    if (incoming && this.state === 'PLAYING' && Math.floor(this.time * 12) % 2 === 0) {
      ctx.fillStyle = '#ff3b30';
      ctx.fillRect(4, 62, 4, 22);
      ctx.fillRect(VIEW_W - 8, 62, 4, 22);
      ctx.fillStyle = '#ffe0a3';
      ctx.fillRect(5, 64, 2, 18);
      ctx.fillRect(VIEW_W - 7, 64, 2, 18);
    }

    // 17. Damage Red Screen Vignette Flash
    if (this.playerHitFlash > 0) {
      ctx.fillStyle = `rgba(255, 48, 36, ${this.playerHitFlash * 1.15})`;
      ctx.fillRect(0, 0, VIEW_W, PLAY_H);
    }

    // 17. Bottom 8-Bit Cockpit Console (never drawn on Main Menu)
    if (this.state !== 'TITLE') {
      drawCockpitConsole(
        ctx,
        this.hp,
        this.getMaxHp(),
        this.fuel,
        this.getMaxFuel(),
        this.missiles,
        this.getMaxMissiles(),
        this.rollCooldown,
        this.getRollCooldownMax(),
        this.enemies,
        this.playerX,
        incoming,
        this.time,
        this.state === 'LANDING',
        this.landing.speed,
      );
    }

    ctx.restore();
  }

  private emitHud(): void {
    const boss = this.enemies.find((e) => e.isBoss && e.alive);
    const incomingWarning = this.enemyProjectiles.some((p) => p.kind === 'missile' && p.alive);
    this.onHudUpdate({
      state: this.state,
      score: Math.round(this.score),
      highScore: Math.round(this.highScore),
      isNewHighScore: this.isNewHighScore,
      credits: this.credits,
      runCreditsEarned: this.runCreditsEarned,
      upgrades: { ...this.upgrades },
      savedGame: this.savedGame ? { ...this.savedGame } : null,
      mission: this.mission,
      missionName: this.getPalette().name,
      wave: this.wave,
      totalWaves: this.totalWaves,
      hp: Math.round(this.hp),
      maxHp: this.getMaxHp(),
      fuel: Math.round(this.fuel),
      maxFuel: this.getMaxFuel(),
      missiles: this.missiles,
      maxMissiles: this.getMaxMissiles(),
      combo: this.combo,
      maxCombo: this.maxCombo,
      kills: this.kills,
      lockTargetId: this.lockTargetId,
      lockProgress: this.lockProgress,
      rollCooldown: this.rollCooldown,
      bossName: boss ? BOSS_NAMES[(this.mission - 1) % BOSS_NAMES.length] : null,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      incomingWarning,
      muted: this.audio.muted,
      musicMuted: this.audio.musicMuted,
      scanlines: this.scanlines,
      bannerText: this.bannerText,
      missionStats: this.missionStats,
      landingSpeed: this.landing.speed,
      landingProgress: this.landing.progress,
      landingStatus: this.landing.feedbackText,
      gamepadConnected: this.gpFrame.connected,
      gamepadName: this.gpFrame.name,
    });
  }
}
