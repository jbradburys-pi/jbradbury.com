export type MobileControlScheme = 'twin-stick' | 'classic' | 'drag' | 'gyro';

export const MOBILE_CONTROL_SCHEME_KEY = 'jbradbury_mobile_controls_v1';
export const AUTO_FIRE_STORAGE_KEY = 'jbradbury_auto_fire_v1';

export interface MobileControlOption {
  id: MobileControlScheme;
  label: string;
  shortLabel: string;
  description: string;
  builtInAutoFire: boolean;
}

export const MOBILE_CONTROL_OPTIONS: readonly MobileControlOption[] = [
  {
    id: 'twin-stick',
    label: 'Twin-Stick',
    shortLabel: 'Sticks',
    description: 'Left stick moves, right stick aims & fires',
    builtInAutoFire: true,
  },
  {
    id: 'classic',
    label: 'Classic Buttons',
    shortLabel: 'Classic',
    description: 'Slide to turn, stacked thrust & fire',
    builtInAutoFire: false,
  },
  {
    id: 'drag',
    label: 'Touch & Drag',
    shortLabel: 'Drag',
    description: 'One-handed drag to steer & auto-fire',
    builtInAutoFire: true,
  },
  {
    id: 'gyro',
    label: 'Tilt (Gyro)',
    shortLabel: 'Tilt',
    description: 'Tilt to turn, left thrusts, right fires',
    builtInAutoFire: false,
  },
] as const;

export const DEFAULT_CONTROL_SCHEME: MobileControlScheme = 'twin-stick';

export function isMobileControlScheme(value: unknown): value is MobileControlScheme {
  return (
    value === 'twin-stick' ||
    value === 'classic' ||
    value === 'drag' ||
    value === 'gyro'
  );
}

export function readStoredControlScheme(raw: string | null | undefined): MobileControlScheme {
  if (isMobileControlScheme(raw)) {
    return raw;
  }
  return DEFAULT_CONTROL_SCHEME;
}

export function readStoredAutoFire(raw: string | null | undefined): boolean {
  return raw === '1' || raw === 'true';
}

export function schemeSupportsAutoFireToggle(scheme: MobileControlScheme): boolean {
  return scheme === 'classic' || scheme === 'gyro';
}

export function getControlOption(scheme: MobileControlScheme): MobileControlOption {
  return (
    MOBILE_CONTROL_OPTIONS.find((option) => option.id === scheme) ??
    MOBILE_CONTROL_OPTIONS[0]
  );
}

export function cycleControlScheme(current: MobileControlScheme): MobileControlScheme {
  const index = MOBILE_CONTROL_OPTIONS.findIndex((option) => option.id === current);
  if (index === -1) return DEFAULT_CONTROL_SCHEME;
  return MOBILE_CONTROL_OPTIONS[(index + 1) % MOBILE_CONTROL_OPTIONS.length].id;
}

export interface JoystickVector {
  /** Normalized direction x scaled by remapped analog magnitude (-1..1) */
  x: number;
  /** Normalized direction y scaled by remapped analog magnitude (-1..1) */
  y: number;
  /** Remapped analog magnitude after deadzone (0..1) */
  magnitude: number;
  /** True when displaced past deadzone */
  active: boolean;
  /** Clamped visual nub offset in pixels (x) */
  nubX: number;
  /** Clamped visual nub offset in pixels (y) */
  nubY: number;
}

/**
 * Computes an analog virtual joystick vector with a deadzone so small thumb
 * shifts do not trigger accidental thrust or aim changes.
 */
export function computeJoystickVector(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzone = 0.16
): JoystickVector {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(maxRadius) || maxRadius <= 0) {
    return { x: 0, y: 0, magnitude: 0, active: false, nubX: 0, nubY: 0 };
  }

  const clampedDeadzone = Math.max(0, Math.min(0.85, deadzone));
  const rawDist = Math.hypot(dx, dy);
  if (rawDist <= 0) {
    return { x: 0, y: 0, magnitude: 0, active: false, nubX: 0, nubY: 0 };
  }

  const clampedDist = Math.min(rawDist, maxRadius);
  const nx = dx / rawDist;
  const ny = dy / rawDist;
  const nubX = nx * clampedDist;
  const nubY = ny * clampedDist;

  const rawRatio = clampedDist / maxRadius;
  if (rawRatio <= clampedDeadzone) {
    return { x: 0, y: 0, magnitude: 0, active: false, nubX, nubY };
  }

  const magnitude = Math.min(1, (rawRatio - clampedDeadzone) / (1 - clampedDeadzone));
  return {
    x: nx * magnitude,
    y: ny * magnitude,
    magnitude,
    active: true,
    nubX,
    nubY,
  };
}

/**
 * Maps DeviceOrientation angles to a steering value in [-1, 1].
 * In portrait, gamma controls left/right tilt; in landscape, beta controls it.
 */
export function computeGyroSteer(
  beta: number | null | undefined,
  gamma: number | null | undefined,
  isLandscape: boolean,
  neutralOffset: number,
  maxTiltDeg = 26,
  deadzoneDeg = 3,
  invertLandscape = false
): number {
  const rawAngle = isLandscape ? beta : gamma;
  if (typeof rawAngle !== 'number' || !Number.isFinite(rawAngle)) {
    return 0;
  }

  const safeOffset = Number.isFinite(neutralOffset) ? neutralOffset : 0;
  let delta = rawAngle - safeOffset;
  if (isLandscape && invertLandscape) {
    delta = -delta;
  }

  const absDelta = Math.abs(delta);
  if (absDelta <= deadzoneDeg) {
    return 0;
  }

  const span = Math.max(1, maxTiltDeg - deadzoneDeg);
  const normalized = Math.min(1, (absDelta - deadzoneDeg) / span);
  return delta > 0 ? normalized : -normalized;
}

export function extractRawGyroAxis(
  beta: number | null | undefined,
  gamma: number | null | undefined,
  isLandscape: boolean
): number {
  const rawAngle = isLandscape ? beta : gamma;
  return typeof rawAngle === 'number' && Number.isFinite(rawAngle) ? rawAngle : 0;
}

export function detectTouchCapableDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const touchPoints =
    typeof navigator !== 'undefined' && typeof navigator.maxTouchPoints === 'number'
      ? navigator.maxTouchPoints
      : 0;
  return coarse || touchPoints > 0 || 'ontouchstart' in window;
}

export function triggerHaptic(
  vibrateFn: ((pattern: number | number[]) => boolean) | undefined,
  durationMs = 10
): boolean {
  if (typeof vibrateFn !== 'function') return false;
  try {
    return Boolean(vibrateFn(durationMs));
  } catch {
    return false;
  }
}

export function canTriggerHaptic(
  lastTriggerMs: number,
  nowMs: number,
  cooldownMs: number
): boolean {
  return nowMs - lastTriggerMs >= cooldownMs;
}
