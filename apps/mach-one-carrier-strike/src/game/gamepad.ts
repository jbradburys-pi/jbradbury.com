// Xbox One / Standard Web Gamepad API manager with radial deadzone, edge detection & dual-rumble haptics

export interface GamepadFrame {
  connected: boolean;
  name: string;
  moveX: number; // -1..1
  moveY: number; // -1..1
  fire: boolean; // A or RT held
  missilePressed: boolean; // X or RB just pressed
  rollPressed: boolean; // B or LB just pressed
  startPressed: boolean; // Menu/Start just pressed
  backPressed: boolean; // View/Back just pressed
  confirmPressed: boolean; // A just pressed (for menus/launch/next mission)
}

const DEADZONE = 0.15;

export class GamepadManager {
  public connected = false;
  public name = '';

  private prevMissile = false;
  private prevRoll = false;
  private prevStart = false;
  private prevBack = false;
  private prevConfirm = false;
  private activeIndex: number | null = null;

  private onConnected = (e: GamepadEvent): void => {
    this.activeIndex = e.gamepad.index;
    this.connected = true;
    this.name = this.formatName(e.gamepad.id);
  };

  private onDisconnected = (e: GamepadEvent): void => {
    if (this.activeIndex === e.gamepad.index) {
      this.activeIndex = null;
      this.connected = false;
      this.name = '';
      this.resetLatches();
    }
  };

  public attach(): void {
    window.addEventListener('gamepadconnected', this.onConnected);
    window.addEventListener('gamepaddisconnected', this.onDisconnected);
  }

  public detach(): void {
    window.removeEventListener('gamepadconnected', this.onConnected);
    window.removeEventListener('gamepaddisconnected', this.onDisconnected);
    this.connected = false;
    this.name = '';
    this.activeIndex = null;
    this.resetLatches();
  }

  private resetLatches(): void {
    this.prevMissile = false;
    this.prevRoll = false;
    this.prevStart = false;
    this.prevBack = false;
    this.prevConfirm = false;
  }

  private formatName(id: string): string {
    const lower = id.toLowerCase();
    if (lower.includes('xbox')) return 'Xbox Controller';
    if (lower.includes('xinput')) return 'Xbox Controller';
    if (lower.includes('dualsense') || lower.includes('dualshock') || lower.includes('playstation')) {
      return 'PlayStation Controller';
    }
    const clean = id.replace(/\s*\([^)]*\)\s*/g, '').trim();
    return clean.slice(0, 24) || 'Gamepad';
  }

  private getActiveGamepad(): Gamepad | null {
    if (typeof navigator.getGamepads !== 'function') return null;
    const pads = navigator.getGamepads();
    if (this.activeIndex !== null && pads[this.activeIndex]?.connected) {
      return pads[this.activeIndex];
    }
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) {
        this.activeIndex = p.index;
        this.connected = true;
        this.name = this.formatName(p.id);
        return p;
      }
    }
    if (this.connected) {
      this.connected = false;
      this.name = '';
      this.activeIndex = null;
      this.resetLatches();
    }
    return null;
  }

  private isPressed(gp: Gamepad, idx: number, threshold = 0.35): boolean {
    const btn = gp.buttons[idx];
    return !!btn && (btn.pressed || btn.value >= threshold);
  }

  public poll(): GamepadFrame {
    const gp = this.getActiveGamepad();
    if (!gp) {
      return {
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
    }

    // Radial deadzone on Xbox One Left Stick (axes 0 & 1)
    const rawX = gp.axes[0] ?? 0;
    const rawY = gp.axes[1] ?? 0;
    const mag = Math.hypot(rawX, rawY);
    let stickX = 0;
    let stickY = 0;
    if (mag > DEADZONE) {
      const scaled = Math.min(1, (mag - DEADZONE) / (1 - DEADZONE));
      stickX = (rawX / mag) * scaled;
      stickY = (rawY / mag) * scaled;
    }

    // D-Pad fallback (Standard mapping: 12=Up, 13=Down, 14=Left, 15=Right)
    const dLeft = this.isPressed(gp, 14) ? -1 : 0;
    const dRight = this.isPressed(gp, 15) ? 1 : 0;
    const dUp = this.isPressed(gp, 12) ? -1 : 0;
    const dDown = this.isPressed(gp, 13) ? 1 : 0;

    const moveX = Math.abs(stickX) > 0.05 ? stickX : dLeft + dRight;
    const moveY = Math.abs(stickY) > 0.05 ? stickY : dUp + dDown;

    // Xbox One Standard Mapping:
    // A (0) or RT (7) = Vulcan Cannon Fire
    // X (2) or RB (5) = Lock-On Missile
    // B (1) or LB (4) = Barrel Roll Dodge
    // Menu/Start (9) = Pause / Resume / Start
    // View/Back (8) = Return to Title / Skip Launch
    const aBtn = this.isPressed(gp, 0);
    const rtBtn = this.isPressed(gp, 7, 0.25);
    const fire = aBtn || rtBtn;

    const missile = this.isPressed(gp, 2) || this.isPressed(gp, 5);
    const roll = this.isPressed(gp, 1) || this.isPressed(gp, 4);
    const start = this.isPressed(gp, 9);
    const back = this.isPressed(gp, 8);

    const frame: GamepadFrame = {
      connected: true,
      name: this.name,
      moveX: Math.max(-1, Math.min(1, moveX)),
      moveY: Math.max(-1, Math.min(1, moveY)),
      fire,
      missilePressed: missile && !this.prevMissile,
      rollPressed: roll && !this.prevRoll,
      startPressed: start && !this.prevStart,
      backPressed: back && !this.prevBack,
      confirmPressed: aBtn && !this.prevConfirm,
    };

    this.prevMissile = missile;
    this.prevRoll = roll;
    this.prevStart = start;
    this.prevBack = back;
    this.prevConfirm = aBtn;

    return frame;
  }

  public rumble(strong: number, weak: number, durationMs: number): void {
    const gp = this.getActiveGamepad();
    const actuator = gp?.vibrationActuator as
      | {
          playEffect?: (
            type: string,
            params: {
              startDelay?: number;
              duration: number;
              weakMagnitude: number;
              strongMagnitude: number;
            },
          ) => Promise<unknown>;
        }
      | undefined;
    if (!actuator || typeof actuator.playEffect !== 'function') return;
    try {
      void actuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: Math.max(20, Math.min(600, durationMs)),
        weakMagnitude: Math.max(0, Math.min(1, weak)),
        strongMagnitude: Math.max(0, Math.min(1, strong)),
      });
    } catch {
      // Ignore unsupported browsers / permission errors
    }
  }
}
