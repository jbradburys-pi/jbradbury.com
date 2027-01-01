import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAMEPAD_BUTTONS,
  applyRadialDeadzone,
  createEmptyGamepadEdgeState,
  formatGamepadLabel,
  getGamepadHintText,
  isXboxGamepadId,
  mapGamepadToInput,
  mergeManualInputs,
  selectActiveGamepad,
  triggerGamepadRumble,
  type GamepadLike,
} from './gamepadControls';
import { createEmptyManualInput } from './skirmishEngine';

function createButtons(overrides: Record<number, { pressed?: boolean; value?: number }> = {}) {
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  for (const [index, state] of Object.entries(overrides)) {
    buttons[Number(index)] = {
      pressed: Boolean(state.pressed),
      value: state.value ?? (state.pressed ? 1 : 0),
    };
  }
  return buttons;
}

test('applyRadialDeadzone filters idle stick drift and remaps active range to 0..1', () => {
  const idle = applyRadialDeadzone(0.1, -0.08, 0.18);
  assert.equal(idle.active, false);
  assert.equal(idle.magnitude, 0);
  assert.equal(idle.x, 0);
  assert.equal(idle.y, 0);

  const mid = applyRadialDeadzone(0.59, 0, 0.18);
  assert.equal(mid.active, true);
  assert.ok(mid.magnitude > 0.49 && mid.magnitude < 0.51);
  assert.ok(mid.x > 0.49 && mid.x < 0.51);
  assert.equal(mid.y, 0);

  const full = applyRadialDeadzone(1, 1, 0.18);
  assert.equal(full.active, true);
  assert.equal(full.magnitude, 1);
  assert.ok(Math.abs(Math.hypot(full.x, full.y) - 1) < 1e-6);
});

test('selectActiveGamepad prefers Xbox/XInput controllers over generic pads and skips nulls', () => {
  const genericPad: GamepadLike = {
    id: 'Generic USB Joystick',
    connected: true,
    mapping: '',
    axes: [0, 0],
    buttons: createButtons(),
  };
  const standardPad: GamepadLike = {
    id: 'DualSense Wireless Controller',
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: createButtons(),
  };
  const xboxPad: GamepadLike = {
    id: 'Xbox One Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)',
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: createButtons(),
  };

  assert.equal(selectActiveGamepad([null, undefined]), null);
  assert.equal(selectActiveGamepad([null, genericPad, standardPad]), standardPad);
  assert.equal(selectActiveGamepad([standardPad, xboxPad]), xboxPad);
  assert.equal(selectActiveGamepad([{ ...xboxPad, connected: false }, genericPad]), genericPad);
});

test('formatGamepadLabel and hint recognize Xbox One / XInput / Microsoft vendor IDs', () => {
  assert.equal(isXboxGamepadId('Xbox Wireless Controller (Vendor: 045e Product: 0b13)'), true);
  assert.equal(isXboxGamepadId('XInput STANDARD GAMEPAD'), true);
  assert.equal(isXboxGamepadId('Pro Controller'), false);

  assert.equal(formatGamepadLabel('Xbox One Controller'), 'Xbox Controller');
  assert.equal(formatGamepadLabel('Unknown Pad'), 'Gamepad');
  assert.equal(
    getGamepadHintText('Xbox Controller'),
    'XBOX CONTROLLER: LS MOVE · RS AIM/FIRE · RT FIRE · VIEW EXIT'
  );
});

test('mapGamepadToInput stays inactive when sticks are centered inside deadzone', () => {
  const pad: GamepadLike = {
    id: 'Xbox One Controller',
    connected: true,
    mapping: 'standard',
    axes: [0.05, -0.06, 0.08, 0.04],
    buttons: createButtons(),
  };
  const mapped = mapGamepadToInput(pad);
  assert.equal(mapped.hasActiveInput, false);
  assert.equal(mapped.exitPressed, false);
  assert.equal(mapped.menuPressed, false);
  assert.equal(mapped.input.moveX, undefined);
  assert.equal(mapped.input.aimX, undefined);
});

test('mapGamepadToInput maps Xbox One left stick, right stick aim/fire, triggers, D-pad, and face buttons', () => {
  const twinStickPad: GamepadLike = {
    id: 'Xbox One Controller',
    connected: true,
    mapping: 'standard',
    axes: [0.9, 0, 0, -1],
    buttons: createButtons(),
  };
  const ts = mapGamepadToInput(twinStickPad);
  assert.equal(ts.hasActiveInput, true);
  assert.ok((ts.input.moveX ?? 0) > 0.8);
  assert.equal(ts.input.aimX, 0);
  assert.equal(ts.input.aimY, -1);
  assert.equal(ts.input.fire, true);

  const classicPad: GamepadLike = {
    id: 'Xbox One Controller',
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: createButtons({
      [GAMEPAD_BUTTONS.DPAD_LEFT]: { pressed: true },
      [GAMEPAD_BUTTONS.RB]: { pressed: true },
      [GAMEPAD_BUTTONS.LT]: { value: 0.6 },
      [GAMEPAD_BUTTONS.RT]: { value: 0.8 },
    }),
  };
  const classic = mapGamepadToInput(classicPad);
  assert.equal(classic.input.left, true);
  assert.equal(classic.input.right, false);
  assert.equal(classic.input.thrust, true);
  assert.equal(classic.input.brake, true);
  assert.equal(classic.input.fire, true);

  const facePad: GamepadLike = {
    id: 'Xbox One Controller',
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: createButtons({
      [GAMEPAD_BUTTONS.A]: { pressed: true },
      [GAMEPAD_BUTTONS.B]: { pressed: true },
      [GAMEPAD_BUTTONS.LB]: { pressed: true },
      [GAMEPAD_BUTTONS.DPAD_RIGHT]: { pressed: true },
    }),
  };
  const face = mapGamepadToInput(facePad);
  assert.equal(face.input.fire, true);
  assert.equal(face.input.brake, true);
  assert.equal(face.input.thrust, true);
  assert.equal(face.input.right, true);
});

test('mapGamepadToInput detects rising edges for View (exit) and Menu (restart)', () => {
  const heldPad: GamepadLike = {
    id: 'Xbox One Controller',
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: createButtons({
      [GAMEPAD_BUTTONS.VIEW]: { pressed: true },
      [GAMEPAD_BUTTONS.MENU]: { pressed: true },
    }),
  };

  const first = mapGamepadToInput(heldPad, createEmptyGamepadEdgeState());
  assert.equal(first.exitPressed, true);
  assert.equal(first.menuPressed, true);

  const second = mapGamepadToInput(heldPad, first.rawButtons);
  assert.equal(second.exitPressed, false);
  assert.equal(second.menuPressed, false);
});

test('mergeManualInputs preserves active touch sticks when gamepad is neutral and lets active gamepad override', () => {
  const touch = {
    ...createEmptyManualInput(),
    thrust: true,
    moveX: -0.7,
    moveY: 0.2,
    aimX: 0.4,
    aimY: -0.9,
    steer: 0.5,
    autoFire: true,
  };
  const neutralPad = createEmptyManualInput();
  const withNeutral = mergeManualInputs(touch, neutralPad);
  assert.equal(withNeutral.moveX, -0.7);
  assert.equal(withNeutral.aimY, -0.9);
  assert.equal(withNeutral.steer, 0.5);
  assert.equal(withNeutral.autoFire, true);

  const activePad = {
    ...createEmptyManualInput(),
    fire: true,
    moveX: 0.85,
    moveY: 0,
  };
  const withActive = mergeManualInputs(touch, activePad);
  assert.equal(withActive.moveX, 0.85);
  assert.equal(withActive.moveY, 0);
  assert.equal(withActive.aimX, 0.4);
  assert.equal(withActive.fire, true);
  assert.equal(withActive.thrust, true);
});

test('triggerGamepadRumble safely invokes dual-rumble and handles unsupported or throwing actuators', () => {
  assert.equal(triggerGamepadRumble(null, 0.5, 0.3, 40), false);
  assert.equal(triggerGamepadRumble({ id: 'Pad' }, 0.5, 0.3, 40), false);

  let captured: unknown = null;
  const ok = triggerGamepadRumble(
    {
      vibrationActuator: {
        playEffect(type, params) {
          captured = { type, params };
          return Promise.resolve('complete');
        },
      },
    },
    0.6,
    0.25,
    55
  );
  assert.equal(ok, true);
  assert.deepEqual(captured, {
    type: 'dual-rumble',
    params: { startDelay: 0, duration: 55, weakMagnitude: 0.25, strongMagnitude: 0.6 },
  });

  const throwsSafely = triggerGamepadRumble(
    {
      vibrationActuator: {
        playEffect() {
          throw new Error('blocked');
        },
      },
    },
    0.4,
    0.2,
    40
  );
  assert.equal(throwsSafely, false);
});
