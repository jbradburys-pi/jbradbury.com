import { PLAY_H, VIEW_H, VIEW_W } from './constants';
import { Enemy, MissionPalette, PickupKind } from './types';

// Snap to 0.5 logical increments = exact integer pixels on the 640x400 hi-DPI buffer
function hpx(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, Math.max(0.5, Math.round(w * 2) / 2), Math.max(0.5, Math.round(h * 2) / 2));
}

// Crisp hi-DPI sky band dither transition (ordered checkerboard at true 1px on 640x400)
function drawDitherBand(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  color: string,
  density: 'light' | 'mid',
): void {
  ctx.fillStyle = color;
  if (density === 'mid') {
    for (let x = x0; x < x1; x += 2) {
      ctx.fillRect(x, y, 1, 1);
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  } else {
    for (let x = x0; x < x1; x += 4) {
      ctx.fillRect(x, y, 1, 1);
      ctx.fillRect(x + 2, y + 1, 1, 1);
    }
  }
}

// Rich 16-bit/32-bit high-color sky, slatted retro sun/moon, 3-layer rim-lit mountains, and dense perspective ocean
export function drawSkyAndSea(
  ctx: CanvasRenderingContext2D,
  palette: MissionPalette,
  horizonY: number,
  rollRad: number,
  scrollZ: number,
  headingX: number,
  time: number,
  lightningFlash: number,
  clipH: number = PLAY_H,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, clipH);
  ctx.clip();

  // Base zenith fill
  ctx.fillStyle = palette.skyZenith;
  ctx.fillRect(0, 0, VIEW_W, clipH);

  // Subtle banking transform around center of playfield horizon
  ctx.translate(VIEW_W / 2, horizonY);
  ctx.rotate(rollRad);

  const halfW = VIEW_W * 0.9;
  const skyTopY = -VIEW_H;

  // Smooth multi-stop atmospheric sky gradient
  const skyGrad = ctx.createLinearGradient(0, -108, 0, 2);
  skyGrad.addColorStop(0.0, palette.skyZenith);
  skyGrad.addColorStop(0.18, palette.skyTop);
  skyGrad.addColorStop(0.38, palette.skyUpperMid);
  skyGrad.addColorStop(0.58, palette.skyMid);
  skyGrad.addColorStop(0.80, palette.skyLow);
  skyGrad.addColorStop(0.95, palette.horizon);
  skyGrad.addColorStop(1.0, palette.horizonGlow);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-halfW, skyTopY, halfW * 2, -skyTopY + 2);

  // Subtle hi-DPI pixel dither bands for authentic high-color CPS-2 / Neo Geo arcade texture
  drawDitherBand(ctx, -halfW, halfW, -76, palette.skyUpperMid, 'light');
  drawDitherBand(ctx, -halfW, halfW, -54, palette.skyMid, 'light');
  drawDitherBand(ctx, -halfW, halfW, -32, palette.skyLow, 'light');
  drawDitherBand(ctx, -halfW, halfW, -12, palette.horizon, 'light');

  // Distant wispy high-altitude cirrus bands catching horizon light
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const cy = -58 + i * 7.5;
    const cx = (((i * 89 + headingX * -14 + time * (1.2 + i * 0.25)) % 420) + 420) % 420 - 210;
    const cw = 34 + (i % 3) * 20;
    ctx.fillStyle = i > 3 ? palette.cloudHighlight : palette.cloudLight;
    ctx.globalAlpha = 0.14 + (i / 10);
    ctx.fillRect(Math.round(cx * 2) / 2, cy, cw, 1);
    ctx.fillRect(Math.round((cx + 8) * 2) / 2, cy - 0.5, cw * 0.6, 0.5);
  }
  ctx.restore();

  // High-color multi-temperature night stars
  if (palette.isNight) {
    const starColors = ['#ffffff', '#cceeff', '#ffe9b8', '#99d6ff'];
    for (let i = 0; i < 68; i++) {
      const sx = (((i * 53.7 + headingX * 32) % 380) + 380) % 380 - 190;
      const sy = -98 + ((i * 23.4) % 78);
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * (2.2 + (i % 5) * 0.6) + i * 1.7));
      const size = i % 9 === 0 ? 1.5 : i % 3 === 0 ? 1 : 0.5;
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = starColors[i % starColors.length];
      ctx.fillRect(Math.round(sx * 2) / 2, Math.round(sy * 2) / 2, size, size);
      if (i % 14 === 0 && twinkle > 0.72) {
        ctx.globalAlpha = twinkle * 0.35;
        ctx.fillRect(Math.round(sx * 2) / 2 - 1, Math.round(sy * 2) / 2, size + 2, 0.5);
        ctx.fillRect(Math.round(sx * 2) / 2, Math.round(sy * 2) / 2 - 1, 0.5, size + 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Soft horizon atmospheric glow beneath the sun/moon
  const sunX = Math.round(-headingX * 38 * 2) / 2;
  const sunY = -20;
  const sunR = palette.isNight ? 16 : 25;

  const haloGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR + 38);
  haloGrad.addColorStop(0, palette.sunInner);
  haloGrad.addColorStop(0.35, palette.sunHalo);
  haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = palette.isNight ? 0.38 : 0.52;
  ctx.fillStyle = haloGrad;
  ctx.fillRect(sunX - sunR - 38, sunY - sunR - 38, (sunR + 38) * 2, Math.min(sunR + 38 - sunY, (sunR + 38) * 2));
  ctx.restore();

  // Slatted high-color sun (or crisp crescent-shaded moon)
  const stepY = 0.5;
  for (let dy = -sunR; dy <= sunR; dy += stepY) {
    const wy = sunY + dy;
    if (wy >= 0) continue;
    // Retro scan slits at lower half of sun
    if (!palette.isNight && dy > 3 && Math.abs((dy - 3) % 5) < 0.7) continue;
    if (!palette.isNight && dy > 10 && Math.abs((dy - 10) % 3) < 0.85) continue;
    if (!palette.isNight && dy > 17 && Math.abs((dy - 17) % 2) < 0.85) continue;

    const span = Math.sqrt(Math.max(0, sunR * sunR - dy * dy));
    if (dy < -sunR * 0.35) {
      ctx.fillStyle = palette.sunCore;
    } else if (dy < sunR * 0.15) {
      ctx.fillStyle = palette.sunInner;
    } else if (dy < sunR * 0.55) {
      ctx.fillStyle = palette.sunGlow;
    } else {
      ctx.fillStyle = palette.sunBand;
    }
    ctx.fillRect(Math.round((sunX - span) * 2) / 2, wy, Math.round(span * 4) / 2, stepY);
  }

  // Subtle lunar craters on night mission
  if (palette.isNight) {
    ctx.fillStyle = palette.cloudMid;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(sunX - 5, sunY - 4, 3.2, 0, Math.PI * 2);
    ctx.arc(sunX + 4, sunY + 3, 4.2, 0, Math.PI * 2);
    ctx.arc(sunX + 1, sunY - 8, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Distant lightning bolt during Typhoon flash
  if (palette.isNight && lightningFlash > 0.35) {
    ctx.save();
    ctx.strokeStyle = '#e8fbff';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = Math.min(1, lightningFlash);
    const lx = sunX + 58;
    ctx.beginPath();
    ctx.moveTo(lx, -86);
    ctx.lineTo(lx - 7, -64);
    ctx.lineTo(lx + 4, -56);
    ctx.lineTo(lx - 11, -30);
    ctx.lineTo(lx + 2, -24);
    ctx.lineTo(lx - 8, -2);
    ctx.stroke();
    ctx.restore();
  }

  // 3-layer parallax jagged mountain / volcanic island chains with sunlit ridge highlights
  drawJaggedMountainRange(ctx, headingX * 18, 0, 10, 26, palette.mountainFar, palette.mountainRim, 0.28, 7, 16);
  drawJaggedMountainRange(ctx, headingX * 34 + 55, 0, 8, 20, palette.mountainMid, palette.mountainRim, 0.42, 19, 14);
  drawJaggedMountainRange(ctx, headingX * 56 + 110, 0, 5, 13, palette.mountainNear, palette.mountainRim, 0.52, 31, 11);

  // Subtle horizon atmospheric mist separating mountains from ocean
  const mistGrad = ctx.createLinearGradient(0, -10, 0, 3);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.7, palette.fogColor);
  mistGrad.addColorStop(1, palette.seaHorizon);
  ctx.fillStyle = mistGrad;
  ctx.fillRect(-halfW, -10, halfW * 2, 13);

  // Perspective Ocean rich base gradient
  const maxSeaH = VIEW_H * 1.12;
  const seaGrad = ctx.createLinearGradient(0, 0, 0, maxSeaH * 0.85);
  seaGrad.addColorStop(0.0, palette.seaHorizon);
  seaGrad.addColorStop(0.16, palette.seaTop);
  seaGrad.addColorStop(0.42, palette.seaMid);
  seaGrad.addColorStop(0.74, palette.seaDeep);
  seaGrad.addColorStop(1.0, palette.seaDark);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(-halfW, 0, halfW * 2, VIEW_H * 1.4);

  // High-density perspective ocean wave bands (30 bands for smooth 3D sensation)
  const numBands = 30;
  for (let i = 0; i < numBands; i++) {
    const t0 = (i + (scrollZ % 1)) / numBands;
    const t1 = (i + 1 + (scrollZ % 1)) / numBands;
    const y0 = Math.pow(t0, 2.08) * maxSeaH;
    const y1 = Math.pow(t1, 2.08) * maxSeaH;
    const bandH = Math.max(0.5, y1 - y0);
    const isLight = (i + Math.floor(scrollZ)) % 2 === 0;

    // Alternating wave trough/crest shading
    ctx.fillStyle = isLight ? palette.seaTop : palette.seaDark;
    ctx.globalAlpha = isLight ? (0.28 + t0 * 0.14) : (0.16 + t0 * 0.22);
    ctx.fillRect(-halfW, Math.round(y0 * 2) / 2, halfW * 2, bandH);
    ctx.globalAlpha = 1;

    // Crisp multi-tone rolling whitecaps & lateral speed streaks
    if (isLight && t0 > 0.08) {
      const streakShift = ((headingX * 140 * t0 + i * 37.5) % 80 + 80) % 80;
      const w = 5 + t0 * 20;
      ctx.fillStyle = palette.foamDeep;
      ctx.globalAlpha = 0.22 + t0 * 0.2;
      for (let x = -halfW - 40; x < halfW + 40; x += 58) {
        const wx = Math.round((x + (streakShift % 58)) * 2) / 2;
        ctx.fillRect(wx, Math.round(y0 * 2) / 2, w, Math.max(0.5, Math.min(1.5, bandH * 0.45)));
      }
      ctx.fillStyle = palette.foam;
      ctx.globalAlpha = 0.26 + t0 * 0.28;
      for (let x = -halfW - 40; x < halfW + 40; x += 58) {
        const wx = Math.round((x + (streakShift % 58) + 2) * 2) / 2;
        ctx.fillRect(wx, Math.round(y0 * 2) / 2, w * 0.58, 0.5);
      }
      ctx.globalAlpha = 1;
    }

    // Dazzling multi-layered sun reflection pillar on the ocean waves
    if (y0 >= 0 && y0 < maxSeaH) {
      const waveWobble = Math.sin(time * 5.8 + i * 1.9) * (1.8 + t0 * 5.2);
      const outerShimW = 6 + t0 * 44 + Math.sin(time * 7.2 + i * 1.3) * 4;
      const coreShimW = 2 + t0 * 18 + Math.cos(time * 9.5 + i * 2.1) * 2;
      const shimX = sunX + waveWobble;
      const shH = Math.max(0.5, Math.min(1.5, bandH * 0.7));

      // Wide warm reflection
      ctx.fillStyle = palette.sunHalo;
      ctx.globalAlpha = Math.max(0.08, 0.34 - t0 * 0.18);
      ctx.fillRect(Math.round((shimX - outerShimW * 0.72) * 2) / 2, Math.round(y0 * 2) / 2, outerShimW * 1.44, shH);

      // Mid gold glitter
      ctx.fillStyle = palette.seaShimmer;
      ctx.globalAlpha = Math.max(0.18, 0.72 - t0 * 0.34);
      ctx.fillRect(Math.round((shimX - outerShimW * 0.45) * 2) / 2, Math.round(y0 * 2) / 2, outerShimW * 0.9, shH);

      // Hot specular spark core
      if (Math.sin(time * 10 + i * 3.1) > -0.3) {
        ctx.fillStyle = palette.seaShimmerCore;
        ctx.globalAlpha = Math.max(0.28, 0.92 - t0 * 0.42);
        ctx.fillRect(Math.round((shimX - coreShimW * 0.45) * 2) / 2, Math.round(y0 * 2) / 2, coreShimW * 0.9, Math.min(1, shH));
      }
      ctx.globalAlpha = 1;
    }
  }

  // Subtle perspective wave lines radiating from vanishing point for extra forward motion feel
  ctx.save();
  ctx.strokeStyle = palette.foam;
  ctx.lineWidth = 0.5;
  ctx.globalAlpha = 0.08;
  const vanishX = -headingX * 18;
  for (let s = -7; s <= 7; s++) {
    ctx.beginPath();
    ctx.moveTo(vanishX + s * 4, 0);
    ctx.lineTo(vanishX + s * 78, maxSeaH);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp luminous horizon hairline
  ctx.fillStyle = palette.horizonGlow;
  ctx.fillRect(-halfW, -0.5, halfW * 2, 1);

  // Subtle storm lightning screen wash
  if (lightningFlash > 0) {
    ctx.fillStyle = `rgba(220, 244, 255, ${lightningFlash * 0.48})`;
    ctx.fillRect(-halfW, skyTopY, halfW * 2, maxSeaH - skyTopY);
  }

  ctx.restore();
}

function drawJaggedMountainRange(
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  baseY: number,
  minH: number,
  maxH: number,
  color: string,
  rimColor: string,
  rimAlpha: number,
  seed: number,
  step: number,
): void {
  const start = -280;
  const end = 280;
  const shift = ((offsetX % step) + step) % step;
  const baseIdx = Math.floor(offsetX / step);

  ctx.beginPath();
  ctx.moveTo(start, baseY);

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0, x = start - shift; x <= end + step; i++, x += step) {
    const idx = i - baseIdx;
    const hHash = Math.abs(Math.sin((idx + seed * 17.3) * 12.9898) * 43758.5453) % 1;
    const h = hHash > 0.28 ? minH + (maxH - minH) * ((hHash - 0.28) / 0.72) : 0;
    const py = Math.round((baseY - h) * 2) / 2;
    const pxX = Math.round(x * 2) / 2;
    pts.push({ x: pxX, y: py });
    ctx.lineTo(pxX, py);
  }
  ctx.lineTo(end + step, baseY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Thin atmospheric rim light along ridge crests
  if (pts.length > 1) {
    ctx.save();
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 0.75;
    ctx.globalAlpha = rimAlpha;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

// Sculpted 4-tone volumetric pixel clouds
export function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: MissionPalette,
): void {
  const rw = Math.max(8, Math.round(w * 2) / 2);
  const rh = Math.max(4, Math.round(h * 2) / 2);
  const rx = Math.round((x - rw / 2) * 2) / 2;
  const ry = Math.round((y - rh / 2) * 2) / 2;

  // Deep underside shadow base
  hpx(ctx, rx, ry + rh * 0.52, rw, rh * 0.48, palette.cloudDark);
  // Sculpted midtone body
  hpx(ctx, rx + rw * 0.06, ry + rh * 0.34, rw * 0.88, rh * 0.42, palette.cloudMid);
  // Main sunlit puffs
  hpx(ctx, rx + rw * 0.12, ry + rh * 0.18, rw * 0.72, rh * 0.42, palette.cloudLight);
  hpx(ctx, rx + rw * 0.25, ry + rh * 0.04, rw * 0.48, rh * 0.34, palette.cloudLight);
  hpx(ctx, rx + rw * 0.56, ry + rh * 0.12, rw * 0.28, rh * 0.3, palette.cloudLight);
  // Bright rim-lit crown highlights
  hpx(ctx, rx + rw * 0.28, ry, rw * 0.42, rh * 0.14, palette.cloudHighlight);
  hpx(ctx, rx + rw * 0.15, ry + rh * 0.16, rw * 0.22, rh * 0.12, palette.cloudHighlight);
  hpx(ctx, rx + rw * 0.60, ry + rh * 0.12, rw * 0.18, rh * 0.1, palette.cloudHighlight);
}

// High-detail aircraft carrier deck in perspective (catapult launch & landing approach)
export function drawCarrierDeck(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  horizonY: number,
  progress: number,
  time: number,
  isLaunch: boolean,
): void {
  const bottomY = PLAY_H + 8;
  const deckTopY = Math.round((horizonY + 2 + (1 - Math.min(1, progress)) * 38) * 2) / 2;
  const nearHalfW = 28 + progress * 116;
  const farHalfW = 8 + progress * 34;

  // White foaming bow/side wake on ocean
  ctx.save();
  ctx.fillStyle = 'rgba(180, 232, 248, 0.32)';
  ctx.beginPath();
  ctx.moveTo(centerX - farHalfW - 6, deckTopY + 1);
  ctx.lineTo(centerX + farHalfW + 6, deckTopY + 1);
  ctx.lineTo(centerX + nearHalfW + 22, bottomY);
  ctx.lineTo(centerX - nearHalfW - 22, bottomY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Deep hull shadow on water
  ctx.fillStyle = '#091421';
  ctx.beginPath();
  ctx.moveTo(centerX - farHalfW - 4, deckTopY + 2);
  ctx.lineTo(centerX + farHalfW + 4, deckTopY + 2);
  ctx.lineTo(centerX + nearHalfW + 13, bottomY);
  ctx.lineTo(centerX - nearHalfW - 13, bottomY);
  ctx.closePath();
  ctx.fill();

  // Flight deck main asphalt gradient (atmospheric depth!)
  const deckGrad = ctx.createLinearGradient(0, deckTopY, 0, bottomY);
  deckGrad.addColorStop(0, '#4f5869');
  deckGrad.addColorStop(0.5, '#3b4252');
  deckGrad.addColorStop(1, '#262b36');
  ctx.fillStyle = deckGrad;
  ctx.beginPath();
  ctx.moveTo(centerX - farHalfW, deckTopY);
  ctx.lineTo(centerX + farHalfW, deckTopY);
  ctx.lineTo(centerX + nearHalfW, bottomY);
  ctx.lineTo(centerX - nearHalfW, bottomY);
  ctx.closePath();
  ctx.fill();

  // Subtle horizontal non-skid deck plate seams
  ctx.strokeStyle = 'rgba(20, 24, 34, 0.35)';
  ctx.lineWidth = 0.5;
  for (let i = 1; i <= 10; i++) {
    const t = i / 11;
    const py = deckTopY + (bottomY - deckTopY) * t * t;
    const pw = farHalfW + (nearHalfW - farHalfW) * t * t;
    ctx.beginPath();
    ctx.moveTo(centerX - pw, py);
    ctx.lineTo(centerX + pw, py);
    ctx.stroke();
  }

  // Twin catapult rail tracks during launch
  if (isLaunch) {
    ctx.strokeStyle = '#1b202b';
    ctx.lineWidth = 1.25;
    for (const off of [-0.26, 0.26]) {
      ctx.beginPath();
      ctx.moveTo(centerX + farHalfW * off, deckTopY);
      ctx.lineTo(centerX + nearHalfW * off, bottomY);
      ctx.stroke();
    }
  }

  // Foul line & deck edge safety stripes (red/white)
  ctx.strokeStyle = '#eef2f7';
  ctx.lineWidth = Math.max(1, 0.8 + progress * 1.1);
  ctx.beginPath();
  ctx.moveTo(centerX - farHalfW + 1.5, deckTopY);
  ctx.lineTo(centerX - nearHalfW + 7, bottomY);
  ctx.moveTo(centerX + farHalfW - 1.5, deckTopY);
  ctx.lineTo(centerX + nearHalfW - 7, bottomY);
  ctx.stroke();

  ctx.strokeStyle = '#d94532';
  ctx.lineWidth = Math.max(0.75, progress * 1.1);
  ctx.beginPath();
  ctx.moveTo(centerX - farHalfW + 3.2, deckTopY);
  ctx.lineTo(centerX - nearHalfW + 13, bottomY);
  ctx.moveTo(centerX + farHalfW - 3.2, deckTopY);
  ctx.lineTo(centerX + nearHalfW - 13, bottomY);
  ctx.stroke();

  // Centerline dashed amber/white runway markings
  const dashes = 10;
  for (let i = 0; i < dashes; i++) {
    const t0 = i / dashes + ((isLaunch ? time * 3.8 : -time * 1.2) % (1 / dashes));
    if (t0 < 0 || t0 > 0.94) continue;
    const t1 = Math.min(1, t0 + 0.055);
    const y0 = deckTopY + (bottomY - deckTopY) * t0 * t0;
    const y1 = deckTopY + (bottomY - deckTopY) * t1 * t1;
    const w0 = Math.max(0.8, 0.9 + t0 * 3.4 * progress);
    hpx(ctx, centerX - w0 / 2, y0, w0, Math.max(1.5, y1 - y0), i % 2 === 0 ? '#ffd859' : '#f4f1ea');
  }

  // Painted runway threshold bars & deck ID on landing
  if (!isLaunch && progress > 0.28) {
    const ty = deckTopY + (bottomY - deckTopY) * 0.84;
    const tw = farHalfW + (nearHalfW - farHalfW) * 0.84;
    for (let k = -2; k <= 2; k++) {
      if (k === 0) continue;
      hpx(ctx, centerX + k * tw * 0.16 - 2, ty, 4 * progress, 4 * progress, 'rgba(244,241,234,0.82)');
    }
  }

  // 4 steel arrestor wires for landing
  if (!isLaunch && progress > 0.18) {
    for (let w = 0; w < 4; w++) {
      const tw = 0.50 + w * 0.095;
      const wy = deckTopY + (bottomY - deckTopY) * tw;
      const ww = farHalfW + (nearHalfW - farHalfW) * tw;
      hpx(ctx, centerX - ww + 5, wy, (ww - 5) * 2, 1, '#11151d');
      hpx(ctx, centerX - ww + 5, wy - 0.5, (ww - 5) * 2, 0.5, '#7c879c');
    }
  }

  // Multi-tier Carrier Island superstructure (right side of deck)
  const islandT = isLaunch ? Math.min(1, 0.35 + progress * 0.6) : 0.28 + progress * 0.28;
  const islandX = centerX + (farHalfW + (nearHalfW - farHalfW) * islandT) * 0.86;
  const islandY = deckTopY + (bottomY - deckTopY) * islandT * 0.66;
  const s = Math.max(0.45, progress * 1.15);
  const iw = 18 * s;
  const ih = 30 * s;

  // Base hull tier
  hpx(ctx, islandX, islandY - ih * 0.55, iw, ih * 0.55, '#3b4252');
  hpx(ctx, islandX + 1.5 * s, islandY - ih * 0.55, iw - 2 * s, ih * 0.55, '#556075');
  // Upper bridge tier
  hpx(ctx, islandX + 1 * s, islandY - ih, iw * 0.88, ih * 0.48, '#4a5468');
  hpx(ctx, islandX + 2.5 * s, islandY - ih, iw * 0.78, ih * 0.48, '#6f7b91');
  // Sunlit top edge
  hpx(ctx, islandX + 1 * s, islandY - ih, iw * 0.88, 1.5 * s, '#9da9bf');
  // Bridge armored glass strip
  hpx(ctx, islandX + 2 * s, islandY - ih + 3.5 * s, iw * 0.7, 3.5 * s, '#25445c');
  hpx(ctx, islandX + 2.5 * s, islandY - ih + 4 * s, iw * 0.64, 1.5 * s, '#9ee8ff');
  // Lower deck observation windows
  hpx(ctx, islandX + 3 * s, islandY - ih * 0.35, iw * 0.5, 2 * s, '#f7d98d');
  // Mast & rotating radar dish
  const mastX = islandX + iw * 0.45;
  hpx(ctx, mastX, islandY - ih - 12 * s, 1.5 * s, 12 * s, '#363d4d');
  const dishW = Math.max(2, Math.abs(Math.cos(time * 3.5)) * 10 * s);
  hpx(ctx, mastX - dishW / 2 + 0.75 * s, islandY - ih - 8 * s, dishW, 2 * s, '#c5cfde');
  // Blinking red beacon
  if (Math.floor(time * 5) % 2 === 0) {
    hpx(ctx, mastX - 0.5, islandY - ih - 13.5 * s, 2.5 * s, 2.5 * s, '#ff3b30');
    hpx(ctx, mastX, islandY - ih - 13 * s, 1.2 * s, 1.2 * s, '#fff5d6');
  }

  // Optical Landing System ("Meatball") on port side during landing
  if (!isLaunch && progress > 0.2) {
    const ox = centerX - (farHalfW + (nearHalfW - farHalfW) * 0.65) - 6 * s;
    const oy = deckTopY + (bottomY - deckTopY) * 0.65;
    hpx(ctx, ox - 3 * s, oy - 3 * s, 6 * s, 5 * s, '#1a202c');
    hpx(ctx, ox - 2 * s, oy - 1 * s, 4 * s, 1.5 * s, '#48e58b');
    hpx(ctx, ox - 0.5, oy - 1.5 * s, 1.5 * s, 2 * s, '#ffae2b');
  }

  // Glowing animated edge guide lights
  const lights = 8;
  for (let i = 0; i < lights; i++) {
    const tl = (i + 0.5) / lights;
    const ly = deckTopY + (bottomY - deckTopY) * tl;
    const lw = farHalfW + (nearHalfW - farHalfW) * tl;
    const active = Math.floor(time * 7 + i) % 2 === 0;
    const col = active ? '#ffcf48' : '#ff5724';
    hpx(ctx, centerX - lw - 1, ly, 1.5, 1.5, col);
    hpx(ctx, centerX + lw - 0.5, ly, 1.5, 1.5, col);
    if (active) {
      hpx(ctx, centerX - lw - 0.5, ly + 0.5, 0.5, 0.5, '#fffde0');
      hpx(ctx, centerX + lw, ly + 0.5, 0.5, 0.5, '#fffde0');
    }
  }
}

// High-color hi-DPI F-14 Tomcat Fighter with panel lines, Mach shock diamonds, nav lights & rim lighting
export function drawPlayerJet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bank: number,
  rollAngle: number,
  scale: number,
  time: number,
  hitFlash: number,
  invulnFlash: boolean,
  isBoosting: boolean,
  rimColor: string = '#ffd485',
): void {
  if (invulnFlash && Math.floor(time * 24) % 2 === 0) return;

  ctx.save();
  ctx.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2);
  const tilt = rollAngle !== 0 ? rollAngle : bank * 0.34;
  ctx.rotate(tilt);

  const rollSquash = rollAngle !== 0 ? 0.55 + Math.abs(Math.cos(rollAngle)) * 0.45 : 1;
  ctx.scale(scale * rollSquash, scale);

  const flash = hitFlash > 0;
  const hullBright = flash ? '#ffffff' : '#e4ecf5';
  const hull = flash ? '#fff6d1' : '#c2cedb';
  const hullMid = flash ? '#ffe28a' : '#8596ab';
  const hullDark = flash ? '#ffbe4d' : '#434f63';
  const hullDeep = flash ? '#ff9933' : '#252c38';
  const accent = '#e03e22';
  const accentGold = '#ffd04d';
  const canopy = '#35baf5';
  const canopyDeep = '#104973';
  const canopyHi = '#e8fbff';
  const rim = flash ? '#ffffff' : rimColor;

  const wingSpan = isBoosting ? 24.5 : 29.5;
  const wingDrop = Math.abs(bank) * 1.6;

  // Dynamic wingtip vapor ribbons when banking hard or boosting
  if (Math.abs(bank) > 0.35 || isBoosting) {
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.45)';
    ctx.lineWidth = 0.75;
    const vLen = isBoosting ? 14 : 9;
    ctx.beginPath();
    ctx.moveTo(-wingSpan + 0.5, 4 + wingDrop);
    ctx.lineTo(-wingSpan + 2.5, 4 + wingDrop + vLen);
    ctx.moveTo(wingSpan - 0.5, 4 + wingDrop);
    ctx.lineTo(wingSpan - 2.5, 4 + wingDrop + vLen);
    ctx.stroke();
    ctx.restore();
  }

  // Soft underside shadow
  hpx(ctx, -wingSpan + 5, 5.5, (wingSpan - 5) * 2, 2.5, 'rgba(0,0,0,0.26)');

  // Outer swept delta wings (shaded lower bevel)
  ctx.fillStyle = hullDark;
  ctx.beginPath();
  ctx.moveTo(-4, -3.5);
  ctx.lineTo(-wingSpan, 4 + wingDrop);
  ctx.lineTo(-wingSpan + 2, 6.5 + wingDrop);
  ctx.lineTo(-5, 3.5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(4, -3.5);
  ctx.lineTo(wingSpan, 4 + wingDrop);
  ctx.lineTo(wingSpan - 2, 6.5 + wingDrop);
  ctx.lineTo(5, 3.5);
  ctx.closePath();
  ctx.fill();

  // Midtone upper wing surface
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-4.5, -3);
  ctx.lineTo(-wingSpan + 1, 3.5 + wingDrop);
  ctx.lineTo(-wingSpan + 2.5, 4.5 + wingDrop);
  ctx.lineTo(-5.5, 1.8);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(4.5, -3);
  ctx.lineTo(wingSpan - 1, 3.5 + wingDrop);
  ctx.lineTo(wingSpan - 2.5, 4.5 + wingDrop);
  ctx.lineTo(5.5, 1.8);
  ctx.closePath();
  ctx.fill();

  // Sky-lit leading edge rim highlight
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-wingSpan + 1, 3.5 + wingDrop);
  ctx.lineTo(-5, -3);
  ctx.moveTo(wingSpan - 1, 3.5 + wingDrop);
  ctx.lineTo(5, -3);
  ctx.stroke();

  // Wing flap seam lines
  ctx.strokeStyle = hullDeep;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(-wingSpan + 6, 3.5 + wingDrop);
  ctx.lineTo(-9, 1);
  ctx.moveTo(wingSpan - 6, 3.5 + wingDrop);
  ctx.lineTo(9, 1);
  ctx.stroke();

  // Squadron wingtip stripes (red & gold)
  hpx(ctx, -wingSpan + 3, 2.5 + wingDrop, 4.5, 1.5, accent);
  hpx(ctx, -wingSpan + 4.5, 2.5 + wingDrop, 1.5, 1.5, accentGold);
  hpx(ctx, wingSpan - 7.5, 2.5 + wingDrop, 4.5, 1.5, accent);
  hpx(ctx, wingSpan - 6, 2.5 + wingDrop, 1.5, 1.5, accentGold);

  // Port (red) & starboard (green) navigation beacons
  const navPulse = Math.floor(time * 8) % 2 === 0;
  hpx(ctx, -wingSpan + 0.5, 3 + wingDrop, 1.5, 1.5, navPulse ? '#ff4242' : '#8a1c1c');
  hpx(ctx, wingSpan - 2, 3 + wingDrop, 1.5, 1.5, navPulse ? '#48ff9c' : '#186b42');

  // Horizontal stabilizers (rear tailplanes)
  hpx(ctx, -16.5, 4, 11, 3, hullDark);
  hpx(ctx, 5.5, 4, 11, 3, hullDark);
  hpx(ctx, -16, 3.5, 10, 2, hullMid);
  hpx(ctx, 6, 3.5, 10, 2, hullMid);
  hpx(ctx, -15, 3.5, 8.5, 0.8, hullBright);
  hpx(ctx, 6.5, 3.5, 8.5, 0.8, hullBright);

  // Main contoured fuselage body
  hpx(ctx, -8.5, -3.5, 17, 8.5, hullMid);
  hpx(ctx, -7, -5.5, 14, 7.5, hull);
  hpx(ctx, -5, -6.5, 10, 2.5, hullBright);
  hpx(ctx, -9.5, 3, 19, 3.5, hullDark);
  // Subtle fuselage spine panel line & rim glow
  hpx(ctx, -4.5, -6.5, 9, 0.6, rim);
  hpx(ctx, -0.25, -4, 0.5, 7, hullDeep);
  // Air intake shoulder shadows
  hpx(ctx, -9, -1, 2.5, 4, hullDeep);
  hpx(ctx, 6.5, -1, 2.5, 4, hullDeep);

  // Tinted bubble canopy dome with crisp reflection glint
  hpx(ctx, -3.5, -9.5, 7, 5.5, hullDeep);
  hpx(ctx, -2.5, -8.5, 5, 4, canopyDeep);
  hpx(ctx, -2.5, -8.5, 4.5, 2.5, canopy);
  hpx(ctx, -1.5, -8.5, 2, 1.5, canopyHi);
  hpx(ctx, 1, -7.5, 1, 1, rim);

  // Twin canted vertical tail fins (classic Tomcat silhouette!)
  const finShift = bank * -2;
  // Left fin
  hpx(ctx, -8.5 + finShift, -13.5, 3.5, 10.5, hullDark);
  hpx(ctx, -8 + finShift, -13, 2.5, 9.5, hullBright);
  hpx(ctx, -8 + finShift, -12, 2.5, 2, accent);
  hpx(ctx, -8 + finShift, -10, 2.5, 1, accentGold);
  hpx(ctx, -8 + finShift, -13.5, 0.7, 10, rim);
  // Right fin
  hpx(ctx, 5 + finShift, -13.5, 3.5, 10.5, hullDark);
  hpx(ctx, 5.5 + finShift, -13, 2.5, 9.5, hullBright);
  hpx(ctx, 5.5 + finShift, -12, 2.5, 2, accent);
  hpx(ctx, 5.5 + finShift, -10, 2.5, 1, accentGold);
  hpx(ctx, 7.3 + finShift, -13.5, 0.7, 10, rim);

  // Twin detailed turbine exhaust nozzles
  hpx(ctx, -7.5, 3, 5.5, 4, '#1b1f29');
  hpx(ctx, 2, 3, 5.5, 4, '#1b1f29');
  hpx(ctx, -6.5, 3.5, 3.5, 3, '#3b4252');
  hpx(ctx, 3, 3.5, 3.5, 3, '#3b4252');
  hpx(ctx, -6, 4.5, 2.5, 1.5, '#12151c');
  hpx(ctx, 3.5, 4.5, 2.5, 1.5, '#12151c');

  // High-color twin afterburner plumes with glowing blue-white Mach shock diamonds!
  const flicker = Math.sin(time * 58);
  const burnLen = isBoosting ? 10.5 + flicker * 3.5 : 4.5 + flicker * 1.8;

  // Soft outer glow halo
  ctx.save();
  ctx.globalAlpha = isBoosting ? 0.36 : 0.22;
  ctx.fillStyle = '#ff6d24';
  ctx.fillRect(-7.5, 5.5, 5.5, burnLen + 3);
  ctx.fillRect(2, 5.5, 5.5, burnLen + 3);
  ctx.restore();

  // Outer fiery orange
  hpx(ctx, -6.5, 6, 3.5, burnLen, '#ff591c');
  hpx(ctx, 3, 6, 3.5, burnLen, '#ff591c');
  // Mid amber/gold
  hpx(ctx, -6, 6, 2.5, Math.max(2, burnLen * 0.76), '#ffc93d');
  hpx(ctx, 3.5, 6, 2.5, Math.max(2, burnLen * 0.76), '#ffc93d');
  // Blue-white Mach diamond inner core
  hpx(ctx, -5.5, 6, 1.5, Math.max(1.5, burnLen * 0.45), '#9cf0ff');
  hpx(ctx, 4, 6, 1.5, Math.max(1.5, burnLen * 0.45), '#9cf0ff');
  hpx(ctx, -5.25, 6, 1, Math.max(1, burnLen * 0.28), '#ffffff');
  hpx(ctx, 4.25, 6, 1, Math.max(1, burnLen * 0.28), '#ffffff');
  if (isBoosting && flicker > -0.2) {
    hpx(ctx, -5.25, 6 + burnLen * 0.55, 1, 1.5, '#e8fbff');
    hpx(ctx, 4.25, 6 + burnLen * 0.55, 1, 1.5, '#e8fbff');
  }

  ctx.restore();
}

// High-color hi-DPI enemy aircraft & warships scaled by depth
export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: Enemy,
  screenX: number,
  screenY: number,
  scale: number,
  time: number,
  rimColor: string = '#ffae73',
): void {
  const s = Math.max(0.28, scale);
  ctx.save();
  ctx.translate(Math.round(screenX * 2) / 2, Math.round(screenY * 2) / 2);
  ctx.rotate(enemy.bank * 0.28);
  ctx.scale(s, s);

  const flash = enemy.hitFlash > 0;
  const rim = flash ? '#ffffff' : rimColor;

  if (enemy.kind === 'mig') {
    const body = flash ? '#ffffff' : '#768296';
    const light = flash ? '#ffffff' : '#b8c4d4';
    const dark = flash ? '#ffd88a' : '#2f3645';
    const accent = '#e03131';
    const gold = '#ffc940';

    // Shaded delta wings
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(-22.5, 3);
    ctx.lineTo(-20.5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(20.5, 6);
    ctx.lineTo(22.5, 3);
    ctx.closePath();
    ctx.fill();

    // Lit upper wings & squadron markings
    hpx(ctx, -19, 2, 38, 2, body);
    hpx(ctx, -18, 2, 36, 0.7, light);
    hpx(ctx, -20, 2, 4.5, 2, accent);
    hpx(ctx, 15.5, 2, 4.5, 2, accent);
    hpx(ctx, -17.5, 2.5, 1.5, 1, gold);
    hpx(ctx, 16, 2.5, 1.5, 1, gold);

    // Sleek central fuselage & nose cone
    hpx(ctx, -5.5, -4, 11, 8, body);
    hpx(ctx, -4.5, -4.5, 9, 5, light);
    hpx(ctx, -3, -8.5, 6, 5, accent);
    hpx(ctx, -2, -9.5, 4, 2, '#ff6b5e');
    // Armored cockpit glass facing player
    hpx(ctx, -2.5, -5.5, 5, 3.2, '#18202c');
    hpx(ctx, -1.5, -5, 3, 1.4, '#88d8f5');
    // Twin vertical stabilizers
    hpx(ctx, -6.5, -10.5, 2, 7, body);
    hpx(ctx, 4.5, -10.5, 2, 7, body);
    hpx(ctx, -6.5, -10.5, 2, 1.2, rim);
    hpx(ctx, 4.5, -10.5, 2, 1.2, rim);

    // Glowing intakes & twin thrusters
    const pulse = Math.floor(time * 24) % 2 === 0;
    hpx(ctx, -5, 2, 3, 2, pulse ? '#ffd859' : '#ff4d24');
    hpx(ctx, 2, 2, 3, 2, pulse ? '#ffd859' : '#ff4d24');
    hpx(ctx, -4.2, 2.3, 1.5, 1.2, '#fffde0');
    hpx(ctx, 2.7, 2.3, 1.5, 1.2, '#fffde0');
  } else if (enemy.kind === 'bomber') {
    const body = flash ? '#ffffff' : '#576152';
    const light = flash ? '#fff3bd' : '#8c9985';
    const dark = flash ? '#ffd26e' : '#262b24';
    const accent = '#eb9228';
    const warn = '#ff4d36';

    // Wide heavy armored wings
    hpx(ctx, -32.5, -2, 65, 6.5, dark);
    hpx(ctx, -30.5, -4, 61, 4.5, body);
    hpx(ctx, -29, -4.2, 58, 1.5, light);
    hpx(ctx, -29, -4.2, 58, 0.5, rim);
    // Hazard wing stripes
    hpx(ctx, -24.5, -4, 4.5, 6, accent);
    hpx(ctx, -23, -4, 1.5, 6, dark);
    hpx(ctx, 20, -4, 4.5, 6, accent);
    hpx(ctx, 21.5, -4, 1.5, 6, dark);
    // Twin underwing engine pods with fiery exhaust cores
    hpx(ctx, -17.5, 0.5, 7.5, 6.5, dark);
    hpx(ctx, 10, 0.5, 7.5, 6.5, dark);
    hpx(ctx, -16, 2.5, 4.5, 3, '#ff6d24');
    hpx(ctx, 11.5, 2.5, 4.5, 3, '#ff6d24');
    hpx(ctx, -14.8, 3.2, 2, 1.6, '#fff8c9');
    hpx(ctx, 12.7, 3.2, 2, 1.6, '#fff8c9');
    // Wingtip warning strobes
    if (Math.floor(time * 9) % 2 === 0) {
      hpx(ctx, -32.5, -1, 1.5, 1.5, warn);
      hpx(ctx, 31, -1, 1.5, 1.5, warn);
    }
    // Armored central fuselage & cockpit
    hpx(ctx, -8.5, -8, 17, 13, body);
    hpx(ctx, -6.5, -10, 13, 6, light);
    hpx(ctx, -4.5, -6.5, 9, 4, '#1b262c');
    hpx(ctx, -3.5, -6, 7, 1.5, '#7cc9e0');
    // Panel seam & rudder
    hpx(ctx, -2, -14.5, 4, 6.5, accent);
    hpx(ctx, -1.5, -14.5, 1.5, 6.5, '#ffd059');
  } else if (enemy.kind === 'drone') {
    const body = flash ? '#ffffff' : '#3d485c';
    const light = flash ? '#fff6cc' : '#6c7c99';
    const accent = '#ff4b36';
    ctx.fillStyle = '#212733';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(-15, 2);
    ctx.lineTo(-11, 4);
    ctx.lineTo(0, 1);
    ctx.lineTo(11, 4);
    ctx.lineTo(15, 2);
    ctx.closePath();
    ctx.fill();
    hpx(ctx, -13.5, -1.5, 27, 2.5, body);
    hpx(ctx, -11, -1.5, 22, 0.8, light);
    hpx(ctx, -6, -6, 12, 9.5, '#252c3b');
    hpx(ctx, -3.5, -3, 7, 3.8, accent);
    const pulse = Math.floor(time * 18) % 2 === 0;
    hpx(ctx, -1.5, -2.2, 3, 2, pulse ? '#fff8cc' : '#ff9f43');
  } else if (enemy.kind === 'destroyer') {
    const hull = flash ? '#ffffff' : '#5e6a7a';
    const deck = flash ? '#ffe8a3' : '#2d3542';
    const hi = flash ? '#ffffff' : '#96a5ba';

    // Double ocean bow/stern V-wake foam
    hpx(ctx, -38, 9, 76, 3.5, 'rgba(130, 218, 240, 0.55)');
    hpx(ctx, -34, 10, 68, 2, '#d1f4ff');
    // Armored hull & red waterline stripe
    hpx(ctx, -32.5, 2, 65, 8, deck);
    hpx(ctx, -32.5, 8, 65, 1.5, '#a8322a');
    hpx(ctx, -28.5, 0, 57, 4, hull);
    hpx(ctx, -27, -0.5, 54, 1, hi);
    // Bridge & superstructure tiers
    hpx(ctx, -12.5, -10.5, 25, 12, hull);
    hpx(ctx, -8.5, -15.5, 17, 6, hi);
    hpx(ctx, -7, -14, 14, 2, '#1f3b4f');
    hpx(ctx, -6, -13.5, 12, 1, '#9ee8ff');
    hpx(ctx, -2, -23.5, 4, 9, deck);
    // Rotating amber radar dish
    const rW = Math.max(3, Math.abs(Math.cos(time * 2.8)) * 12);
    hpx(ctx, -rW / 2, -24.5, rW, 2, '#ffbe3d');
    // Deck gun turrets
    hpx(ctx, -24.5, -4, 8.5, 5, '#262b36');
    hpx(ctx, -23, -3.5, 5.5, 1.5, hi);
    hpx(ctx, 16, -4, 8.5, 5, '#262b36');
    hpx(ctx, 17.5, -3.5, 5.5, 1.5, hi);
    if (Math.floor(time * 10) % 2 === 0) {
      hpx(ctx, -1, -26.5, 2, 2, '#ff3b30');
    }
  } else if (enemy.kind === 'ace') {
    // High-detail crimson/obsidian/gold Squadron Ace Super-Fighter
    const hull = flash ? '#ffffff' : '#261f30';
    const hullHi = flash ? '#fff6cc' : '#4a3d5c';
    const trim = flash ? '#fff6b3' : '#d62828';
    const trimHi = flash ? '#ffffff' : '#ff5e4d';
    const gold = '#ffc940';

    // Wide swept forward-canard super wings
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(-35, 6);
    ctx.lineTo(-28.5, 10.5);
    ctx.lineTo(0, 4.5);
    ctx.lineTo(28.5, 10.5);
    ctx.lineTo(35, 6);
    ctx.closePath();
    ctx.fill();

    // Lit inner wing plates
    ctx.fillStyle = hullHi;
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(-31, 5.5);
    ctx.lineTo(-26, 7.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(26, 7.5);
    ctx.lineTo(31, 5.5);
    ctx.closePath();
    ctx.fill();

    // Rim-light leading edges
    ctx.strokeStyle = rim;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-35, 6);
    ctx.lineTo(0, -4.5);
    ctx.lineTo(35, 6);
    ctx.stroke();

    // Forward canards
    hpx(ctx, -16.5, -4, 33, 3, trim);
    hpx(ctx, -15, -4, 30, 0.8, trimHi);
    // Bold wing stripes
    hpx(ctx, -29.5, 5, 8.5, 3, trim);
    hpx(ctx, 21, 5, 8.5, 3, trim);
    hpx(ctx, -25.5, 6, 4, 2, gold);
    hpx(ctx, 21.5, 6, 4, 2, gold);

    // Armored central fuselage
    hpx(ctx, -11.5, -7, 23, 14, hull);
    hpx(ctx, -8.5, -10.5, 17, 12.5, trim);
    hpx(ctx, -7, -10.5, 14, 2, trimHi);
    // Glowing ominous amber canopy visor
    hpx(ctx, -4.5, -7.5, 9, 5, '#1f1624');
    hpx(ctx, -4, -7, 8, 4, '#ff8826');
    hpx(ctx, -2.5, -6.5, 5, 1.8, '#fff7cc');

    // Twin outer canted tail fins with gold crowns
    hpx(ctx, -13.5, -16.5, 4, 12.5, hull);
    hpx(ctx, 9.5, -16.5, 4, 12.5, hull);
    hpx(ctx, -13.5, -16.5, 4, 3, gold);
    hpx(ctx, 9.5, -16.5, 4, 3, gold);
    hpx(ctx, -12.5, -13, 1.5, 8.5, trim);
    hpx(ctx, 11, -13, 1.5, 8.5, trim);

    // Triple high-energy shock-diamond thrusters
    const flicker = Math.sin(time * 44) > 0;
    hpx(ctx, -10.5, 4, 5, 4.5, flicker ? '#ffe066' : '#ff4d24');
    hpx(ctx, -9, 4.5, 2, 2.5, '#ffffff');
    hpx(ctx, -2.5, 5, 5, 6, flicker ? '#9ef0ff' : '#ff9933');
    hpx(ctx, -1.2, 5.5, 2.4, 3.5, '#ffffff');
    hpx(ctx, 5.5, 4, 5, 4.5, flicker ? '#ffe066' : '#ff4d24');
    hpx(ctx, 7, 4.5, 2, 2.5, '#ffffff');
  }

  ctx.restore();

  // Subtle damage smoke puffs on wounded enemies
  if (enemy.hp < enemy.maxHp * 0.5 && Math.floor(time * 14 + enemy.id) % 2 === 0 && !enemy.isBoss) {
    hpx(ctx, screenX - 2, screenY - 4, 4, 4, 'rgba(30,30,40,0.6)');
    hpx(ctx, screenX - 1, screenY - 5, 2, 2, 'rgba(255,140,40,0.55)');
  }
}

export function drawPickup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  kind: PickupKind,
  time: number,
): void {
  const s = Math.max(0.45, scale);
  ctx.save();
  ctx.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2);
  ctx.scale(s, s);

  const sway = Math.sin(time * 4.2) * 2;
  // Shaded dome parachute canopy
  hpx(ctx, -9 + sway, -14, 18, 5.5, '#d2d8e0');
  hpx(ctx, -8 + sway, -15.5, 16, 4.5, '#f7f4ed');
  hpx(ctx, -5.5 + sway, -16.5, 11, 2.5, '#ffffff');
  hpx(ctx, -4 + sway, -15, 3, 6.5, '#e03e22');
  hpx(ctx, 1.5 + sway, -15, 3, 6.5, '#e03e22');

  // Crisp suspension cords
  ctx.strokeStyle = '#e5e9f0';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(-7.5 + sway, -8.5);
  ctx.lineTo(-3.5, -2);
  ctx.moveTo(7.5 + sway, -8.5);
  ctx.lineTo(3.5, -2);
  ctx.moveTo(sway, -8.5);
  ctx.lineTo(0, -2);
  ctx.stroke();

  // Beveled metallic supply crate with subtle glow halo
  const crateCol = kind === 'missile' ? '#ffbe3d' : kind === 'fuel' ? '#38bdf8' : '#34d399';
  const crateHi = kind === 'missile' ? '#fff0a3' : kind === 'fuel' ? '#a6e9ff' : '#a7f3d0';
  const symbolCol = '#11151f';

  ctx.save();
  ctx.globalAlpha = 0.22 + 0.12 * Math.sin(time * 8);
  hpx(ctx, -8, -4, 16, 14, crateCol);
  ctx.restore();

  hpx(ctx, -6, -2, 12, 10, '#11151f');
  hpx(ctx, -5, -1, 10, 8, crateCol);
  hpx(ctx, -5, -1, 10, 1.5, crateHi);
  // Corner rivets
  hpx(ctx, -4.5, -0.5, 1, 1, symbolCol);
  hpx(ctx, 3.5, -0.5, 1, 1, symbolCol);
  hpx(ctx, -4.5, 5.5, 1, 1, symbolCol);
  hpx(ctx, 3.5, 5.5, 1, 1, symbolCol);

  if (kind === 'missile') {
    hpx(ctx, -1, 0.2, 2, 5.8, symbolCol);
    hpx(ctx, -2.2, 4.2, 4.4, 1.2, symbolCol);
  } else if (kind === 'fuel') {
    hpx(ctx, -2, 0.5, 4, 5.5, symbolCol);
    hpx(ctx, -1, 1.5, 2, 2, crateCol);
  } else {
    hpx(ctx, -1, 0.2, 2, 5.8, symbolCol);
    hpx(ctx, -3, 2.2, 6, 2, symbolCol);
  }

  ctx.restore();
}

export function drawLockReticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  time: number,
): void {
  const locked = progress >= 1;
  const rx = Math.round(x * 2) / 2;
  const ry = Math.round(y * 2) / 2;
  const radius = 22 - progress * 11;
  const color = locked
    ? (Math.floor(time * 20) % 2 === 0 ? '#ff3b30' : '#ffd84d')
    : '#4df59b';

  ctx.save();
  // Progress arc ring around target
  ctx.strokeStyle = color;
  ctx.lineWidth = locked ? 1.5 : 0.9;
  ctx.beginPath();
  ctx.arc(rx, ry, radius + 2.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress));
  ctx.stroke();

  // Shrinking targeting diamond
  ctx.lineWidth = locked ? 1.4 : 0.9;
  ctx.beginPath();
  ctx.moveTo(rx, ry - radius);
  ctx.lineTo(rx + radius, ry);
  ctx.lineTo(rx, ry + radius);
  ctx.lineTo(rx - radius, ry);
  ctx.closePath();
  ctx.stroke();

  // Sharp outer corner brackets
  const b = radius + 4.5;
  hpx(ctx, rx - b, ry - b, 4, 1, color);
  hpx(ctx, rx - b, ry - b, 1, 4, color);
  hpx(ctx, rx + b - 4, ry - b, 4, 1, color);
  hpx(ctx, rx + b - 1, ry - b, 1, 4, color);
  hpx(ctx, rx - b, ry + b - 1, 4, 1, color);
  hpx(ctx, rx - b, ry + b - 4, 1, 4, color);
  hpx(ctx, rx + b - 4, ry + b - 1, 4, 1, color);
  hpx(ctx, rx + b - 1, ry + b - 4, 1, 4, color);

  // Sharp hi-DPI tactical label
  ctx.font = 'bold 6.5px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0c0814';
  ctx.fillText(locked ? 'LOCK!' : 'ACQ', rx + 0.5, ry - radius - 4);
  ctx.fillStyle = color;
  ctx.fillText(locked ? 'LOCK!' : 'ACQ', rx, ry - radius - 4.5);

  ctx.restore();
}

export function drawCrosshair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  firing: boolean,
): void {
  const rx = Math.round(x * 2) / 2;
  const ry = Math.round(y * 2) / 2;
  const col = firing ? '#ffe169' : '#65f7a8';

  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(rx, ry, firing ? 7 : 8.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = col;
  ctx.lineWidth = 0.75;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(rx, ry, firing ? 7 : 8.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  hpx(ctx, rx - 10, ry - 0.5, 5, 1, col);
  hpx(ctx, rx + 5, ry - 0.5, 5, 1, col);
  hpx(ctx, rx - 0.5, ry - 10, 1, 5, col);
  hpx(ctx, rx - 0.5, ry + 5, 1, 5, col);
  hpx(ctx, rx - 0.5, ry - 0.5, 1, 1, firing ? '#ffffff' : col);
  ctx.restore();
}

// High-color brushed-metal fighter cockpit instrument console anchored along the bottom 38px strip
export function drawCockpitConsole(
  ctx: CanvasRenderingContext2D,
  hp: number,
  maxHp: number,
  fuel: number,
  maxFuel: number,
  missiles: number,
  maxMissiles: number,
  rollCooldown: number,
  rollMaxCooldown: number,
  enemies: Enemy[],
  playerX: number,
  incomingWarning: boolean,
  time: number,
  isLanding: boolean,
  landingSpeed: number,
): void {
  const y0 = PLAY_H;
  const h = VIEW_H - PLAY_H;

  // Brushed gunmetal cockpit housing gradient
  const panelGrad = ctx.createLinearGradient(0, y0, 0, VIEW_H);
  panelGrad.addColorStop(0, '#2a3142');
  panelGrad.addColorStop(0.14, '#1b202b');
  panelGrad.addColorStop(1, '#10131c');
  ctx.fillStyle = panelGrad;
  ctx.fillRect(0, y0, VIEW_W, h);

  // Specular top edge & recessed seam
  hpx(ctx, 0, y0, VIEW_W, 1, '#586582');
  hpx(ctx, 0, y0 + 1, VIEW_W, 0.5, '#3b4459');
  hpx(ctx, 0, y0 + 2, VIEW_W, 1, '#090b10');

  // Corner beveled canopy struts with subtle highlights
  ctx.fillStyle = '#141821';
  ctx.beginPath();
  ctx.moveTo(0, y0);
  ctx.lineTo(15, y0);
  ctx.lineTo(0, y0 - 21);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(VIEW_W, y0);
  ctx.lineTo(VIEW_W - 15, y0);
  ctx.lineTo(VIEW_W, y0 - 21);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3b455c';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(15, y0);
  ctx.lineTo(0, y0 - 21);
  ctx.moveTo(VIEW_W - 15, y0);
  ctx.lineTo(VIEW_W, y0 - 21);
  ctx.stroke();

  // Tiny panel corner rivets
  const rivets: Array<[number, number]> = [
    [4, y0 + 5], [4, y0 + 33], [98, y0 + 5], [98, y0 + 33],
    [222, y0 + 5], [222, y0 + 33], [316, y0 + 5], [316, y0 + 33],
  ];
  for (const [rx, ry] of rivets) {
    hpx(ctx, rx, ry, 1.5, 1.5, '#0b0e14');
    hpx(ctx, rx, ry, 1, 1, '#596682');
  }

  // --- Left Gauge Cluster: HULL, FUEL, ROLL/THR ---
  hpx(ctx, 8, y0 + 4.5, 86, 29, '#0a0e16');
  hpx(ctx, 8, y0 + 4.5, 86, 0.8, '#364159');
  hpx(ctx, 8, y0 + 33, 86, 0.8, '#1d2433');

  ctx.font = 'bold 5.5px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b4c2de';
  ctx.fillText('HULL', 12, y0 + 13);
  drawBar(ctx, 34, y0 + 8, 56, 6, hp / maxHp, hp < 30 ? '#ff4242' : '#3ee88b', hp < 30 ? '#ffa3a3' : '#b8ffda');

  ctx.fillStyle = '#b4c2de';
  ctx.fillText('FUEL', 12, y0 + 22);
  drawBar(ctx, 34, y0 + 17, 56, 6, fuel / maxFuel, fuel < 25 ? '#ff9924' : '#38bdf8', fuel < 25 ? '#ffe0a3' : '#b8eaff');

  ctx.fillStyle = '#b4c2de';
  ctx.fillText(isLanding ? 'THR' : 'ROLL', 12, y0 + 31);
  if (isLanding) {
    const inZone = landingSpeed >= 0.42 && landingSpeed <= 0.72;
    drawBar(ctx, 34, y0 + 26, 56, 6, landingSpeed, inZone ? '#3ee88b' : '#f5b841', inZone ? '#b8ffda' : '#fff0a8');
  } else {
    const readyFrac = Math.max(0, Math.min(1, 1 - rollCooldown / rollMaxCooldown));
    drawBar(ctx, 34, y0 + 26, 56, 6, readyFrac, readyFrac >= 1 ? '#fde047' : '#64748b', readyFrac >= 1 ? '#fffce0' : '#94a3b8');
  }

  // --- Center High-Color CRT Phosphor Radar Scope ---
  const rx = 160;
  const ry = y0 + 19;
  const radarGrad = ctx.createRadialGradient(rx, ry + 6, 4, rx, ry, 54);
  radarGrad.addColorStop(0, '#0f3626');
  radarGrad.addColorStop(1, '#04120c');
  ctx.fillStyle = radarGrad;
  ctx.fillRect(rx - 52, y0 + 4, 104, 30);

  ctx.strokeStyle = '#3c5e54';
  ctx.lineWidth = 1;
  ctx.strokeRect(rx - 52.5, y0 + 4.5, 105, 30);

  // Subtle range arcs & crosshairs
  hpx(ctx, rx - 50, ry, 100, 0.5, 'rgba(72, 232, 142, 0.25)');
  hpx(ctx, rx, y0 + 5.5, 0.5, 27, 'rgba(72, 232, 142, 0.25)');
  ctx.strokeStyle = 'rgba(72, 232, 142, 0.28)';
  ctx.lineWidth = 0.6;
  for (const rad of [11, 22]) {
    ctx.beginPath();
    ctx.arc(rx, ry + 11, rad, Math.PI, 0);
    ctx.stroke();
  }

  // Phosphor rotating sweep beam cone
  ctx.save();
  ctx.beginPath();
  ctx.rect(rx - 51.5, y0 + 5, 103, 28);
  ctx.clip();
  const sweepAngle = Math.PI + ((time * 2.3) % Math.PI);
  ctx.fillStyle = 'rgba(84, 255, 160, 0.14)';
  ctx.beginPath();
  ctx.moveTo(rx, ry + 11);
  ctx.arc(rx, ry + 11, 36, sweepAngle - 0.38, sweepAngle);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(130, 255, 185, 0.72)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(rx, ry + 11);
  ctx.lineTo(rx + Math.cos(sweepAngle) * 35, ry + 11 + Math.sin(sweepAngle) * 26);
  ctx.stroke();
  ctx.restore();

  // Player nose icon on radar
  hpx(ctx, rx - 1.5, ry + 8.5, 3, 3, '#fff9c4');

  // Enemy blips with crisp halo
  for (const e of enemies) {
    if (!e.alive) continue;
    const bx = rx + Math.max(-44, Math.min(44, (e.x - playerX * 0.4) * 34));
    const by = y0 + 30 - Math.max(2, Math.min(22, e.z * 24));
    const col = e.isBoss ? '#ffcf38' : '#ff4747';
    const sz = e.isBoss ? 3.5 : 2.5;
    ctx.save();
    ctx.globalAlpha = 0.35;
    hpx(ctx, bx - sz * 0.75, by - sz * 0.75, sz * 1.5, sz * 1.5, col);
    ctx.restore();
    hpx(ctx, bx - sz / 2, by - sz / 2, sz, sz, col);
  }

  // Subtle CRT glass sheen across top of radar
  hpx(ctx, rx - 51, y0 + 5.5, 102, 2, 'rgba(220, 255, 240, 0.08)');

  // --- Right Cluster: SIDEWINDERS & WARNING ANNUNCIATOR ---
  hpx(ctx, 226, y0 + 4.5, 86, 29, '#0a0e16');
  hpx(ctx, 226, y0 + 4.5, 86, 0.8, '#364159');
  hpx(ctx, 226, y0 + 33, 86, 0.8, '#1d2433');

  ctx.font = 'bold 5.5px monospace';
  ctx.fillStyle = '#b4c2de';
  ctx.fillText('MSL', 230.5, y0 + 13.5);
  const rackSpan = 59;
  const step = Math.min(7, rackSpan / Math.max(1, maxMissiles));
  const pipW = Math.max(2, Math.floor(step) - (maxMissiles > 10 ? 1 : 2));
  for (let i = 0; i < maxMissiles; i++) {
    const mx = 248.5 + i * step;
    const active = i < missiles;
    hpx(ctx, mx, y0 + 8.5, pipW, 8, active ? '#f5b841' : '#202636');
    if (active) {
      hpx(ctx, mx, y0 + 6.8, pipW, 2, '#ff4d24');
      hpx(ctx, mx, y0 + 9, Math.max(1, pipW * 0.4), 7, '#fff2b8');
    }
  }

  // Backlit Warning Annunciator Panel
  const warnActive = incomingWarning && Math.floor(time * 12) % 2 === 0;
  hpx(ctx, 231, y0 + 20.5, 76, 9.5, warnActive ? '#d92626' : isLanding ? '#113325' : '#151b26');
  hpx(ctx, 231, y0 + 20.5, 76, 0.8, warnActive ? '#ff9999' : isLanding ? '#3ee88b' : '#2f3a4f');
  ctx.textAlign = 'center';
  ctx.fillStyle = warnActive ? '#ffffff' : (isLanding ? '#59f2a1' : '#6c7c9e');
  ctx.fillText(
    warnActive ? 'MISSILE!' : isLanding ? 'GEAR DOWN' : 'SYSTEMS OK',
    269,
    y0 + 27.5,
  );
}

function drawBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  frac: number,
  color: string,
  highlight: string,
): void {
  const clamped = Math.max(0, Math.min(1, frac));
  hpx(ctx, x, y, w, h, '#141924');
  const segs = 12;
  const filled = Math.ceil(clamped * segs);
  const segW = (w - segs + 1) / segs;
  for (let i = 0; i < segs; i++) {
    const sx = x + i * (segW + 1);
    if (i < filled) {
      hpx(ctx, sx, y + 0.8, segW, h - 1.6, color);
      hpx(ctx, sx, y + 0.8, segW, 1.2, highlight);
    } else {
      hpx(ctx, sx, y + 0.8, segW, h - 1.6, '#232b3d');
    }
  }
}

// High-clarity diegetic landing approach guide box
export function drawLandingGuide(
  ctx: CanvasRenderingContext2D,
  guideX: number,
  guideY: number,
  playerX: number,
  playerY: number,
  speed: number,
  time: number,
): void {
  const gx = Math.round(guideX * 2) / 2;
  const gy = Math.round(guideY * 2) / 2;
  const dx = Math.abs(playerX - gx);
  const dy = Math.abs(playerY - gy);
  const aligned = dx < 22 && dy < 16;
  const col = aligned ? '#48e58b' : (Math.floor(time * 8) % 2 === 0 ? '#ffd04d' : '#ff5f38');

  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 0.9;
  ctx.strokeRect(gx - 22.5, gy - 14.5, 45, 29);

  // Subtle center glidepath ticks
  hpx(ctx, gx - 4, gy - 0.25, 8, 0.5, col);
  hpx(ctx, gx - 0.25, gy - 4, 0.5, 8, col);

  // Crisp corner brackets
  hpx(ctx, gx - 24, gy - 16, 6, 1.5, col);
  hpx(ctx, gx - 24, gy - 16, 1.5, 6, col);
  hpx(ctx, gx + 18, gy - 16, 6, 1.5, col);
  hpx(ctx, gx + 22.5, gy - 16, 1.5, 6, col);
  hpx(ctx, gx - 24, gy + 14.5, 6, 1.5, col);
  hpx(ctx, gx - 24, gy + 10, 1.5, 6, col);
  hpx(ctx, gx + 18, gy + 14.5, 6, 1.5, col);
  hpx(ctx, gx + 22.5, gy + 10, 1.5, 6, col);

  ctx.font = 'bold 6.5px monospace';
  ctx.textAlign = 'center';
  const prompt = speed < 0.42
    ? 'SPEED UP!'
    : speed > 0.72
    ? 'SLOW DOWN!'
    : Math.abs(playerX - gx) > 22
    ? (playerX < gx ? 'RIGHT >>>' : '<<< LEFT')
    : Math.abs(playerY - gy) > 16
    ? (playerY < gy ? 'DOWN VVV' : 'UP ^^^')
    : 'ON GLIDEPATH';

  ctx.fillStyle = '#090c14';
  ctx.fillText(prompt, gx + 0.5, gy - 19.5);
  ctx.fillStyle = aligned ? '#59f2a1' : '#ffe066';
  ctx.fillText(prompt, gx, gy - 20);

  ctx.restore();
}
