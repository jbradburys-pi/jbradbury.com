import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_CONTROL_SCHEME,
  canTriggerHaptic,
  computeGyroSteer,
  computeJoystickVector,
  cycleControlScheme,
  extractRawGyroAxis,
  getControlOption,
  readStoredAutoFire,
  readStoredControlScheme,
  schemeSupportsAutoFireToggle,
  triggerHaptic,
} from './mobileControls.ts';

test('readStoredControlScheme defaults to twin-stick on invalid values', () => {
  assert.equal(readStoredControlScheme(null), DEFAULT_CONTROL_SCHEME);
  assert.equal(readStoredControlScheme(undefined), 'twin-stick');
  assert.equal(readStoredControlScheme('unknown'), 'twin-stick');
  assert.equal(readStoredControlScheme('classic'), 'classic');
  assert.equal(readStoredControlScheme('drag'), 'drag');
  assert.equal(readStoredControlScheme('gyro'), 'gyro');
});

test('readStoredAutoFire parses truthy persisted values', () => {
  assert.equal(readStoredAutoFire(null), false);
  assert.equal(readStoredAutoFire('0'), false);
  assert.equal(readStoredAutoFire('false'), false);
  assert.equal(readStoredAutoFire('1'), true);
  assert.equal(readStoredAutoFire('true'), true);
});

test('schemeSupportsAutoFireToggle only applies to classic and gyro', () => {
  assert.equal(schemeSupportsAutoFireToggle('twin-stick'), false);
  assert.equal(schemeSupportsAutoFireToggle('drag'), false);
  assert.equal(schemeSupportsAutoFireToggle('classic'), true);
  assert.equal(schemeSupportsAutoFireToggle('gyro'), true);
});

test('cycleControlScheme cycles through all four schemes and wraps', () => {
  assert.equal(cycleControlScheme('twin-stick'), 'classic');
  assert.equal(cycleControlScheme('classic'), 'drag');
  assert.equal(cycleControlScheme('drag'), 'gyro');
  assert.equal(cycleControlScheme('gyro'), 'twin-stick');
  assert.equal(getControlOption('twin-stick').builtInAutoFire, true);
});

test('computeJoystickVector enforces deadzone and remaps to 0..1 smoothly', () => {
  const idle = computeJoystickVector(0, 0, 50, 0.16);
  assert.equal(idle.active, false);
  assert.equal(idle.magnitude, 0);

  // Within deadzone (5 / 50 = 0.10 <= 0.16): inactive vector, visual nub tracks slight offset
  const insideDeadzone = computeJoystickVector(5, 0, 50, 0.16);
  assert.equal(insideDeadzone.active, false);
  assert.equal(insideDeadzone.x, 0);
  assert.equal(insideDeadzone.y, 0);
  assert.equal(insideDeadzone.nubX, 5);

  // At outer edge: magnitude clamps to 1, nub clamps to maxRadius
  const full = computeJoystickVector(100, 0, 50, 0.2);
  assert.equal(full.active, true);
  assert.equal(full.magnitude, 1);
  assert.equal(full.x, 1);
  assert.equal(full.y, 0);
  assert.equal(full.nubX, 50);
  assert.equal(full.nubY, 0);

  // Mid diagonal: unit direction preserved with remapped magnitude
  const mid = computeJoystickVector(30, 0, 50, 0.2);
  assert.equal(mid.active, true);
  assert.ok(Math.abs(mid.magnitude - 0.5) < 1e-6);
  assert.ok(Math.abs(mid.x - 0.5) < 1e-6);
});

test('computeGyroSteer applies deadzone, calibration offset, and landscape inversion', () => {
  assert.equal(computeGyroSteer(null, 2, false, 0, 26, 3), 0);
  assert.equal(computeGyroSteer(null, 14.5, false, 0, 26, 3), 0.5);
  assert.equal(computeGyroSteer(null, -40, false, 0, 26, 3), -1);
  assert.equal(computeGyroSteer(null, 20, false, 20, 26, 3), 0);

  assert.equal(extractRawGyroAxis(12, 33, false), 33);
  assert.equal(extractRawGyroAxis(12, 33, true), 12);

  const landscapeNormal = computeGyroSteer(14.5, 0, true, 0, 26, 3, false);
  const landscapeInverted = computeGyroSteer(14.5, 0, true, 0, 26, 3, true);
  assert.equal(landscapeNormal, 0.5);
  assert.equal(landscapeInverted, -0.5);
});

test('triggerHaptic safely invokes vibrate and handles cooldown/errors', () => {
  const calls: Array<number | number[]> = [];
  const ok = triggerHaptic((pattern) => {
    calls.push(pattern);
    return true;
  }, 12);
  assert.equal(ok, true);
  assert.deepEqual(calls, [12]);

  assert.equal(triggerHaptic(undefined, 10), false);
  assert.equal(
    triggerHaptic(() => {
      throw new Error('blocked');
    }, 10),
    false
  );
  assert.equal(canTriggerHaptic(100, 150, 90), false);
  assert.equal(canTriggerHaptic(100, 195, 90), true);
});
