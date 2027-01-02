import type { DomRegionRect, ScanBeamVisual } from './explorationController';

export interface ElementLike {
  tagName?: string;
  isContentEditable?: boolean;
  className?: string;
  parentElement?: ElementLike | null;
  getAttribute?: (name: string) => string | null;
  hasAttribute?: (name: string) => boolean;
  closest?: (selector: string) => ElementLike | null;
}

export interface CachedExplorationGeometry {
  measuredScrollY: number;
  viewportWidth: number;
  viewportHeight: number;
  obstacles: DomRegionRect[];
  spotlightCards: DomRegionRect[];
  textTargets: DomRegionRect[];
  elementsById: Map<string, HTMLElement>;
}

export interface ActiveScanDomRef {
  element: HTMLElement | null;
  id: string | null;
  kind: 'card' | 'text' | null;
}

const INTERACTIVE_TAGS = new Set([
  'A',
  'BUTTON',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'LABEL',
  'SUMMARY',
  'DETAILS',
  'VIDEO',
  'AUDIO',
  'NAV',
  'HEADER',
]);

const INTERACTIVE_ROLES = new Set([
  'button',
  'link',
  'menuitem',
  'menuitemradio',
  'menuitemcheckbox',
  'tab',
  'tabpanel',
  'switch',
  'checkbox',
  'radio',
  'slider',
  'combobox',
  'listbox',
  'option',
  'searchbox',
  'textbox',
  'spinbutton',
  'navigation',
  'dialog',
  'alertdialog',
  'search',
  'tablist',
]);

const BLOCKED_TESTIDS = new Set([
  'play-hud',
  'audio-fx-popover',
  'controls-menu-popover',
  'play-audio-popover',
  'hero-live-viewfinder',
  'app-detail-modal',
  'manage-apps-modal',
  'skill-review-modal',
]);

const BLOCKED_CLOSEST_SELECTOR = [
  'a',
  'button',
  'input',
  'textarea',
  'select',
  'option',
  'label',
  'summary',
  'details',
  'video',
  'audio',
  'nav',
  'header',
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[contenteditable="plaintext-only"]',
  '[role="button"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="menuitemradio"]',
  '[role="menuitemcheckbox"]',
  '[role="tab"]',
  '[role="tablist"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="slider"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="option"]',
  '[role="searchbox"]',
  '[role="textbox"]',
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="navigation"]',
  '[role="search"]',
  '[aria-modal="true"]',
  '[data-no-explore="true"]',
  '.no-explore',
  '[data-testid="play-hud"]',
  '[data-testid="audio-fx-popover"]',
  '[data-testid="controls-menu-popover"]',
  '[data-testid="play-audio-popover"]',
  '[data-testid="hero-live-viewfinder"]',
  '[data-testid="app-detail-modal"]',
  '[data-testid="manage-apps-modal"]',
  '[data-testid="skill-review-modal"]',
].join(',');

function isInteractiveNode(node: ElementLike): boolean {
  const tag = (node.tagName || '').toUpperCase();
  if (INTERACTIVE_TAGS.has(tag)) return true;
  if (node.isContentEditable) return true;

  const getAttr = node.getAttribute?.bind(node);
  const contentEditable = getAttr?.('contenteditable');
  if (
    contentEditable === '' ||
    contentEditable === 'true' ||
    contentEditable === 'plaintext-only'
  ) {
    return true;
  }

  const role = getAttr?.('role')?.trim().toLowerCase();
  if (role && INTERACTIVE_ROLES.has(role)) return true;

  if (getAttr?.('aria-modal') === 'true') return true;
  if (getAttr?.('data-no-explore') === 'true') return true;

  const testId = getAttr?.('data-testid');
  if (testId && BLOCKED_TESTIDS.has(testId)) return true;

  const tabindex = getAttr?.('tabindex');
  if (tabindex !== null && tabindex !== undefined && tabindex !== '-1') return true;

  if (
    node.hasAttribute?.('onclick') ||
    getAttr?.('onclick') !== null && getAttr?.('onclick') !== undefined
  ) {
    return true;
  }

  if (
    getAttr?.('aria-haspopup') ||
    getAttr?.('aria-expanded') !== null && getAttr?.('aria-expanded') !== undefined ||
    getAttr?.('aria-pressed') !== null && getAttr?.('aria-pressed') !== undefined
  ) {
    return true;
  }

  if (typeof node.className === 'string' && /\bno-explore\b/.test(node.className)) {
    return true;
  }

  return false;
}

/**
 * Determines whether a clicked DOM target belongs to an eligible non-interactive
 * surface where clicking should ask the background spacecraft to investigate.
 */
export function isEligibleExploreClickTarget(
  target: ElementLike | null | undefined
): boolean {
  if (!target) return false;

  if (typeof target.closest === 'function') {
    if (target.closest(BLOCKED_CLOSEST_SELECTOR)) {
      return false;
    }
  }

  let current: ElementLike | null | undefined = target;
  let guard = 0;
  while (current && guard < 32) {
    if (isInteractiveNode(current)) {
      return false;
    }
    current = current.parentElement;
    guard += 1;
  }

  return true;
}

function toRegionRect(
  id: string,
  kind: DomRegionRect['kind'],
  rect: Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'>,
  priority = 1
): DomRegionRect {
  return {
    id,
    kind,
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
    centerX: rect.left + rect.width * 0.5,
    centerY: rect.top + rect.height * 0.5,
    priority,
  };
}

function hashStableString(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

function getTextPriority(tagName: string): number {
  if (tagName === 'H2') return 2.6;
  if (tagName === 'H1') return 2.0;
  if (tagName === 'H3') return 1.4;
  return 1.0;
}

function buildStableTextTargetId(el: HTMLElement, idx: number): string {
  const rawExploreId = el.getAttribute('data-explore-text')?.trim();
  if (rawExploreId && rawExploreId.length > 0) {
    return `text-${rawExploreId}`;
  }
  const rawDomId = el.id?.trim();
  if (rawDomId && rawDomId.length > 0) {
    return `heading-${rawDomId}`;
  }
  const tag = el.tagName.toLowerCase();
  const label = (el.textContent || '').trim().toLowerCase();
  const slug =
    label
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || `node-${idx}`;
  return `heading-${tag}-${slug}-${hashStableString(`${tag}|${label}`)}`;
}

/**
 * Queries visible DOM regions once (only triggered on mount, resize, scroll end,
 * or DOM catalog mutations) so the 60fps canvas loop performs zero DOM layout reads.
 */
export function collectExplorationGeometry(
  viewportWidth: number,
  viewportHeight: number,
  scrollY: number
): CachedExplorationGeometry {
  const obstacles: DomRegionRect[] = [];
  const spotlightCards: DomRegionRect[] = [];
  const textTargets: DomRegionRect[] = [];
  const elementsById = new Map<string, HTMLElement>();

  if (typeof document === 'undefined') {
    return {
      measuredScrollY: scrollY,
      viewportWidth,
      viewportHeight,
      obstacles,
      spotlightCards,
      textTargets,
      elementsById,
    };
  }

  const seenObstacleNodes = new Set<Element>();

  const spotlightNodes = document.querySelectorAll<HTMLElement>('[data-testid="spotlight-card"]');
  spotlightNodes.forEach((el, idx) => {
    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 24) return;
    const rawId = el.getAttribute('data-explore-card')?.trim();
    const id = rawId && rawId.length > 0 ? rawId : `spotlight-${idx}`;
    elementsById.set(id, el);
    spotlightCards.push(toRegionRect(id, 'card', rect, 2));
    seenObstacleNodes.add(el);
    obstacles.push(toRegionRect(`obs-${id}`, 'obstacle', rect, 1));
  });

  const extraObstacleSelector = [
    '[data-testid="app-card"]',
    '[data-testid="hero-live-viewfinder"]',
    '[data-testid="ai-table-container"]',
    '[data-testid="empty-catalog-state"]',
  ].join(',');

  const extraNodes = document.querySelectorAll<HTMLElement>(extraObstacleSelector);
  extraNodes.forEach((el, idx) => {
    if (seenObstacleNodes.has(el)) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 24) return;
    seenObstacleNodes.add(el);
    obstacles.push(toRegionRect(`obs-extra-${idx}`, 'obstacle', rect, 1));
  });

  const seenTextNodes = new Set<Element>();
  const textNodes = document.querySelectorAll<HTMLElement>(
    'main h1, main h2, section h1, section h2, [data-explore-text]'
  );
  textNodes.forEach((el, idx) => {
    if (seenTextNodes.has(el)) return;
    if (
      el.closest(
        'header, nav, [role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-no-explore="true"], .no-explore'
      )
    ) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width < 16 || rect.height < 10) return;
    seenTextNodes.add(el);
    const id = buildStableTextTargetId(el, idx);
    elementsById.set(id, el);
    const priority = getTextPriority(el.tagName.toUpperCase());
    textTargets.push(toRegionRect(id, 'text', rect, priority));
  });

  return {
    measuredScrollY: scrollY,
    viewportWidth,
    viewportHeight,
    obstacles,
    spotlightCards,
    textTargets,
    elementsById,
  };
}

/**
 * Adjusts cached viewport-relative coordinates linearly when window.scrollY changes
 * without calling getBoundingClientRect() during scroll animation.
 */
export function shiftRectsByScrollDelta(
  rects: readonly DomRegionRect[],
  scrollDeltaY: number
): DomRegionRect[] {
  if (Math.abs(scrollDeltaY) < 0.5) {
    return rects as DomRegionRect[];
  }
  return rects.map((r) => ({
    ...r,
    top: r.top + scrollDeltaY,
    bottom: r.bottom + scrollDeltaY,
    centerY: r.centerY + scrollDeltaY,
  }));
}

export function clearScanIlluminationElement(el: HTMLElement | null): void {
  if (!el) return;
  el.removeAttribute('data-scan-active');
  el.style.removeProperty('--scan-x');
  el.style.removeProperty('--scan-y');
  el.style.removeProperty('--scan-alpha');
}

/**
 * Synchronizes a single HTML element's localized amber illumination CSS variables
 * with the active canvas scanning beam, keeping DOM writes minimal and localized.
 * Expects scanBeam.rectTop and scanBeam.sweepY to already share the live viewport
 * coordinate frame produced after scroll-delta shifting.
 */
export function syncHtmlScanIllumination(
  scanBeam: ScanBeamVisual,
  elementsById: ReadonlyMap<string, HTMLElement> | undefined,
  activeRef: ActiveScanDomRef
): void {
  const activeKind: 'card' | 'text' | null =
    scanBeam.active &&
    scanBeam.targetElementId &&
    (scanBeam.kind === 'card' || scanBeam.kind === 'text')
      ? scanBeam.kind
      : null;
  const targetId = activeKind ? scanBeam.targetElementId : null;

  const targetEl = targetId ? elementsById?.get(targetId) ?? null : null;

  if (!targetEl || !targetId || !activeKind || scanBeam.intensity <= 0.02) {
    if (activeRef.element) {
      clearScanIlluminationElement(activeRef.element);
      activeRef.element = null;
      activeRef.id = null;
      activeRef.kind = null;
    }
    return;
  }

  if (activeRef.element && activeRef.element !== targetEl) {
    clearScanIlluminationElement(activeRef.element);
  }

  const width = Math.max(1, scanBeam.rectWidth);
  const height = Math.max(1, scanBeam.rectHeight);

  const localX = Math.max(0, Math.min(width, scanBeam.sweepX - scanBeam.rectLeft));
  const localY = Math.max(0, Math.min(height, scanBeam.sweepY - scanBeam.rectTop));
  const alpha = Math.max(0, Math.min(1, scanBeam.intensity));

  if (activeRef.element !== targetEl || activeRef.kind !== activeKind) {
    targetEl.setAttribute('data-scan-active', activeKind);
  }

  targetEl.style.setProperty('--scan-x', `${localX.toFixed(1)}px`);
  targetEl.style.setProperty('--scan-y', `${localY.toFixed(1)}px`);
  targetEl.style.setProperty('--scan-alpha', alpha.toFixed(3));

  activeRef.element = targetEl;
  activeRef.id = targetId;
  activeRef.kind = activeKind;
}

export interface ExplorePointerDownCandidate {
  pointerId: number;
  x: number;
  y: number;
  scrollY: number;
  time: number;
  eligible: boolean;
}

export interface ExplorePointerUpCheckInput {
  down: ExplorePointerDownCandidate | null;
  pointerId: number;
  isPrimary: boolean;
  remainingActivePointers: number;
  pointerType: string;
  button: number;
  clientX: number;
  clientY: number;
  scrollY: number;
  time: number;
  selectedText: string;
  playMode: boolean;
  manualPilot: boolean;
  modalOpen: boolean;
  target: ElementLike | null | undefined;
}

/**
 * Pure guard evaluating whether a pointerup gesture represents an ordinary
 * non-interactive click/tap eligible to trigger spacecraft investigation.
 */
export function evaluateExplorePointerUp(input: ExplorePointerUpCheckInput): boolean {
  const { down } = input;
  if (!down || !down.eligible || down.pointerId !== input.pointerId) return false;
  if (input.remainingActivePointers > 0 || !input.isPrimary) return false;
  if (input.playMode || input.manualPilot || input.modalOpen) return false;
  if (input.pointerType === 'mouse' && input.button !== 0) return false;

  const moveDist = Math.hypot(input.clientX - down.x, input.clientY - down.y);
  const scrollDist = Math.abs(input.scrollY - down.scrollY);
  const duration = input.time - down.time;
  if (moveDist >= 8 || scrollDist >= 6 || duration > 550) return false;

  if (input.selectedText.trim().length > 0) return false;

  return isEligibleExploreClickTarget(input.target);
}

export type ViewfinderPulseAccent = 'amber' | 'emerald' | 'rose' | 'cyan';

export interface ViewfinderPulseState {
  timerId: number | null;
  lastAmberMs: number;
  lastEmeraldMs: number;
  lastRoseMs: number;
  lastCyanMs: number;
}

export function createViewfinderPulseState(): ViewfinderPulseState {
  return {
    timerId: null,
    lastAmberMs: 0,
    lastEmeraldMs: 0,
    lastRoseMs: 0,
    lastCyanMs: 0,
  };
}

export function clearViewfinderPulse(
  el: HTMLElement | null,
  pulseState: ViewfinderPulseState
): void {
  if (pulseState.timerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(pulseState.timerId);
    pulseState.timerId = null;
  }
  if (el) {
    delete el.dataset.pulseAccent;
  }
}

/**
 * Triggers a brief, rate-limited CSS dataset accent pulse on the Hero Live Canvas
 * viewfinder in response to background simulation combat events.
 */
export function triggerViewfinderPulse(
  el: HTMLElement | null,
  accent: ViewfinderPulseAccent,
  nowMs: number,
  pulseState: ViewfinderPulseState,
  disabled: boolean
): boolean {
  if (disabled || !el) return false;

  if (accent === 'rose') {
    if (nowMs - pulseState.lastRoseMs < 420) return false;
    pulseState.lastRoseMs = nowMs;
  } else if (accent === 'emerald') {
    if (nowMs - pulseState.lastEmeraldMs < 360) return false;
    pulseState.lastEmeraldMs = nowMs;
  } else if (accent === 'cyan') {
    if (nowMs - pulseState.lastCyanMs < 520) return false;
    pulseState.lastCyanMs = nowMs;
  } else {
    if (nowMs - pulseState.lastAmberMs < 380) return false;
    pulseState.lastAmberMs = nowMs;
  }

  el.dataset.pulseAccent = accent;
  if (pulseState.timerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(pulseState.timerId);
  }
  if (typeof window !== 'undefined') {
    pulseState.timerId = window.setTimeout(() => {
      pulseState.timerId = null;
      delete el.dataset.pulseAccent;
    }, 320);
  }
  return true;
}
