/**
 * Pure UI helper functions shared by interactive components and unit tests.
 */

export function detectTouchInput(
  hasTouchEvent: boolean,
  maxTouchPoints: number,
  coarsePointer: boolean
): boolean {
  return Boolean(coarsePointer || maxTouchPoints > 0 || hasTouchEvent);
}

/**
 * Computes the next tab index for roving tabindex keyboard navigation
 * in horizontal ARIA tablists (ArrowLeft, ArrowRight, Home, End).
 */
export function getNextTabIndex(
  currentIndex: number,
  key: string,
  total: number
): number | null {
  if (total <= 0) return null;
  const safeCurrent = Math.max(0, Math.min(total - 1, currentIndex));

  if (key === 'ArrowRight') {
    return (safeCurrent + 1) % total;
  }
  if (key === 'ArrowLeft') {
    return (safeCurrent - 1 + total) % total;
  }
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return total - 1;
  }
  return null;
}

export function countActiveAudioControls(
  fxEnabled: boolean,
  sidEnabled: boolean,
  musicEnabled: boolean,
  hasTracks: boolean,
  sfxEnabled = false
): number {
  let count = 0;
  if (fxEnabled) count += 1;
  if (sfxEnabled) count += 1;
  if (sidEnabled) count += 1;
  if (musicEnabled && hasTracks) count += 1;
  return count;
}
