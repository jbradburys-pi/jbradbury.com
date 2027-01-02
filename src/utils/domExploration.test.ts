import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createViewfinderPulseState,
  evaluateExplorePointerUp,
  isEligibleExploreClickTarget,
  shiftRectsByScrollDelta,
  syncHtmlScanIllumination,
  triggerViewfinderPulse,
  type ActiveScanDomRef,
  type ElementLike,
} from './domExploration';
import { getAppStableId } from './appCatalog';
import {
  createInitialExplorationState,
  stepExplorationController,
  type DomRegionRect,
} from './explorationController';

function makeMockElement(
  tagName: string,
  attrs: Record<string, string | null> = {},
  parentElement: ElementLike | null = null,
  extras: Partial<ElementLike> = {}
): ElementLike {
  return {
    tagName,
    parentElement,
    getAttribute: (name: string) => (name in attrs ? attrs[name] : null),
    hasAttribute: (name: string) => attrs[name] !== undefined && attrs[name] !== null,
    ...extras,
  };
}

function makeMockScanElement() {
  const attrs = new Map<string, string>();
  const props = new Map<string, string>();
  const el = {
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    removeAttribute: (k: string) => attrs.delete(k),
    style: {
      setProperty: (k: string, v: string) => props.set(k, v),
      removeProperty: (k: string) => props.delete(k),
    },
  } as unknown as HTMLElement;
  return { el, attrs, props };
}

test('isEligibleExploreClickTarget accepts empty wrapper surfaces and plain text sections', () => {
  const main = makeMockElement('MAIN');
  const section = makeMockElement('SECTION', {}, main);
  const paragraph = makeMockElement('P', {}, section);

  assert.equal(isEligibleExploreClickTarget(section), true);
  assert.equal(isEligibleExploreClickTarget(paragraph), true);
  assert.equal(isEligibleExploreClickTarget(null), false);
});

test('isEligibleExploreClickTarget ignores links, buttons, inputs, modals, nav, editable, and nested children', () => {
  const body = makeMockElement('BODY');

  const link = makeMockElement('A', { href: '#catalog' }, body);
  const linkChild = makeMockElement('SPAN', {}, link);
  assert.equal(isEligibleExploreClickTarget(link), false);
  assert.equal(isEligibleExploreClickTarget(linkChild), false);

  const button = makeMockElement('BUTTON', {}, body);
  const svgIcon = makeMockElement('SVG', {}, button);
  assert.equal(isEligibleExploreClickTarget(button), false);
  assert.equal(isEligibleExploreClickTarget(svgIcon), false);

  assert.equal(isEligibleExploreClickTarget(makeMockElement('INPUT', {}, body)), false);
  assert.equal(isEligibleExploreClickTarget(makeMockElement('TEXTAREA', {}, body)), false);
  assert.equal(isEligibleExploreClickTarget(makeMockElement('SELECT', {}, body)), false);

  const editable = makeMockElement('DIV', { contenteditable: 'true' }, body, {
    isContentEditable: true,
  });
  assert.equal(isEligibleExploreClickTarget(editable), false);

  const tabRole = makeMockElement('DIV', { role: 'tab' }, body);
  const dialog = makeMockElement('DIV', { role: 'dialog', 'aria-modal': 'true' }, body);
  const dialogChild = makeMockElement('P', {}, dialog);
  assert.equal(isEligibleExploreClickTarget(tabRole), false);
  assert.equal(isEligibleExploreClickTarget(dialogChild), false);

  const nav = makeMockElement('NAV', {}, body);
  assert.equal(isEligibleExploreClickTarget(makeMockElement('DIV', {}, nav)), false);

  const noExplore = makeMockElement('DIV', { 'data-no-explore': 'true' }, body);
  assert.equal(isEligibleExploreClickTarget(makeMockElement('SPAN', {}, noExplore)), false);

  const viewfinder = makeMockElement('DIV', { 'data-testid': 'hero-live-viewfinder' }, body);
  assert.equal(isEligibleExploreClickTarget(makeMockElement('SPAN', {}, viewfinder)), false);

  const playHud = makeMockElement('DIV', { 'data-testid': 'play-hud' }, body);
  assert.equal(isEligibleExploreClickTarget(playHud), false);

  const noExploreClass = makeMockElement('DIV', {}, body, { className: 'card no-explore' });
  assert.equal(isEligibleExploreClickTarget(noExploreClass), false);
});

test('shiftRectsByScrollDelta updates viewport Y coordinates cleanly without mutating originals', () => {
  const original: DomRegionRect[] = [
    {
      id: 'spotlight-0',
      kind: 'card',
      left: 100,
      top: 500,
      right: 400,
      bottom: 800,
      width: 300,
      height: 300,
      centerX: 250,
      centerY: 650,
      priority: 2,
    },
  ];

  const shifted = shiftRectsByScrollDelta(original, -200);
  assert.equal(shifted[0].top, 300);
  assert.equal(shifted[0].bottom, 600);
  assert.equal(shifted[0].centerY, 450);
  assert.equal(shifted[0].left, 100);
  // Original cached snapshot stays intact
  assert.equal(original[0].top, 500);
});

test('syncHtmlScanIllumination stays aligned with canvas scan beam across non-zero scroll deltas', () => {
  const cardId = `spotlight-${getAppStableId({
    name: 'Skirmish Space',
    category: 'Arcade & Physics',
    link: 'https://example.com/skirmish',
  })}`;
  const measuredCard: DomRegionRect = {
    id: cardId,
    kind: 'card',
    left: 200,
    top: 400,
    right: 520,
    bottom: 680,
    width: 320,
    height: 280,
    centerX: 360,
    centerY: 540,
    priority: 2,
  };

  const scrollDeltaY = -180;
  const shiftedCards = shiftRectsByScrollDelta([measuredCard], scrollDeltaY);
  const exp = createInitialExplorationState(() => 0.5);
  exp.behavior = 'SCAN_CARD';
  exp.targetKind = 'card';
  exp.targetElementId = cardId;
  exp.targetRect = measuredCard;
  exp.targetPoint = { x: 160, y: 540 };
  exp.lookPoint = { x: measuredCard.centerX, y: measuredCard.centerY };
  exp.scanDuration = 2.5;
  exp.scanProgress = 0.5;

  stepExplorationController(
    exp,
    { x: 160, y: 360 },
    0,
    'auto',
    false,
    {
      enabled: true,
      fullscreenPlay: false,
      reducedMotion: false,
      viewportWidth: 1440,
      viewportHeight: 900,
      obstacles: [],
      spotlightCards: shiftedCards,
      textTargets: [],
      pointer: { x: 0, y: 0, active: false, isFinePointer: true, movedSinceMs: 0 },
      pendingClick: null,
    },
    0.033,
    () => 0.5
  );

  const mockCard = makeMockScanElement();
  const elementsById = new Map<string, HTMLElement>([[cardId, mockCard.el]]);
  const activeRef: ActiveScanDomRef = { element: null, id: null, kind: null };

  syncHtmlScanIllumination(exp.scanBeam, elementsById, activeRef);

  const expectedLocalY = exp.scanBeam.sweepY - exp.scanBeam.rectTop;
  const expectedLocalX = exp.scanBeam.sweepX - exp.scanBeam.rectLeft;
  assert.equal(mockCard.attrs.get('data-scan-active'), 'card');
  assert.equal(mockCard.props.get('--scan-x'), `${expectedLocalX.toFixed(1)}px`);
  assert.equal(mockCard.props.get('--scan-y'), `${expectedLocalY.toFixed(1)}px`);

  // After a geometry refresh at the new scroll position (scrollDeltaY = 0), local coordinates remain identical
  const refreshedCard = shiftedCards[0];
  exp.scanBeam = {
    ...exp.scanBeam,
    rectTop: refreshedCard.top,
    sweepY: refreshedCard.top + expectedLocalY,
  };
  syncHtmlScanIllumination(exp.scanBeam, elementsById, activeRef);
  assert.equal(mockCard.props.get('--scan-y'), `${expectedLocalY.toFixed(1)}px`);
});

test('evaluateExplorePointerUp rejects drag, scroll, hold, text selection, multi-touch, modal, manual pilot, and fullscreen play', () => {
  const surface = makeMockElement('SECTION');
  const baseDown = {
    pointerId: 1,
    x: 400,
    y: 300,
    scrollY: 120,
    time: 1000,
    eligible: true,
  };
  const baseUp = {
    down: baseDown,
    pointerId: 1,
    isPrimary: true,
    remainingActivePointers: 0,
    pointerType: 'mouse',
    button: 0,
    clientX: 403,
    clientY: 302,
    scrollY: 120,
    time: 1120,
    selectedText: '',
    playMode: false,
    manualPilot: false,
    modalOpen: false,
    target: surface,
  };

  assert.equal(evaluateExplorePointerUp(baseUp), true);
  assert.equal(evaluateExplorePointerUp({ ...baseUp, clientX: 412 }), false); // drag >= 8px
  assert.equal(evaluateExplorePointerUp({ ...baseUp, scrollY: 130 }), false); // scroll >= 6px
  assert.equal(evaluateExplorePointerUp({ ...baseUp, time: 1650 }), false); // hold > 550ms
  assert.equal(evaluateExplorePointerUp({ ...baseUp, selectedText: 'Skirmish' }), false); // text selection
  assert.equal(evaluateExplorePointerUp({ ...baseUp, remainingActivePointers: 1 }), false); // multi-touch
  assert.equal(evaluateExplorePointerUp({ ...baseUp, button: 2 }), false); // right-click
  assert.equal(evaluateExplorePointerUp({ ...baseUp, modalOpen: true }), false); // modal open
  assert.equal(evaluateExplorePointerUp({ ...baseUp, manualPilot: true }), false); // manual pilot
  assert.equal(evaluateExplorePointerUp({ ...baseUp, playMode: true }), false); // fullscreen play
});

test('getAppStableId stays identical regardless of list position or filtering', () => {
  const appA = {
    name: 'Skirmish: Space Arcade',
    category: 'Arcade & Physics',
    link: 'https://jbradbury.com/skirmish',
  };
  const appB = {
    name: 'Frostpine Dash',
    category: 'Watercolour & Winter',
    link: 'https://jbradbury.com/frostpine',
  };
  assert.equal(getAppStableId(appA), getAppStableId({ ...appA }));
  assert.notEqual(getAppStableId(appA), getAppStableId(appB));
  assert.match(getAppStableId(appA), /^skirmish-space-arcade-[a-z0-9]+$/);
});

test('triggerViewfinderPulse rate-limits per accent and respects disabled guard', () => {
  const mockEl = { dataset: {} as Record<string, string> } as unknown as HTMLElement;
  const pulseState = createViewfinderPulseState();

  assert.equal(triggerViewfinderPulse(mockEl, 'emerald', 1000, pulseState, true), false);
  assert.equal(mockEl.dataset.pulseAccent, undefined);

  assert.equal(triggerViewfinderPulse(mockEl, 'emerald', 1000, pulseState, false), true);
  assert.equal(mockEl.dataset.pulseAccent, 'emerald');

  // Immediate repeat within cooldown is throttled
  assert.equal(triggerViewfinderPulse(mockEl, 'emerald', 1100, pulseState, false), false);

  // Different higher-signal accent or post-cooldown succeeds
  assert.equal(triggerViewfinderPulse(mockEl, 'rose', 1120, pulseState, false), true);
  assert.equal(mockEl.dataset.pulseAccent, 'rose');
  assert.equal(triggerViewfinderPulse(mockEl, 'emerald', 1500, pulseState, false), true);
  assert.equal(mockEl.dataset.pulseAccent, 'emerald');
});
