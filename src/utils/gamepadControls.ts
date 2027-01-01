import { createEmptyManualInput, hasActiveManualInput, type ManualInput } from './skirmishEngine';

export const GAMEPAD_BUTTONS = {
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  LB: 4,
  RB: 5,
  LT: 6,
  RT: 7,
  VIEW: 8,
  MENU: 9,
  L_STICK: 10,
  R_STICK: 11,
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
} as const;

export const GAMEPAD_DEFAULTS = {
  leftStickDeadzone: 0.18,
  rightStickDeadzone: 0.2,
  triggerThreshold: 0.25,
} as const;

export interface GamepadButtonLike {
  pressed?: boolean;
  value?: number;
}

export interface GamepadRumbleActuatorLike {
  playEffect?: (
    type: 'dual-rumble',
    params?: {
      startDelay?: number;
      duration?: number;
      weakMagnitude?: number;
      strongMagnitude?: number;
    }
  ) => Promise<unknown> | unknown;
}

export interface GamepadLike {
  id?: string;
  index?: number;
  connected?: boolean;
  mapping?: string;
  axes?: readonly number[];
  buttons?: readonly (GamepadButtonLike | undefined)[];
  vibrationActuator?: GamepadRumbleActuatorLike | null;
}

export interface GamepadEdgeState {
  view: boolean;
  menu: boolean;
}

export interface MappedGamepadResult {
  input: ManualInput;
  hasActiveInput: boolean;
  exitPressed: boolean;
  menuPressed: boolean;
  rawButtons: GamepadEdgeState;
}

export function createEmptyGamepadEdgeState(): GamepadEdgeState {
  return { view: false, menu: false };
}

export function isXboxGamepadId(id: string | undefined): boolean {
  if (!id) return false;
  return /xbox|xinput|045e/i.test(id);
}

export function formatGamepadLabel(id: string | undefined): string {
  if (isXboxGamepadId(id)) return 'Xbox Controller';
  return 'Gamepad';
}

export function getGamepadHintText(label: string): string {
  const prefix = label.trim() ? label.trim().toUpperCase() : 'GAMEPAD';
  return `${prefix}: LS MOVE · RS AIM/FIRE · RT FIRE · VIEW EXIT`;
}

/**
 * Applies a radial deadzone and remaps the remaining stick range smoothly to 0..1.
 * Prevents idle stick drift from triggering movement or hijacking AUTO mode.
 */
export function applyRadialDeadzone(
  rawX: number | undefined,
  rawY: number | undefined,
  deadzone: number
): { x: number; y: number; magnitude: number; active: boolean } {
  const x = typeof rawX === 'number' && Number.isFinite(rawX) ? rawX : 0;
  const y = typeof rawY === 'number' && Number.isFinite(rawY) ? rawY : 0;
  const clampedDeadzone = Math.max(0, Math.min(0.85, deadzone));
  const dist = Math.hypot(x, y);

  if (dist <= clampedDeadzone) {
    return { x: 0, y: 0, magnitude: 0, active: false };
  }

  const clampedDist = Math.min(1, dist);
  const magnitude = Math.min(1, (clampedDist - clampedDeadzone) / (1 - clampedDeadzone));
  const nx = x / dist;
  const ny = y / dist;
  return {
    x: nx * magnitude,
    y: ny * magnitude,
    magnitude,
    active: true,
  };
}

function isButtonPressed(
  buttons: readonly (GamepadButtonLike | undefined)[] | undefined,
  index: number,
  threshold = 0.5
): boolean {
  const btn = buttons?.[index];
  if (!btn) return false;
  if (btn.pressed) return true;
  return typeof btn.value === 'number' && Number.isFinite(btn.value) && btn.value >= threshold;
}

function isTriggerPressed(
  buttons: readonly (GamepadButtonLike | undefined)[] | undefined,
  index: number,
  threshold = GAMEPAD_DEFAULTS.triggerThreshold
): boolean {
  const btn = buttons?.[index];
  if (!btn) return false;
  if (typeof btn.value === 'number' && Number.isFinite(btn.value)) {
    return btn.value >= threshold;
  }
  return Boolean(btn.pressed);
}

/**
 * Picks the best active controller from navigator.getGamepads().
 * Prefers Xbox/XInput or standard-mapped controllers, falling back to the
 * first connected device with at least two analog axes.
 */
export function selectActiveGamepad<T extends GamepadLike>(
  gamepads: ArrayLike<T | null | undefined> | null | undefined
): T | null {
  if (!gamepads || gamepads.length === 0) return null;

  let standardFallback: T | null = null;
  let genericFallback: T | null = null;

  for (let i = 0; i < gamepads.length; i += 1) {
    const pad = gamepads[i];
    if (!pad || pad.connected === false) continue;
    const hasAxes = (pad.axes?.length ?? 0) >= 2;
    const hasButtons = (pad.buttons?.length ?? 0) > 0;
    if (!hasAxes && !hasButtons) continue;

    if (isXboxGamepadId(pad.id)) {
      return pad;
    }
    if (pad.mapping === 'standard' && !standardFallback) {
      standardFallback = pad;
    } else if (!genericFallback) {
      genericFallback = pad;
    }
  }

  return standardFallback ?? genericFallback;
}

/**
 * Maps an Xbox One / standard W3C Gamepad snapshot to Skirmish's ManualInput.
 * - Left Stick (LS): analog directional move & thrust
 * - Right Stick (RS): analog 360° aim & auto-fire
 * - D-Pad: left/right turn, up thrust, down brake
 * - RT / A / X: fire
 * - LT / B: brake
 * - LB / RB: thrust
 * - View (Back): rising-edge exit in fullscreen Play mode
 * - Menu (Start): rising-edge restart when all waves are complete
 */
export function mapGamepadToInput(
  pad: GamepadLike | null | undefined,
  prevButtons: GamepadEdgeState = createEmptyGamepadEdgeState()
): MappedGamepadResult {
  const input = createEmptyManualInput();
  if (!pad || pad.connected === false) {
    return {
      input,
      hasActiveInput: false,
      exitPressed: false,
      menuPressed: false,
      rawButtons: createEmptyGamepadEdgeState(),
    };
  }

  const axes = pad.axes ?? [];
  const buttons = pad.buttons ?? [];

  const leftStick = applyRadialDeadzone(
    axes[0],
    axes[1],
    GAMEPAD_DEFAULTS.leftStickDeadzone
  );
  const rightStick = applyRadialDeadzone(
    axes[2],
    axes[3],
    GAMEPAD_DEFAULTS.rightStickDeadzone
  );

  if (leftStick.active) {
    input.moveX = leftStick.x;
    input.moveY = leftStick.y;
  }

  if (rightStick.active) {
    input.aimX = rightStick.x;
    input.aimY = rightStick.y;
    input.fire = true;
  }

  if (isButtonPressed(buttons, GAMEPAD_BUTTONS.DPAD_LEFT)) {
    input.left = true;
  }
  if (isButtonPressed(buttons, GAMEPAD_BUTTONS.DPAD_RIGHT)) {
    input.right = true;
  }
  if (
    isButtonPressed(buttons, GAMEPAD_BUTTONS.DPAD_UP) ||
    isButtonPressed(buttons, GAMEPAD_BUTTONS.LB) ||
    isButtonPressed(buttons, GAMEPAD_BUTTONS.RB)
  ) {
    input.thrust = true;
  }
  if (
    isButtonPressed(buttons, GAMEPAD_BUTTONS.DPAD_DOWN) ||
    isButtonPressed(buttons, GAMEPAD_BUTTONS.B) ||
    isTriggerPressed(buttons, GAMEPAD_BUTTONS.LT)
  ) {
    input.brake = true;
  }
  if (
    isButtonPressed(buttons, GAMEPAD_BUTTONS.A) ||
    isButtonPressed(buttons, GAMEPAD_BUTTONS.X) ||
    isTriggerPressed(buttons, GAMEPAD_BUTTONS.RT)
  ) {
    input.fire = true;
  }

  const viewDown = isButtonPressed(buttons, GAMEPAD_BUTTONS.VIEW);
  const menuDown = isButtonPressed(buttons, GAMEPAD_BUTTONS.MENU);

  return {
    input,
    hasActiveInput: hasActiveManualInput(input),
    exitPressed: viewDown && !prevButtons.view,
    menuPressed: menuDown && !prevButtons.menu,
    rawButtons: { view: viewDown, menu: menuDown },
  };
}

/**
 * Merges keyboard/touch ManualInput with gamepad ManualInput without allowing
 * neutral gamepad sticks to cancel active touch sticks (or vice versa).
 */
export function mergeManualInputs(base: ManualInput, pad: ManualInput): ManualInput {
  const padHasMove = Math.hypot(pad.moveX ?? 0, pad.moveY ?? 0) > 0.05;
  const padHasAim = Math.hypot(pad.aimX ?? 0, pad.aimY ?? 0) > 0.05;

  return {
    left: base.left || pad.left,
    right: base.right || pad.right,
    thrust: base.thrust || pad.thrust,
    brake: base.brake || pad.brake,
    fire: base.fire || pad.fire,
    moveX: padHasMove ? pad.moveX : base.moveX,
    moveY: padHasMove ? pad.moveY : base.moveY,
    aimX: padHasAim ? pad.aimX : base.aimX,
    aimY: padHasAim ? pad.aimY : base.aimY,
    steer: base.steer,
    autoFire: base.autoFire,
  };
}

/**
 * Safely triggers subtle dual-rumble feedback on Xbox One / standard controllers.
 * Swallows unsupported APIs and rejected Promises so browsers never log errors.
 */
export function triggerGamepadRumble(
  pad: GamepadLike | null | undefined,
  strongMagnitude: number,
  weakMagnitude: number,
  durationMs: number
): boolean {
  const playEffect = pad?.vibrationActuator?.playEffect;
  if (typeof playEffect !== 'function') return false;
  try {
    const result = playEffect.call(pad?.vibrationActuator, 'dual-rumble', {
      startDelay: 0,
      duration: Math.max(10, Math.min(400, Math.round(durationMs))),
      weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
      strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
    });
    if (result && typeof (result as Promise<unknown>).catch === 'function') {
      void (result as Promise<unknown>).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}
