import { useRef, useState } from 'react';

interface VirtualControlsProps {
  visible: boolean;
  isLanding: boolean;
  missiles: number;
  isLocked: boolean;
  rollCooldown: number;
  onStickChange: (active: boolean, x: number, y: number) => void;
  onFireChange: (firing: boolean) => void;
  onMissile: () => void;
  onRoll: () => void;
}

const MAX_RADIUS = 38;

export function VirtualControls({
  visible,
  isLanding,
  missiles,
  isLocked,
  rollCooldown,
  onStickChange,
  onFireChange,
  onMissile,
  onRoll,
}: VirtualControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);
  const firePointerId = useRef<number | null>(null);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [firing, setFiring] = useState(false);

  if (!visible) return null;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxR = Math.min(MAX_RADIUS, rect.width * 0.36);
    const clamped = Math.min(dist, maxR);
    const angle = dist > 0 ? Math.atan2(dy, dx) : 0;
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    setKnobOffset({ x: kx, y: ky });
    onStickChange(true, maxR > 0 ? kx / maxR : 0, maxR > 0 ? ky / maxR : 0);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    stickPointerId.current = e.pointerId;
    setStickActive(true);
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const releaseStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore already released pointer
    }
    stickPointerId.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onStickChange(false, 0, 0);
  };

  const handleFireDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    firePointerId.current = e.pointerId;
    setFiring(true);
    onFireChange(true);
  };

  const releaseFire = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (firePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore already released pointer
    }
    firePointerId.current = null;
    setFiring(false);
    onFireChange(false);
  };

  const rollReady = rollCooldown <= 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[21%] sm:bottom-6 z-20 flex items-end justify-between px-4 sm:px-7">
      {/* Left: Multi-touch Analog Virtual Joystick */}
      <div
        ref={baseRef}
        role="application"
        aria-label={isLanding ? 'Virtual Glidepath Joystick' : 'Virtual Flight Joystick'}
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={releaseStick}
        onPointerCancel={releaseStick}
        className={`pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing transition-colors ${
          stickActive
            ? 'bg-[#0f1726]/70 border-[#48e58b]/80'
            : 'bg-[#0b101b]/45 border-white/25 hover:border-white/45'
        }`}
      >
        {/* Cardinal tick marks */}
        <span aria-hidden="true" className="absolute top-2 left-1/2 -translate-x-1/2 w-1 h-2 bg-white/40" />
        <span aria-hidden="true" className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1 h-2 bg-white/40" />
        <span aria-hidden="true" className="absolute left-2 top-1/2 -translate-y-1/2 w-2 h-1 bg-white/40" />
        <span aria-hidden="true" className="absolute right-2 top-1/2 -translate-y-1/2 w-2 h-1 bg-white/40" />

        {/* Subtle center ring */}
        <span aria-hidden="true" className="w-10 h-10 rounded-full border border-white/15" />

        {/* Movable analog thumb nub */}
        <span
          aria-hidden="true"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className={`absolute w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 shadow-lg transition-colors ${
            stickActive
              ? 'bg-[#48e58b]/85 border-[#d8ffea]'
              : 'bg-[#f7b249]/75 border-[#fff4cc]'
          }`}
        />
      </div>

      {/* Right: Fire, Missile & Barrel Roll Action Cluster */}
      {!isLanding && (
        <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3 touch-none select-none">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onRoll();
              }}
              aria-label="Barrel Roll"
              className={`font-pixel text-[9px] sm:text-[10px] w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                rollReady
                  ? 'bg-[#192338]/75 border-[#fde047]/80 text-[#fde047] active:scale-95'
                  : 'bg-[#0f141f]/55 border-white/15 text-slate-500'
              }`}
            >
              ROLL
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onMissile();
              }}
              aria-label={`Fire Missile (${missiles} left)`}
              className={`font-pixel text-[9px] sm:text-[10px] w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 flex flex-col items-center justify-center leading-tight transition-transform cursor-pointer ${
                missiles <= 0
                  ? 'bg-[#0f141f]/55 border-white/15 text-slate-500'
                  : isLocked
                  ? 'bg-[#d92626]/85 border-[#ffe066] text-[#fff8cc] scale-105 active:scale-95'
                  : 'bg-[#993218]/75 border-[#ffbe4d]/80 text-[#fff2cc] active:scale-95'
              }`}
            >
              <span>MSL</span>
              <span className="text-[8px] opacity-90">{missiles}</span>
            </button>
          </div>

          {/* Primary Vulcan Fire Trigger */}
          <button
            type="button"
            onPointerDown={handleFireDown}
            onPointerUp={releaseFire}
            onPointerCancel={releaseFire}
            aria-label="Fire Vulcan Cannon"
            className={`font-pixel text-[10px] sm:text-xs w-20 h-20 sm:w-24 sm:h-24 rounded-full border-2 flex items-center justify-center shadow-lg transition-transform cursor-pointer ${
              firing
                ? 'bg-[#ff5f24]/90 border-[#fff8cc] text-white scale-95'
                : 'bg-[#e04824]/78 border-[#ffd478]/85 text-[#fff8e6] hover:bg-[#ed5530]/85'
            }`}
          >
            FIRE
          </button>
        </div>
      )}
    </div>
  );
}
