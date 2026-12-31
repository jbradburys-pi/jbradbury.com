import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  computeGyroSteer,
  computeJoystickVector,
  extractRawGyroAxis,
  type MobileControlScheme,
} from '../utils/mobileControls';
import type { ManualInput } from '../utils/skirmishEngine';

interface MobileControlsOverlayProps {
  scheme: MobileControlScheme;
  autoFire: boolean;
  touchInputRef: MutableRefObject<ManualInput>;
  shipScreenPosRef: MutableRefObject<{ x: number; y: number }>;
  onSelectScheme: (scheme: MobileControlScheme) => void;
}

const STICK_MAX_RADIUS = 46;
const STICK_DEADZONE = 0.16;
const DRAG_MAX_RADIUS = 110;
const DRAG_DEADZONE = 0.14;

interface StickDomRefs {
  ring: HTMLDivElement | null;
  nub: HTMLDivElement | null;
}

type GyroStatus = 'idle' | 'needs-permission' | 'active' | 'denied' | 'unsupported';

interface DeviceOrientationEventConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

function getOrientationConstructor(): DeviceOrientationEventConstructorWithPermission | null {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
    return null;
  }
  return window.DeviceOrientationEvent as unknown as DeviceOrientationEventConstructorWithPermission;
}

function clearTouchInput(ref: MutableRefObject<ManualInput>, autoFire: boolean): void {
  const input = ref.current;
  input.left = false;
  input.right = false;
  input.thrust = false;
  input.brake = false;
  input.fire = false;
  input.moveX = 0;
  input.moveY = 0;
  input.aimX = 0;
  input.aimY = 0;
  input.steer = 0;
  input.autoFire = autoFire;
}

export function MobileControlsOverlay({
  scheme,
  autoFire,
  touchInputRef,
  shipScreenPosRef,
  onSelectScheme,
}: MobileControlsOverlayProps) {
  // Keep autoFire synchronized inside touchInputRef immediately
  useEffect(() => {
    touchInputRef.current.autoFire =
      scheme === 'classic' || scheme === 'gyro' ? autoFire : false;
  }, [autoFire, scheme, touchInputRef]);

  // Clear all directional/fire state whenever scheme changes or unmounts
  useEffect(() => {
    clearTouchInput(
      touchInputRef,
      scheme === 'classic' || scheme === 'gyro' ? autoFire : false
    );
    const resetAll = () => {
      clearTouchInput(
        touchInputRef,
        scheme === 'classic' || scheme === 'gyro' ? autoFire : false
      );
    };
    window.addEventListener('blur', resetAll);
    document.addEventListener('visibilitychange', resetAll);
    return () => {
      window.removeEventListener('blur', resetAll);
      document.removeEventListener('visibilitychange', resetAll);
      clearTouchInput(touchInputRef, false);
    };
  }, [scheme, autoFire, touchInputRef]);

  if (scheme === 'twin-stick') {
    return <TwinStickOverlay touchInputRef={touchInputRef} />;
  }

  if (scheme === 'classic') {
    return (
      <ClassicButtonsOverlay touchInputRef={touchInputRef} autoFire={autoFire} />
    );
  }

  if (scheme === 'drag') {
    return (
      <TouchDragOverlay
        touchInputRef={touchInputRef}
        shipScreenPosRef={shipScreenPosRef}
      />
    );
  }

  return (
    <GyroTiltOverlay
      touchInputRef={touchInputRef}
      autoFire={autoFire}
      onSwitchToTwinStick={() => onSelectScheme('twin-stick')}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  1. Twin-Stick Floating Virtual Joysticks (Default on touch devices)       */
/* -------------------------------------------------------------------------- */

function TwinStickOverlay({
  touchInputRef,
}: {
  touchInputRef: MutableRefObject<ManualInput>;
}) {
  const leftZoneRef = useRef<HTMLDivElement | null>(null);
  const rightZoneRef = useRef<HTMLDivElement | null>(null);
  const leftStickDom = useRef<StickDomRefs>({ ring: null, nub: null });
  const rightStickDom = useRef<StickDomRefs>({ ring: null, nub: null });
  const leftState = useRef<{
    pointerId: number | null;
    originX: number;
    originY: number;
  }>({ pointerId: null, originX: 0, originY: 0 });
  const rightState = useRef<{
    pointerId: number | null;
    originX: number;
    originY: number;
  }>({ pointerId: null, originX: 0, originY: 0 });

  const setIdleVisual = (side: 'left' | 'right') => {
    const dom = side === 'left' ? leftStickDom.current : rightStickDom.current;
    if (dom.ring) {
      dom.ring.style.left = '';
      dom.ring.style.top = '';
      dom.ring.style.transform = '';
      dom.ring.dataset.active = 'false';
      dom.ring.style.opacity = '';
    }
    if (dom.nub) {
      dom.nub.style.transform = 'translate3d(0px, 0px, 0px)';
      dom.nub.dataset.active = 'false';
    }
  };

  const setActiveRingOrigin = (side: 'left' | 'right', x: number, y: number) => {
    const dom = side === 'left' ? leftStickDom.current : rightStickDom.current;
    if (!dom.ring) return;
    const minX = 56;
    const maxX = Math.max(minX, window.innerWidth - 56);
    const minY = 104;
    const maxY = Math.max(minY, window.innerHeight - 56);
    const cx = Math.max(minX, Math.min(maxX, x));
    const cy = Math.max(minY, Math.min(maxY, y));
    dom.ring.style.left = `${cx}px`;
    dom.ring.style.top = `${cy}px`;
    dom.ring.style.transform = 'translate3d(-50%, -50%, 0)';
    dom.ring.style.opacity = '1';
    dom.ring.dataset.active = 'true';
  };

  const updateStickVisual = (
    side: 'left' | 'right',
    nubX: number,
    nubY: number,
    active: boolean
  ) => {
    const dom = side === 'left' ? leftStickDom.current : rightStickDom.current;
    if (dom.nub) {
      dom.nub.style.transform = `translate3d(${nubX.toFixed(1)}px, ${nubY.toFixed(1)}px, 0px)`;
      dom.nub.dataset.active = active ? 'true' : 'false';
    }
  };

  const handleDown = (side: 'left' | 'right') => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const state = side === 'left' ? leftState.current : rightState.current;
    if (state.pointerId !== null) return;
    state.pointerId = e.pointerId;
    state.originX = e.clientX;
    state.originY = e.clientY;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic event environments lacking pointer capture.
    }
    setActiveRingOrigin(side, e.clientX, e.clientY);
    updateStickVisual(side, 0, 0, false);
  };

  const handleMove = (side: 'left' | 'right') => (e: React.PointerEvent<HTMLDivElement>) => {
    const state = side === 'left' ? leftState.current : rightState.current;
    if (state.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dx = e.clientX - state.originX;
    const dy = e.clientY - state.originY;
    const vec = computeJoystickVector(dx, dy, STICK_MAX_RADIUS, STICK_DEADZONE);
    updateStickVisual(side, vec.nubX, vec.nubY, vec.active);

    if (side === 'left') {
      touchInputRef.current.moveX = vec.x;
      touchInputRef.current.moveY = vec.y;
    } else {
      touchInputRef.current.aimX = vec.x;
      touchInputRef.current.aimY = vec.y;
      touchInputRef.current.fire = vec.active;
    }
  };

  const handleUp = (side: 'left' | 'right') => (e: React.PointerEvent<HTMLDivElement>) => {
    const state = side === 'left' ? leftState.current : rightState.current;
    if (state.pointerId !== e.pointerId) return;
    state.pointerId = null;
    if (side === 'left') {
      touchInputRef.current.moveX = 0;
      touchInputRef.current.moveY = 0;
    } else {
      touchInputRef.current.aimX = 0;
      touchInputRef.current.aimY = 0;
      touchInputRef.current.fire = false;
    }
    setIdleVisual(side);
  };

  return (
    <div
      data-testid="mobile-controls-twin-stick"
      className="fixed inset-0 pointer-events-none select-none overflow-hidden"
    >
      {/* Left Floating Move & Thrust Zone */}
      <div
        ref={leftZoneRef}
        data-testid="stick-zone-left"
        style={{ touchAction: 'none' }}
        onPointerDown={handleDown('left')}
        onPointerMove={handleMove('left')}
        onPointerUp={handleUp('left')}
        onPointerCancel={handleUp('left')}
        onLostPointerCapture={handleUp('left')}
        className="pointer-events-auto fixed left-0 bottom-0 w-1/2 h-[68%]"
        aria-label="Virtual movement joystick area"
      />

      {/* Right Floating Aim & Auto-Fire Zone */}
      <div
        ref={rightZoneRef}
        data-testid="stick-zone-right"
        style={{ touchAction: 'none' }}
        onPointerDown={handleDown('right')}
        onPointerMove={handleMove('right')}
        onPointerUp={handleUp('right')}
        onPointerCancel={handleUp('right')}
        onLostPointerCapture={handleUp('right')}
        className="pointer-events-auto fixed right-0 bottom-0 w-1/2 h-[68%]"
        aria-label="Virtual aim and fire joystick area"
      />

      {/* Left Stick Ring (Amber / Gold Thrust) */}
      <div
        ref={(el) => {
          leftStickDom.current.ring = el;
        }}
        data-testid="stick-left-ring"
        data-active="false"
        className="pointer-events-none fixed left-[max(1.5rem,env(safe-area-inset-left))] bottom-[max(1.75rem,env(safe-area-inset-bottom))] w-[108px] h-[108px] rounded-full border border-[#F59E0B]/40 bg-[#0D1218]/45 flex items-center justify-center transition-opacity duration-150 opacity-80 data-[active=true]:border-[#FBBF24]/90 data-[active=true]:bg-[#F59E0B]/14 data-[active=true]:shadow-[0_0_24px_rgba(245,158,11,0.32)]"
      >
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full border border-dashed border-[#F59E0B]/20"
        />
        <span
          aria-hidden="true"
          className="absolute -top-5 font-mono text-[9px] tracking-[0.18em] text-[#FDE68A]/70 whitespace-nowrap"
        >
          MOVE
        </span>
        <div
          ref={(el) => {
            leftStickDom.current.nub = el;
          }}
          data-active="false"
          style={{ transform: 'translate3d(0px, 0px, 0px)' }}
          className="w-11 h-11 rounded-full border-2 border-[#F59E0B]/70 bg-[#F59E0B]/25 shadow-[0_0_12px_rgba(245,158,11,0.3)] data-[active=true]:border-[#FEF3C7] data-[active=true]:bg-[#FBBF24]/55 data-[active=true]:shadow-[0_0_22px_rgba(251,191,36,0.75)]"
        />
      </div>

      {/* Right Stick Ring (Cyan Aim & Auto-Fire) */}
      <div
        ref={(el) => {
          rightStickDom.current.ring = el;
        }}
        data-testid="stick-right-ring"
        data-active="false"
        className="pointer-events-none fixed right-[max(1.5rem,env(safe-area-inset-right))] bottom-[max(1.75rem,env(safe-area-inset-bottom))] w-[108px] h-[108px] rounded-full border border-[#38BDF8]/40 bg-[#0D1218]/45 flex items-center justify-center transition-opacity duration-150 opacity-80 data-[active=true]:border-[#7DD3FC]/90 data-[active=true]:bg-[#38BDF8]/16 data-[active=true]:shadow-[0_0_24px_rgba(56,189,248,0.36)]"
      >
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full border border-dashed border-[#38BDF8]/20"
        />
        <span
          aria-hidden="true"
          className="absolute -top-5 font-mono text-[9px] tracking-[0.18em] text-[#BAE6FD]/75 whitespace-nowrap"
        >
          AIM · FIRE
        </span>
        <div
          ref={(el) => {
            rightStickDom.current.nub = el;
          }}
          data-active="false"
          style={{ transform: 'translate3d(0px, 0px, 0px)' }}
          className="w-11 h-11 rounded-full border-2 border-[#38BDF8]/75 bg-[#38BDF8]/25 shadow-[0_0_12px_rgba(56,189,248,0.32)] data-[active=true]:border-[#E0F2FE] data-[active=true]:bg-[#38BDF8]/60 data-[active=true]:shadow-[0_0_22px_rgba(56,189,248,0.85)]"
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. Classic Buttons (Upgraded slide-to-turn + stacked Thrust / Fire)       */
/* -------------------------------------------------------------------------- */

function ClassicButtonsOverlay({
  touchInputRef,
  autoFire,
}: {
  touchInputRef: MutableRefObject<ManualInput>;
  autoFire: boolean;
}) {
  const turnPadRef = useRef<HTMLDivElement | null>(null);
  const turnPointerIdRef = useRef<number | null>(null);
  const [turnDir, setTurnDir] = useState<'none' | 'left' | 'right'>('none');
  const [thrustHeld, setThrustHeld] = useState(false);
  const [fireHeld, setFireHeld] = useState(false);

  const applyTurnFromClientX = useCallback(
    (clientX: number) => {
      const pad = turnPadRef.current;
      if (!pad) return;
      const rect = pad.getBoundingClientRect();
      const mid = rect.left + rect.width * 0.5;
      const next: 'left' | 'right' = clientX < mid ? 'left' : 'right';
      touchInputRef.current.left = next === 'left';
      touchInputRef.current.right = next === 'right';
      setTurnDir(next);
    },
    [touchInputRef]
  );

  const handleTurnDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (turnPointerIdRef.current !== null) return;
    turnPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events.
    }
    applyTurnFromClientX(e.clientX);
  };

  const handleTurnMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (turnPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    applyTurnFromClientX(e.clientX);
  };

  const handleTurnUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (turnPointerIdRef.current !== e.pointerId) return;
    turnPointerIdRef.current = null;
    touchInputRef.current.left = false;
    touchInputRef.current.right = false;
    setTurnDir('none');
  };

  const bindRightButton = (
    control: 'thrust' | 'fire',
    setActive: (val: boolean) => void
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events.
      }
      touchInputRef.current[control] = true;
      setActive(true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      touchInputRef.current[control] = false;
      setActive(false);
    },
    onPointerCancel: () => {
      touchInputRef.current[control] = false;
      setActive(false);
    },
    onLostPointerCapture: () => {
      touchInputRef.current[control] = false;
      setActive(false);
    },
  });

  return (
    <div
      data-testid="mobile-controls-classic"
      className="fixed inset-x-0 bottom-0 pointer-events-none select-none flex items-end justify-between px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
    >
      {/* Bottom-left connected slide-to-turn pad */}
      <div className="flex flex-col gap-1.5 items-start">
        <span className="font-mono text-[9px] tracking-[0.16em] text-[#8FA4BA]/75 pl-1">
          SLIDE TO TURN
        </span>
        <div
          ref={turnPadRef}
          data-testid="touch-turn-pad"
          style={{ touchAction: 'none' }}
          onPointerDown={handleTurnDown}
          onPointerMove={handleTurnMove}
          onPointerUp={handleTurnUp}
          onPointerCancel={handleTurnUp}
          onLostPointerCapture={handleTurnUp}
          className="pointer-events-auto flex items-stretch rounded-2xl border border-[#2A394C]/90 bg-[#0D1218]/78 overflow-hidden select-none shadow-[0_0_20px_rgba(13,18,24,0.45)]"
        >
          <div
            data-testid="touch-left"
            data-active={turnDir === 'left' ? 'true' : 'false'}
            className={`w-[74px] h-[64px] flex items-center justify-center text-xl font-bold border-r border-[#2A394C]/70 transition-colors ${
              turnDir === 'left'
                ? 'bg-[#F59E0B]/28 text-[#FEF3C7] shadow-[inset_0_0_16px_rgba(245,158,11,0.35)]'
                : 'text-[#CBD5E1]'
            }`}
          >
            &#9664;
          </div>
          <div
            data-testid="touch-right"
            data-active={turnDir === 'right' ? 'true' : 'false'}
            className={`w-[74px] h-[64px] flex items-center justify-center text-xl font-bold transition-colors ${
              turnDir === 'right'
                ? 'bg-[#F59E0B]/28 text-[#FEF3C7] shadow-[inset_0_0_16px_rgba(245,158,11,0.35)]'
                : 'text-[#CBD5E1]'
            }`}
          >
            &#9654;
          </div>
        </div>
      </div>

      {/* Bottom-right stacked Thrust + Fire buttons */}
      <div className="pointer-events-auto flex flex-col gap-2.5 items-end">
        <button
          type="button"
          aria-label="Thrust forward"
          data-testid="touch-thrust"
          style={{ touchAction: 'none' }}
          {...bindRightButton('thrust', setThrustHeld)}
          className={`min-w-[96px] min-h-[54px] px-4 rounded-xl border font-mono text-xs font-semibold tracking-wider select-none flex items-center justify-center transition-all cursor-pointer ${
            thrustHeld
              ? 'bg-[#F59E0B]/42 border-[#FEF3C7] text-[#FFFBEB] shadow-[0_0_20px_rgba(251,191,36,0.45)]'
              : 'bg-[#261D12]/82 border-[#F59E0B]/58 text-[#FDE68A]'
          }`}
        >
          THRUST
        </button>

        <button
          type="button"
          aria-label="Fire laser"
          data-testid="touch-fire"
          style={{ touchAction: 'none' }}
          {...bindRightButton('fire', setFireHeld)}
          className={`min-w-[96px] min-h-[60px] px-4 rounded-2xl border-2 font-mono text-xs font-semibold tracking-wider select-none flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
            fireHeld
              ? 'bg-[#38BDF8]/44 border-[#E0F2FE] text-[#F0F9FF] shadow-[0_0_22px_rgba(56,189,248,0.55)]'
              : autoFire
              ? 'bg-[#102636]/86 border-[#38BDF8]/80 text-[#E0F2FE]'
              : 'bg-[#0F202D]/82 border-[#38BDF8]/65 text-[#BAE6FD]'
          }`}
        >
          <span>FIRE</span>
          {autoFire && (
            <span className="text-[8px] tracking-[0.18em] text-[#7DD3FC]">
              AUTO ON
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. Touch & Drag (One-Handed Playfield Steering + Auto-Fire)               */
/* -------------------------------------------------------------------------- */

function TouchDragOverlay({
  touchInputRef,
  shipScreenPosRef,
}: {
  touchInputRef: MutableRefObject<ManualInput>;
  shipScreenPosRef: MutableRefObject<{ x: number; y: number }>;
}) {
  const activePointerRef = useRef<{
    pointerId: number | null;
    x: number;
    y: number;
  }>({ pointerId: null, x: 0, y: 0 });
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);

  const stopLoop = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const applyDragVector = useCallback(() => {
    const ptr = activePointerRef.current;
    if (ptr.pointerId === null) return;
    const ship = shipScreenPosRef.current;
    const dx = ptr.x - ship.x;
    const dy = ptr.y - ship.y;
    const vec = computeJoystickVector(dx, dy, DRAG_MAX_RADIUS, DRAG_DEADZONE);
    touchInputRef.current.moveX = vec.x;
    touchInputRef.current.moveY = vec.y;
    if (vec.active) {
      touchInputRef.current.aimX = vec.x;
      touchInputRef.current.aimY = vec.y;
    }
    touchInputRef.current.fire = true;
  }, [shipScreenPosRef, touchInputRef]);

  const startLoop = useCallback(() => {
    if (rafRef.current) return;
    const step = () => {
      if (activePointerRef.current.pointerId === null) {
        rafRef.current = 0;
        return;
      }
      applyDragVector();
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, [applyDragVector]);

  useEffect(() => () => stopLoop(), [stopLoop]);

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (activePointerRef.current.pointerId !== null) return;
    activePointerRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events.
    }
    if (reticleRef.current) {
      reticleRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      reticleRef.current.style.opacity = '1';
    }
    applyDragVector();
    startLoop();
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current.pointerId !== e.pointerId) return;
    e.preventDefault();
    activePointerRef.current.x = e.clientX;
    activePointerRef.current.y = e.clientY;
    if (reticleRef.current) {
      reticleRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
    }
    applyDragVector();
  };

  const handleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current.pointerId !== e.pointerId) return;
    activePointerRef.current.pointerId = null;
    stopLoop();
    touchInputRef.current.moveX = 0;
    touchInputRef.current.moveY = 0;
    touchInputRef.current.aimX = 0;
    touchInputRef.current.aimY = 0;
    touchInputRef.current.fire = false;
    if (reticleRef.current) {
      reticleRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      data-testid="mobile-controls-drag"
      className="fixed inset-0 pointer-events-none select-none overflow-hidden"
    >
      <div
        data-testid="drag-playfield"
        style={{ touchAction: 'none' }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onLostPointerCapture={handleUp}
        className="pointer-events-auto fixed inset-x-0 top-[96px] sm:top-[76px] bottom-0"
        aria-label="Touch and drag anywhere to steer and auto-fire"
      />

      {/* Glowing reticle ring beneath the finger */}
      <div
        ref={reticleRef}
        data-testid="drag-reticle"
        style={{ opacity: 0, transform: 'translate3d(50vw, 50vh, 0) translate(-50%, -50%)' }}
        className="pointer-events-none fixed left-0 top-0 w-16 h-16 rounded-full border-2 border-[#38BDF8]/80 bg-[#38BDF8]/10 shadow-[0_0_24px_rgba(56,189,248,0.45)] flex items-center justify-center transition-opacity duration-100"
      >
        <div className="w-2.5 h-2.5 rounded-full bg-[#FBBF24] shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
      </div>

      <div className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] flex justify-center pointer-events-none">
        <p className="font-mono text-[10px] tracking-[0.14em] text-[#BAE6FD]/90 bg-[#0D1218]/78 border border-[#38BDF8]/35 px-3 py-1 rounded-md whitespace-nowrap">
          HOLD &amp; DRAG TO STEER · AUTO-FIRE ACTIVE
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. Tilt / Gyro Steering (Left Half Thrust, Right Half Fire)               */
/* -------------------------------------------------------------------------- */

function GyroTiltOverlay({
  touchInputRef,
  autoFire,
  onSwitchToTwinStick,
}: {
  touchInputRef: MutableRefObject<ManualInput>;
  autoFire: boolean;
  onSwitchToTwinStick: () => void;
}) {
  const [status, setStatus] = useState<GyroStatus>(() => {
    const ctor = getOrientationConstructor();
    if (!ctor) return 'unsupported';
    return typeof ctor.requestPermission === 'function' ? 'needs-permission' : 'active';
  });
  const neutralOffsetRef = useRef<number>(0);
  const lastRawAxisRef = useRef<number>(0);
  const meterBarRef = useRef<HTMLDivElement | null>(null);
  const leftPointerRef = useRef<number | null>(null);
  const rightPointerRef = useRef<number | null>(null);
  const [thrustHeld, setThrustHeld] = useState(false);
  const [fireHeld, setFireHeld] = useState(false);

  const calibrate = useCallback(() => {
    neutralOffsetRef.current = lastRawAxisRef.current;
    touchInputRef.current.steer = 0;
    if (meterBarRef.current) {
      meterBarRef.current.style.transform = 'translateX(0px)';
    }
  }, [touchInputRef]);

  const requestPermission = useCallback(async () => {
    const ctor = getOrientationConstructor();
    if (!ctor) {
      setStatus('unsupported');
      return;
    }
    if (typeof ctor.requestPermission !== 'function') {
      calibrate();
      setStatus('active');
      return;
    }
    try {
      const result = await ctor.requestPermission();
      if (result === 'granted') {
        calibrate();
        setStatus('active');
      } else {
        setStatus('denied');
      }
    } catch {
      setStatus('denied');
    }
  }, [calibrate]);

  useEffect(() => {
    if (status !== 'active') {
      touchInputRef.current.steer = 0;
      return;
    }

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const isLandscape = window.innerWidth > window.innerHeight;
      const rawAxis = extractRawGyroAxis(event.beta, event.gamma, isLandscape);
      lastRawAxisRef.current = rawAxis;
      const steer = computeGyroSteer(
        event.beta,
        event.gamma,
        isLandscape,
        neutralOffsetRef.current
      );
      touchInputRef.current.steer = steer;
      if (meterBarRef.current) {
        meterBarRef.current.style.transform = `translateX(${(steer * 28).toFixed(1)}px)`;
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      touchInputRef.current.steer = 0;
    };
  }, [status, touchInputRef]);

  const bindHalfZone = (side: 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const idRef = side === 'left' ? leftPointerRef : rightPointerRef;
      if (idRef.current !== null) return;
      idRef.current = e.pointerId;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events.
      }
      if (side === 'left') {
        touchInputRef.current.thrust = true;
        setThrustHeld(true);
      } else {
        touchInputRef.current.fire = true;
        setFireHeld(true);
      }
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      const idRef = side === 'left' ? leftPointerRef : rightPointerRef;
      if (idRef.current !== e.pointerId) return;
      idRef.current = null;
      if (side === 'left') {
        touchInputRef.current.thrust = false;
        setThrustHeld(false);
      } else {
        touchInputRef.current.fire = false;
        setFireHeld(false);
      }
    },
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => {
      const idRef = side === 'left' ? leftPointerRef : rightPointerRef;
      if (idRef.current !== e.pointerId) return;
      idRef.current = null;
      if (side === 'left') {
        touchInputRef.current.thrust = false;
        setThrustHeld(false);
      } else {
        touchInputRef.current.fire = false;
        setFireHeld(false);
      }
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLDivElement>) => {
      const idRef = side === 'left' ? leftPointerRef : rightPointerRef;
      if (idRef.current !== e.pointerId) return;
      idRef.current = null;
      if (side === 'left') {
        touchInputRef.current.thrust = false;
        setThrustHeld(false);
      } else {
        touchInputRef.current.fire = false;
        setFireHeld(false);
      }
    },
  });

  return (
    <div
      data-testid="mobile-controls-gyro"
      className="fixed inset-0 pointer-events-none select-none overflow-hidden"
    >
      {/* Left half: Hold to Thrust */}
      <div
        data-testid="gyro-zone-thrust"
        style={{ touchAction: 'none' }}
        {...bindHalfZone('left')}
        className={`pointer-events-auto fixed left-0 top-[96px] sm:top-[76px] bottom-0 w-1/2 transition-colors ${
          thrustHeld ? 'bg-[#F59E0B]/8' : ''
        }`}
        aria-label="Hold left side to thrust"
      >
        <div
          className={`pointer-events-none fixed left-[max(1.25rem,env(safe-area-inset-left))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] px-3.5 py-2 rounded-xl border font-mono text-[10px] tracking-[0.16em] transition-all ${
            thrustHeld
              ? 'border-[#FBBF24] bg-[#F59E0B]/30 text-[#FFFBEB]'
              : 'border-[#F59E0B]/35 bg-[#0D1218]/45 text-[#FDE68A]/75'
          }`}
        >
          HOLD THRUST
        </div>
      </div>

      {/* Right half: Hold to Fire */}
      <div
        data-testid="gyro-zone-fire"
        style={{ touchAction: 'none' }}
        {...bindHalfZone('right')}
        className={`pointer-events-auto fixed right-0 top-[96px] sm:top-[76px] bottom-0 w-1/2 transition-colors ${
          fireHeld ? 'bg-[#38BDF8]/8' : ''
        }`}
        aria-label="Hold right side to fire"
      >
        <div
          className={`pointer-events-none fixed right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] px-3.5 py-2 rounded-xl border font-mono text-[10px] tracking-[0.16em] transition-all ${
            fireHeld
              ? 'border-[#7DD3FC] bg-[#38BDF8]/30 text-[#F0F9FF]'
              : autoFire
              ? 'border-[#38BDF8]/65 bg-[#38BDF8]/18 text-[#BAE6FD]'
              : 'border-[#38BDF8]/35 bg-[#0D1218]/45 text-[#BAE6FD]/75'
          }`}
        >
          {autoFire ? 'AUTO-FIRE ON' : 'HOLD FIRE'}
        </div>
      </div>

      {/* Calibration / Permission Pill positioned cleanly above corner labels */}
      <div className="pointer-events-auto fixed inset-x-0 bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+3.5rem))] flex justify-center px-3">
        <div className="flex flex-col items-center gap-1.5 bg-[#0D1218]/86 border border-[#2A394C]/85 rounded-xl px-3.5 py-2">
          {status === 'needs-permission' && (
            <button
              type="button"
              onClick={requestPermission}
              className="px-3 py-1 rounded-md bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0D1218] font-mono text-[10px] font-semibold tracking-wider cursor-pointer"
            >
              ENABLE TILT
            </button>
          )}

          {status === 'active' && (
            <div className="flex items-center gap-2.5">
              <div className="relative w-16 h-1.5 rounded-full bg-[#1E2A38] overflow-hidden">
                <div
                  aria-hidden="true"
                  className="absolute left-1/2 top-0 bottom-0 w-px bg-[#8FA4BA]/50"
                />
                <div
                  ref={meterBarRef}
                  style={{ transform: 'translateX(0px)' }}
                  className="w-2.5 h-full rounded-full bg-[#FBBF24] mx-auto"
                />
              </div>
              <button
                type="button"
                onClick={calibrate}
                data-testid="gyro-calibrate"
                className="px-2.5 py-1 rounded-md border border-[#F59E0B]/55 bg-[#F59E0B]/16 text-[#FDE68A] font-mono text-[10px] font-medium tracking-wider hover:bg-[#F59E0B]/28 cursor-pointer"
              >
                CALIBRATE
              </button>
            </div>
          )}

          {(status === 'denied' || status === 'unsupported') && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-[#FDA4AF]">
                {status === 'denied' ? 'Tilt blocked' : 'No tilt sensor'}
              </span>
              <button
                type="button"
                onClick={onSwitchToTwinStick}
                className="px-2 py-0.5 rounded bg-[#F59E0B]/20 border border-[#F59E0B]/50 text-[#FDE68A] font-mono text-[10px] cursor-pointer"
              >
                Use Twin-Stick
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
