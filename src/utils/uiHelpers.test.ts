import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countActiveAudioControls,
  detectTouchInput,
  getNextTabIndex,
} from './uiHelpers';

describe('detectTouchInput', () => {
  it('returns false on desktop non-touch environments', () => {
    assert.equal(detectTouchInput(false, 0, false), false);
  });

  it('returns true when coarse pointer, touch points, or ontouchstart are present', () => {
    assert.equal(detectTouchInput(false, 0, true), true);
    assert.equal(detectTouchInput(false, 5, false), true);
    assert.equal(detectTouchInput(true, 0, false), true);
  });
});

describe('getNextTabIndex', () => {
  it('wraps cleanly with ArrowRight and ArrowLeft', () => {
    assert.equal(getNextTabIndex(0, 'ArrowRight', 5), 1);
    assert.equal(getNextTabIndex(4, 'ArrowRight', 5), 0);
    assert.equal(getNextTabIndex(0, 'ArrowLeft', 5), 4);
    assert.equal(getNextTabIndex(3, 'ArrowLeft', 5), 2);
  });

  it('supports Home and End keys', () => {
    assert.equal(getNextTabIndex(3, 'Home', 5), 0);
    assert.equal(getNextTabIndex(1, 'End', 5), 4);
  });

  it('returns null for unhandled keys or empty tablists', () => {
    assert.equal(getNextTabIndex(1, 'Enter', 5), null);
    assert.equal(getNextTabIndex(0, 'ArrowRight', 0), null);
  });
});

describe('countActiveAudioControls', () => {
  it('counts FX, SFX, SID, and Music only when tracks exist', () => {
    assert.equal(countActiveAudioControls(false, false, false, true), 0);
    assert.equal(countActiveAudioControls(true, false, false, true), 1);
    assert.equal(countActiveAudioControls(true, true, true, false), 2);
    assert.equal(countActiveAudioControls(true, true, true, true), 3);
    assert.equal(countActiveAudioControls(true, true, true, true, true), 4);
  });
});
