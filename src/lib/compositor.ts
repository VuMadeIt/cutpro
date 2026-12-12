import type {
  Clip,
  ClipColorGrade,
  ClipMask,
  MediaAsset,
  ProjectSettings,
  SafeZonePreset,
  Track,
} from '@/types/editor';
import { getAnimatedClipValue, mapTimelineToSourceTime } from '@/lib/keyframes';
import { LUT_PRESETS } from '@/lib/visualPresets';
import { mediaPool } from '@/lib/mediaPool';

// Reusable offscreen canvas for per-clip masking / chroma key / pixel shaders
let scratchCanvas: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function getScratch(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (!scratchCtx) return null;
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  scratchCtx.clearRect(0, 0, w, h);
  return { canvas: scratchCanvas, ctx: scratchCtx };
}

function buildCssFilter(grade: ClipColorGrade, clip: Clip, localTime: number): string {
  const parts: string[] = [];
  const brightAnim = getAnimatedClipValue(clip, 'brightness', localTime);
  const contrastAnim = getAnimatedClipValue(clip, 'contrast', localTime);
  const satAnim = getAnimatedClipValue(clip, 'saturation', localTime);

  const brightness = Math.max(0.1, 1 + (brightAnim + grade.exposure * 0.7) / 100);
  const contrast = Math.max(0.1, 1 + contrastAnim / 100);
  const saturate = Math.max(0, 1 + satAnim / 100);

  if (Math.abs(brightness - 1) > 0.01) parts.push(`brightness(${brightness.toFixed(2)})`);
  if (Math.abs(contrast - 1) > 0.01) parts.push(`contrast(${contrast.toFixed(2)})`);
  if (Math.abs(saturate - 1) > 0.01) parts.push(`saturate(${saturate.toFixed(2)})`);

  if (Math.abs(grade.temperature) > 1) {
    if (grade.temperature > 0) {
      parts.push(`sepia(${(grade.temperature / 250).toFixed(2)})`);
    } else {
      parts.push(`hue-rotate(${(grade.temperature * 0.35).toFixed(1)}deg)`);
    }
  }
  if (Math.abs(grade.tint) > 1) {
    parts.push(`hue-rotate(${(grade.tint * 0.45).toFixed(1)}deg)`);
  }

  // LUT / Filter preset
  const activeLutId = grade.lutId ?? clip.filterId;
  if (activeLutId) {
    const lut = LUT_PRESETS.find((l) => l.id === activeLutId);
    if (lut) parts.push(lut.cssFilter);
  }

  // Video effect CSS filters (blur, night vision, sketch, bloom)
  for (const fx of clip.effects) {
    const k = fx.intensity / 100;
    if (fx.type === 'blur') parts.push(`blur(${(k * 14).toFixed(1)}px)`);
    if (fx.type === 'radial-blur' || fx.type === 'motion-blur') {
      parts.push(`blur(${(k * 5).toFixed(1)}px)`);
    }
    if (fx.type === 'bloom') {
      parts.push(`brightness(${(1 + k * 0.25).toFixed(2)}) contrast(${(1 + k * 0.1).toFixed(2)})`);
    }
    if (fx.type === 'sketch') {
      parts.push(`grayscale(1) contrast(${(1.8 + k * 1.4).toFixed(2)}) invert(0.08)`);
    }
    if (fx.type === 'night-vision') {
      parts.push(`grayscale(1) sepia(1) hue-rotate(75deg) saturate(3) contrast(1.2)`);
    }
    if (fx.type === 'thermal') {
      parts.push(`contrast(1.6) saturate(3.2) hue-rotate(${Math.round(180 + k * 140)}deg)`);
    }
  }

  return parts.length > 0 ? parts.join(' ') : 'none';
}

function drawProceduralScene(
  ctx: CanvasRenderingContext2D,
  kind: NonNullable<MediaAsset['proceduralKind']>,
  w: number,
  h: number,
  t: number
) {
  if (kind === 'podcast-cam') {
    // Warm modern creator studio background
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f1224');
    bg.addColorStop(0.5, '#1b1636');
    bg.addColorStop(1, '#0c1a2a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle studio practical RGB accent bars
    const glow = ctx.createRadialGradient(w * 0.22, h * 0.35, 10, w * 0.22, h * 0.35, w * 0.36);
    glow.addColorStop(0, 'rgba(0, 229, 255, 0.28)');
    glow.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const glow2 = ctx.createRadialGradient(w * 0.82, h * 0.3, 10, w * 0.82, h * 0.3, w * 0.35);
    glow2.addColorStop(0, 'rgba(168, 85, 247, 0.32)');
    glow2.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, w, h);

    // Studio ring light halo
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
    ctx.lineWidth = Math.max(4, w * 0.005);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.44, Math.min(w, h) * 0.26, 0, Math.PI * 2);
    ctx.stroke();

    // Stylized creator silhouette + subtle breathing motion
    const bob = Math.sin(t * 2.4) * (h * 0.006);
    ctx.fillStyle = '#141728';
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
    ctx.lineWidth = 3;
    // Shoulders
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.84 + bob, w * 0.22, h * 0.24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Head
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.44 + bob, Math.min(w, h) * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Studio podcast microphone arm
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(4, w * 0.004);
    ctx.beginPath();
    ctx.moveTo(w * 0.72, h);
    ctx.lineTo(w * 0.62, h * 0.64);
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.roundRect(w * 0.57, h * 0.59, w * 0.075, h * 0.06, 12);
    ctx.fill();
    ctx.stroke();

    // Live audio VU visualizer on desk
    const barCount = 24;
    for (let i = 0; i < barCount; i++) {
      const level = 0.25 + 0.75 * Math.abs(Math.sin(t * 7.5 + i * 0.55));
      const bh = h * 0.08 * level;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 229, 255, 0.65)' : 'rgba(139, 92, 246, 0.65)';
      ctx.fillRect(w * 0.28 + i * (w * 0.018), h * 0.92 - bh, w * 0.011, bh);
    }

    // REC camera HUD badge
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(w * 0.04, h * 0.05, w * 0.16, h * 0.065, 8);
    ctx.fill();
    ctx.fillStyle = Math.floor(t * 2) % 2 === 0 ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(w * 0.065, h * 0.082, h * 0.012, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 ${Math.round(h * 0.028)}px ui-monospace, monospace`;
    ctx.fillText('CAM A • 4K60', w * 0.085, h * 0.092);
    ctx.restore();
    return;
  }

  if (kind === 'neon-city') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070818');
    bg.addColorStop(0.55, '#2e1065');
    bg.addColorStop(1, '#082f49');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Synthwave sun
    const sunGrad = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.55);
    sunGrad.addColorStop(0, '#fde047');
    sunGrad.addColorStop(0.5, '#f43f5e');
    sunGrad.addColorStop(1, '#9333ea');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.42, Math.min(w, h) * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Parallax neon skyline
    ctx.fillStyle = '#090915';
    for (let i = 0; i < 18; i++) {
      const bx = ((i * w) / 14 - ((t * 45) % (w / 14)));
      const bh = h * (0.18 + ((i * 37) % 10) * 0.028);
      ctx.fillRect(bx, h * 0.62 - bh, w * 0.068, bh);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,229,255,0.45)' : 'rgba(244,63,94,0.45)';
      ctx.fillRect(bx + 6, h * 0.62 - bh + 10, w * 0.015, bh * 0.6);
      ctx.fillStyle = '#090915';
    }

    // Animated perspective neon grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.42)';
    ctx.lineWidth = 2;
    const horizon = h * 0.62;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * (w * 0.04), horizon);
      ctx.lineTo(w * 0.5 + i * (w * 0.22), h);
      ctx.stroke();
    }
    for (let r = 0; r < 10; r++) {
      const p = ((r / 10) + (t * 0.35) % 0.1) % 1;
      const y = horizon + p * p * (h - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    return;
  }

  // Golden Coast Ocean B-Roll
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
  sky.addColorStop(0, '#0c4a6e');
  sky.addColorStop(0.6, '#ea580c');
  sky.addColorStop(1, '#fbbf24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.58);

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.46, Math.min(w, h) * 0.11, 0, Math.PI * 2);
  ctx.fill();

  const sea = ctx.createLinearGradient(0, h * 0.58, 0, h);
  sea.addColorStop(0, '#0369a1');
  sea.addColorStop(1, '#082f49');
  ctx.fillStyle = sea;
  ctx.fillRect(0, h * 0.58, w, h * 0.42);

  // Shimmering animated waves
  for (let i = 0; i < 16; i++) {
    const y = h * 0.6 + i * (h * 0.025);
    const waveW = w * (0.28 - i * 0.008) + Math.sin(t * 3 + i) * 28;
    ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0.08, 0.55 - i * 0.03)})`;
    ctx.fillRect(w * 0.5 - waveW / 2 + Math.sin(t * 2 + i) * 14, y, waveW, 3);
  }
}

function applyMaskPath(ctx: CanvasRenderingContext2D, mask: ClipMask, w: number, h: number) {
  const cx = w / 2 + (mask.x / 100) * w;
  const cy = h / 2 + (mask.y / 100) * h;
  const mw = (mask.width / 100) * w;
  const mh = (mask.height / 100) * h;

  const rad = (mask.rotation * Math.PI) / 180;
  ctx.translate(cx, cy);
  ctx.rotate(rad);
  ctx.beginPath();

  if (mask.type === 'circle') {
    ctx.ellipse(0, 0, mw / 2, mh / 2, 0, 0, Math.PI * 2);
  } else if (mask.type === 'rectangle') {
    ctx.rect(-mw / 2, -mh / 2, mw, mh);
  } else if (mask.type === 'split') {
    ctx.rect(-w, -h, w * 2, h);
  } else if (mask.type === 'filmstrip') {
    ctx.rect(-w, -mh / 2, w * 2, mh);
  } else if (mask.type === 'heart') {
    const s = Math.min(mw, mh) * 0.5;
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(s, -s * 0.45, s * 0.65, -s * 1.05, 0, -s * 0.35);
    ctx.bezierCurveTo(-s * 0.65, -s * 1.05, -s, -s * 0.45, 0, s * 0.35);
  } else if (mask.type === 'star') {
    const outer = Math.min(mw, mh) * 0.5;
    const inner = outer * 0.45;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }

  if (mask.invert) {
    ctx.rect(-w * 2, -h * 2, w * 4, h * 4);
    ctx.clip('evenodd');
  } else {
    ctx.clip();
  }
  ctx.rotate(-rad);
  ctx.translate(-cx, -cy);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function applyPixelChromaOrCutout(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clip: Clip
) {
  if (!clip.chromaKey.enabled && !clip.autoCutout.enabled) return;
  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    if (clip.chromaKey.enabled) {
      const [kr, kg, kb] = hexToRgb(clip.chromaKey.color);
      const maxDist = 20 + (clip.chromaKey.strength / 100) * 195;
      const featherSpan = Math.max(4, (clip.chromaKey.feather / 100) * 80);

      for (let i = 0; i < data.length; i += 4) {
        const dr = data[i] - kr;
        const dg = data[i + 1] - kg;
        const db = data[i + 2] - kb;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist < maxDist) {
          data[i + 3] = 0;
        } else if (dist < maxDist + featherSpan) {
          const alpha = (dist - maxDist) / featherSpan;
          data[i + 3] = Math.round(data[i + 3] * alpha);
        }
      }
    }

    if (clip.autoCutout.enabled) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rx = w * (0.28 + (100 - clip.autoCutout.threshold) * 0.0025);
      const ry = h * (0.42 + (100 - clip.autoCutout.threshold) * 0.002);
      const feather = Math.max(0.05, clip.autoCutout.feather / 40);

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          if (clip.autoCutout.mode === 'luminance') {
            const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
            const thresh = (clip.autoCutout.threshold / 100) * 180;
            if (lum < thresh) data[idx + 3] = 0;
          } else {
            const nx = (x - cx) / rx;
            const ny = (y - cy) / ry;
            const d = Math.sqrt(nx * nx + ny * ny);
            if (d > 1 + feather) {
              data[idx + 3] = 0;
            } else if (d > 1) {
              const a = 1 - (d - 1) / feather;
              data[idx + 3] = Math.round(data[idx + 3] * a);
            }
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore cross-origin tainted canvas
  }
}

function applyPostEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clip: Clip,
  localTime: number
) {
  // Vignette & Fade & LUT Tint
  const baseAlpha = ctx.globalAlpha;
  const grade = clip.colorGrade;
  const activeLutId = grade.lutId ?? clip.filterId;
  if (activeLutId) {
    const lut = LUT_PRESETS.find((l) => l.id === activeLutId);
    if (lut?.tintColor && lut.tintOpacity) {
      ctx.save();
      ctx.globalCompositeOperation = lut.tintBlend ?? 'soft-light';
      ctx.globalAlpha =
        baseAlpha * lut.tintOpacity * ((grade.lutId ? grade.lutIntensity : clip.filterIntensity) / 100);
      ctx.fillStyle = lut.tintColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  if (grade.vignette > 0) {
    const rad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
    rad.addColorStop(0, 'rgba(0,0,0,0)');
    rad.addColorStop(1, `rgba(0,0,0,${(grade.vignette / 115).toFixed(2)})`);
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
  }

  if (grade.fade > 0) {
    ctx.fillStyle = `rgba(220,220,235,${(grade.fade / 260).toFixed(2)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Video Effects overlays
  for (const fx of clip.effects) {
    const k = fx.intensity / 100;
    const spd = 0.5 + (fx.speed / 100) * 3;
    ctx.save();
    if (fx.type === 'crt-scanlines' || fx.type === 'vhs') {
      ctx.fillStyle = `rgba(0,0,0,${(0.28 * k).toFixed(2)})`;
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1.5);
      }
      if (fx.type === 'vhs') {
        const barY = ((localTime * 140 * spd) % h);
        ctx.fillStyle = `rgba(255,255,255,${(0.18 * k).toFixed(2)})`;
        ctx.fillRect(0, barY, w, 10);
      }
    } else if (fx.type === 'glitch' || fx.type === 'chromatic') {
      const shift = Math.round(k * 16 * Math.sin(localTime * 24 * spd));
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = `rgba(0, 229, 255, ${(0.18 * k).toFixed(2)})`;
      ctx.fillRect(shift, 0, w, h);
      ctx.fillStyle = `rgba(244, 63, 94, ${(0.18 * k).toFixed(2)})`;
      ctx.fillRect(-shift, 0, w, h);
      if (fx.type === 'glitch') {
        for (let i = 0; i < 6; i++) {
          const sy = ((Math.sin(localTime * 17 + i * 9.3) * 0.5 + 0.5) * h);
          const sh = 6 + (i % 3) * 12;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(0,229,255,0.28)' : 'rgba(244,63,94,0.28)';
          ctx.fillRect(0, sy, w, sh);
        }
      }
    } else if (fx.type === 'light-leak' || fx.type === 'film-burn') {
      const lx = w * (0.2 + 0.6 * Math.abs(Math.sin(localTime * 0.7 * spd)));
      const grad = ctx.createRadialGradient(lx, h * 0.3, 10, lx, h * 0.3, w * 0.55);
      grad.addColorStop(0, fx.type === 'film-burn' ? `rgba(239,68,68,${(0.65 * k).toFixed(2)})` : `rgba(251,146,60,${(0.55 * k).toFixed(2)})`);
      grad.addColorStop(0.5, `rgba(250,204,21,${(0.22 * k).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (fx.type === 'edge-glow') {
      ctx.strokeStyle = `rgba(0,229,255,${(0.75 * k).toFixed(2)})`;
      ctx.lineWidth = Math.max(4, w * 0.008);
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 24 * k;
      ctx.strokeRect(12, 12, w - 24, h - 24);
    } else if (fx.type === 'halftone') {
      ctx.fillStyle = `rgba(0,0,0,${(0.25 * k).toFixed(2)})`;
      const step = Math.max(8, Math.round(16 - k * 6));
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, step * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
}

function computeTransitionTransform(clip: Clip, localTime: number, w: number, h: number) {
  let alpha = 1;
  let dx = 0;
  let dy = 0;
  let scale = 1;
  let rot = 0;
  let flashOverlay = 0;
  let blackOverlay = 0;

  const applyOne = (type: Clip['transitionIn']['type'], p: number, isOut: boolean) => {
    // p goes 0 -> 1 across transition (0 = fully hidden/entering, 1 = fully settled)
    const inv = 1 - p;
    const sign = isOut ? -1 : 1;
    switch (type) {
      case 'cross-dissolve':
      case 'blur-dissolve':
        alpha *= p;
        break;
      case 'dip-black':
        blackOverlay = Math.max(blackOverlay, inv);
        break;
      case 'dip-white':
      case 'flash':
        flashOverlay = Math.max(flashOverlay, inv);
        break;
      case 'slide-left':
        dx += inv * w * sign;
        break;
      case 'slide-right':
        dx -= inv * w * sign;
        break;
      case 'slide-up':
        dy += inv * h * sign;
        break;
      case 'slide-down':
        dy -= inv * h * sign;
        break;
      case 'whip-pan':
        dx += inv * inv * w * 0.85 * sign;
        break;
      case 'zoom-in':
        scale *= 1 + inv * 0.45;
        alpha *= p;
        break;
      case 'zoom-out':
        scale *= Math.max(0.2, 1 - inv * 0.45);
        alpha *= p;
        break;
      case 'spin':
        rot += inv * 180 * sign;
        alpha *= p;
        break;
      case 'glitch-cut':
        dx += Math.sin(inv * 40) * 45 * inv;
        alpha *= p;
        break;
      default:
        break;
    }
  };

  if (clip.transitionIn.type !== 'none' && clip.transitionIn.duration > 0) {
    if (localTime < clip.transitionIn.duration) {
      const p = Math.max(0, Math.min(1, localTime / clip.transitionIn.duration));
      applyOne(clip.transitionIn.type, p, false);
    }
  }
  if (clip.transitionOut.type !== 'none' && clip.transitionOut.duration > 0) {
    const rem = clip.duration - localTime;
    if (rem < clip.transitionOut.duration) {
      const p = Math.max(0, Math.min(1, rem / clip.transitionOut.duration));
      applyOne(clip.transitionOut.type, p, true);
    }
  }

  return { alpha, dx, dy, scale, rot, flashOverlay, blackOverlay };
}

function drawTextOrCaptionClip(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  w: number,
  h: number,
  playhead: number,
  localTime: number
) {
  const td = clip.textData;
  if (!td) return;

  const scaleRatio = h / 1080;
  const fontSize = Math.max(12, td.fontSize * scaleRatio);
  const tx = w / 2 + getAnimatedClipValue(clip, 'x', localTime) * scaleRatio;
  const ty = h / 2 + getAnimatedClipValue(clip, 'y', localTime) * scaleRatio;
  const sx = getAnimatedClipValue(clip, 'scaleX', localTime);
  const sy = getAnimatedClipValue(clip, 'scaleY', localTime);
  const rot = getAnimatedClipValue(clip, 'rotation', localTime);
  let opacity = getAnimatedClipValue(clip, 'opacity', localTime) / 100;

  // Text entry animations
  let animScale = 1;
  let animY = 0;
  const intro = Math.min(1, localTime / 0.28);
  if (td.animation === 'fade') opacity *= intro;
  else if (td.animation === 'pop') animScale = 0.65 + 0.35 * (1 - Math.pow(1 - intro, 3));
  else if (td.animation === 'bounce') animScale = 1 + Math.sin(intro * Math.PI) * 0.16;
  else if (td.animation === 'slide-up') {
    animY = (1 - intro) * 32 * scaleRatio;
    opacity *= intro;
  }

  ctx.save();
  ctx.translate(tx, ty + animY);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(sx * animScale, sy * animScale);
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));

  const italicStr = td.italic ? 'italic ' : '';
  ctx.font = `${italicStr}${td.fontWeight} ${fontSize}px ${td.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let displayText = td.uppercase ? td.text.toUpperCase() : td.text;
  if (td.animation === 'typewriter') {
    const chars = Math.max(1, Math.floor((localTime / Math.max(0.2, clip.duration * 0.7)) * displayText.length));
    displayText = displayText.slice(0, chars);
  }

  // Word-level Hormozi / Karaoke highlight rendering (single-line captions)
  const rawWordsJoined = td.words?.map((w) => w.word).join(' ').trim();
  const hasSyncedWords =
    Boolean(td.words && td.words.length > 0 && rawWordsJoined === td.text.trim());
  const effectiveWords = hasSyncedWords
    ? td.words!
    : td.text.includes('\n')
      ? []
      : td.text
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map((word, idx, arr) => {
            const step = clip.duration / Math.max(1, arr.length);
            return {
              id: `w-${idx}`,
              word,
              start: clip.startTime + idx * step,
              end: clip.startTime + (idx + 1) * step,
            };
          });

  if (effectiveWords.length > 0 && (td.animation === 'hormozi' || td.animation === 'karaoke')) {
    const tokens = effectiveWords.map((wd) => ({
      text: td.uppercase ? wd.word.toUpperCase() : wd.word,
      active: playhead >= wd.start && playhead <= wd.end,
      spoken: playhead >= wd.start,
    }));

    const fullLine = tokens.map((tk) => tk.text).join(' ');
    const totalW = ctx.measureText(fullLine).width;
    const maxAllowedW = w * 0.88;
    if (totalW > maxAllowedW && totalW > 0) {
      const fit = maxAllowedW / totalW;
      ctx.scale(fit, fit);
    }
    const pad = td.bgPadding * scaleRatio;

    if (td.bgOpacity > 0) {
      ctx.fillStyle = td.bgColor;
      ctx.globalAlpha = (td.bgOpacity / 100) * opacity;
      ctx.beginPath();
      ctx.roundRect(
        -totalW / 2 - pad,
        -fontSize * 0.65 - pad * 0.5,
        totalW + pad * 2,
        fontSize * 1.3 + pad,
        td.bgRadius * scaleRatio
      );
      ctx.fill();
      ctx.globalAlpha = opacity;
    }

    let cursorX = -totalW / 2;
    const spaceW = ctx.measureText(' ').width;
    ctx.textAlign = 'left';
    for (const tk of tokens) {
      const tw = ctx.measureText(tk.text).width;
      ctx.save();
      if (tk.active && td.animation === 'hormozi') {
        ctx.translate(cursorX + tw / 2, 0);
        ctx.scale(1.14, 1.14);
        ctx.translate(-(cursorX + tw / 2), 0);
      }
      if (td.shadowBlur > 0 || td.shadowY !== 0) {
        ctx.shadowColor = td.shadowColor;
        ctx.shadowBlur = td.shadowBlur * scaleRatio;
        ctx.shadowOffsetX = td.shadowX * scaleRatio;
        ctx.shadowOffsetY = td.shadowY * scaleRatio;
      }
      if (td.strokeWidth > 0) {
        ctx.strokeStyle = td.strokeColor;
        ctx.lineWidth = td.strokeWidth * scaleRatio;
        ctx.lineJoin = 'round';
        ctx.strokeText(tk.text, cursorX, 0);
      }
      ctx.fillStyle =
        tk.active || (td.animation === 'karaoke' && tk.spoken)
          ? td.highlightColor
          : td.color;
      ctx.fillText(tk.text, cursorX, 0);
      ctx.restore();
      cursorX += tw + spaceW;
    }
    ctx.restore();
    return;
  }

  // Standard multi-line text rendering
  const lines = displayText.split('\n');
  const lineH = fontSize * td.lineHeight;
  const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width), 40);
  const maxAllowedW = w * 0.88;
  if (maxW > maxAllowedW) {
    const fit = maxAllowedW / maxW;
    ctx.scale(fit, fit);
  }
  const blockH = lines.length * lineH;
  const pad = td.bgPadding * scaleRatio;

  if (td.bgOpacity > 0) {
    ctx.fillStyle = td.bgColor;
    ctx.globalAlpha = (td.bgOpacity / 100) * opacity;
    ctx.beginPath();
    ctx.roundRect(
      -maxW / 2 - pad,
      -blockH / 2 - pad * 0.6,
      maxW + pad * 2,
      blockH + pad * 1.2,
      td.bgRadius * scaleRatio
    );
    ctx.fill();
    ctx.globalAlpha = opacity;
  }

  if (td.shadowBlur > 0 || td.shadowY !== 0) {
    ctx.shadowColor = td.shadowColor;
    ctx.shadowBlur = td.shadowBlur * scaleRatio;
    ctx.shadowOffsetX = td.shadowX * scaleRatio;
    ctx.shadowOffsetY = td.shadowY * scaleRatio;
  }

  lines.forEach((line, idx) => {
    const y = (idx - (lines.length - 1) / 2) * lineH;
    if (td.strokeWidth > 0) {
      ctx.strokeStyle = td.strokeColor;
      ctx.lineWidth = td.strokeWidth * scaleRatio;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, 0, y);
    }
    ctx.fillStyle = td.color;
    ctx.fillText(line, 0, y);
  });

  ctx.restore();
}

function drawStickerClip(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  w: number,
  h: number,
  localTime: number
) {
  const st = clip.stickerData;
  if (!st) return;
  const scaleRatio = h / 1080;
  const tx = w / 2 + getAnimatedClipValue(clip, 'x', localTime) * scaleRatio;
  const ty = h / 2 + getAnimatedClipValue(clip, 'y', localTime) * scaleRatio;
  const sx = getAnimatedClipValue(clip, 'scaleX', localTime);
  const sy = getAnimatedClipValue(clip, 'scaleY', localTime);
  const rot = getAnimatedClipValue(clip, 'rotation', localTime);
  const opacity = getAnimatedClipValue(clip, 'opacity', localTime) / 100;

  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(sx, sy);
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));

  if (st.kind === 'subscribe' || st.kind === 'badge' || st.kind === 'callout') {
    const bw = 240 * scaleRatio;
    const bh = 68 * scaleRatio;
    ctx.fillStyle = st.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, st.kind === 'subscribe' ? 999 : 14 * scaleRatio);
    ctx.fill();
    ctx.fillStyle = st.secondaryColor;
    ctx.font = `900 ${Math.round(28 * scaleRatio)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.text ?? st.label, 0, 1);
  } else if (st.kind === 'lower-third') {
    const bw = 460 * scaleRatio;
    const bh = 74 * scaleRatio;
    ctx.fillStyle = st.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 10 * scaleRatio);
    ctx.fill();
    ctx.fillStyle = st.primaryColor;
    ctx.fillRect(-bw / 2, -bh / 2, 10 * scaleRatio, bh);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(26 * scaleRatio)}px Inter, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.text ?? 'CREATOR NAME', -bw / 2 + 26 * scaleRatio, 1);
  } else if (st.kind === 'arrow') {
    ctx.strokeStyle = st.primaryColor;
    ctx.fillStyle = st.primaryColor;
    ctx.lineWidth = 10 * scaleRatio;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-80 * scaleRatio, 0);
    ctx.lineTo(60 * scaleRatio, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(85 * scaleRatio, 0);
    ctx.lineTo(42 * scaleRatio, -28 * scaleRatio);
    ctx.lineTo(42 * scaleRatio, 28 * scaleRatio);
    ctx.closePath();
    ctx.fill();
  } else if (st.kind === 'shape') {
    ctx.strokeStyle = st.primaryColor;
    ctx.lineWidth = 8 * scaleRatio;
    ctx.beginPath();
    ctx.arc(0, 0, 80 * scaleRatio, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawSafeZoneOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  preset: SafeZonePreset
) {
  if (preset === 'none') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 1.5;

  if (preset === 'tiktok' || preset === 'reels' || preset === 'shorts') {
    const topSafe = h * 0.12;
    const bottomSafe = h * 0.22;
    const rightSafe = w * 0.16;
    ctx.strokeRect(w * 0.04, topSafe, w - rightSafe - w * 0.04, h - topSafe - bottomSafe);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
    ctx.fillRect(0, 0, w, topSafe);
    ctx.fillRect(0, h - bottomSafe, w, bottomSafe);
    ctx.fillRect(w - rightSafe, topSafe, rightSafe, h - topSafe - bottomSafe);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(`${preset.toUpperCase()} SAFE ZONE`, w * 0.05, topSafe + 16);
  } else {
    ctx.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9);
    ctx.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8);
  }
  ctx.restore();
}

/**
 * Renders a complete multi-track frame at `playhead` seconds onto `ctx`.
 * Shared identically by the live Preview Player AND the WebCodecs Export Engine!
 */
export function renderCompositeFrame(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  playhead: number;
  tracks: Track[];
  clips: Clip[];
  assets: MediaAsset[];
  settings: ProjectSettings;
  drawGuides?: boolean;
}) {
  const { ctx, width: w, height: h, playhead, tracks, clips, assets, settings, drawGuides } = params;

  ctx.save();
  ctx.fillStyle = settings.backgroundColor || '#000000';
  ctx.fillRect(0, 0, w, h);

  // Tracks render bottom-to-top (bottom of timeline = background, top of timeline = foreground)
  const orderedTracks = [...tracks].reverse();

  for (const track of orderedTracks) {
    if (track.hidden || track.type === 'audio') continue;

    const activeClips = clips.filter(
      (c) =>
        c.trackId === track.id &&
        playhead >= c.startTime &&
        playhead <= c.startTime + c.duration
    );

    for (const clip of activeClips) {
      const localTime = Math.max(0, playhead - clip.startTime);

      if (clip.type === 'text' || clip.type === 'caption') {
        drawTextOrCaptionClip(ctx, clip, w, h, playhead, localTime);
        continue;
      }

      if (clip.type === 'sticker') {
        drawStickerClip(ctx, clip, w, h, localTime);
        continue;
      }

      if (clip.type === 'adjustment' || clip.type === 'effect') {
        applyPostEffects(ctx, w, h, clip, localTime);
        continue;
      }

      // Video / Image clip
      const asset = clip.assetId ? assets.find((a) => a.id === clip.assetId) : undefined;
      const sourceTime = mapTimelineToSourceTime(clip, localTime);
      const trans = computeTransitionTransform(clip, localTime, w, h);

      const scaleRatio = h / 1080;
      const tx = getAnimatedClipValue(clip, 'x', localTime) * scaleRatio + trans.dx;
      const ty = getAnimatedClipValue(clip, 'y', localTime) * scaleRatio + trans.dy;
      let sx = getAnimatedClipValue(clip, 'scaleX', localTime) * trans.scale;
      let sy = getAnimatedClipValue(clip, 'scaleY', localTime) * trans.scale;
      const rot = getAnimatedClipValue(clip, 'rotation', localTime) + trans.rot;
      const opacity = (getAnimatedClipValue(clip, 'opacity', localTime) / 100) * trans.alpha;

      // Dynamic Camera Shake / Beat Zoom Pulse effects
      let shakeX = 0;
      let shakeY = 0;
      for (const fx of clip.effects) {
        const k = fx.intensity / 100;
        const spd = 1 + (fx.speed / 100) * 4;
        if (fx.type === 'shake') {
          shakeX += Math.sin(localTime * 35 * spd) * 18 * k;
          shakeY += Math.cos(localTime * 29 * spd) * 14 * k;
        } else if (fx.type === 'zoom-pulse') {
          const pulse = 1 + Math.abs(Math.sin(localTime * Math.PI * 2 * spd)) * 0.14 * k;
          sx *= pulse;
          sy *= pulse;
        }
      }

      const needsScratch =
        clip.mask.type !== 'none' ||
        clip.chromaKey.enabled ||
        clip.autoCutout.enabled ||
        clip.effects.some((f) => f.type === 'pixelate' || f.type === 'mirror' || f.type === 'split-screen');

      const scratch = needsScratch ? getScratch(w, h) : null;
      const targetCtx = scratch ? scratch.ctx : ctx;

      targetCtx.save();
      if (!scratch) {
        targetCtx.globalAlpha = Math.max(0, Math.min(1, opacity));
        targetCtx.globalCompositeOperation =
          clip.transform.blendMode === 'normal'
            ? 'source-over'
            : (clip.transform.blendMode as GlobalCompositeOperation);
      }

      if (clip.mask.type !== 'none') {
        applyMaskPath(targetCtx, clip.mask, w, h);
      }

      targetCtx.translate(w / 2 + tx + shakeX, h / 2 + ty + shakeY);
      targetCtx.rotate((rot * Math.PI) / 180);
      targetCtx.scale(
        sx * (clip.transform.flipH ? -1 : 1),
        sy * (clip.transform.flipV ? -1 : 1)
      );

      // Crop region
      const cropL = (clip.crop.left / 100) * w;
      const cropR = (clip.crop.right / 100) * w;
      const cropT = (clip.crop.top / 100) * h;
      const cropB = (clip.crop.bottom / 100) * h;
      if (cropL > 0 || cropR > 0 || cropT > 0 || cropB > 0) {
        targetCtx.beginPath();
        targetCtx.rect(-w / 2 + cropL, -h / 2 + cropT, w - cropL - cropR, h - cropT - cropB);
        targetCtx.clip();
      }

      targetCtx.filter = buildCssFilter(clip.colorGrade, clip, localTime);

      // Draw actual media or procedural demo scene
      let drewSource = false;
      if (asset && !asset.proceduralKind) {
        if (asset.type === 'video') {
          const videoEl = mediaPool.getVideoElement(asset.id);
          if (videoEl && videoEl.readyState >= 2) {
            if (Math.abs(videoEl.currentTime - sourceTime) > 0.025) {
              try {
                videoEl.currentTime = Math.min(videoEl.duration || sourceTime, sourceTime);
              } catch {
                // ignore seek while loading
              }
            }
            // Aspect-fit or Auto-Reframe cover
            const vw = videoEl.videoWidth || w;
            const vh = videoEl.videoHeight || h;
            const fitScale = settings.autoReframeEnabled
              ? Math.max(w / vw, h / vh)
              : Math.min(w / vw, h / vh);
            const dw = vw * fitScale;
            const dh = vh * fitScale;
            targetCtx.drawImage(videoEl, -dw / 2, -dh / 2, dw, dh);
            drewSource = true;
          }
        } else if (asset.type === 'image') {
          const imgEl = mediaPool.getImageElement(asset.id);
          if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
            const fitScale = settings.autoReframeEnabled
              ? Math.max(w / imgEl.naturalWidth, h / imgEl.naturalHeight)
              : Math.min(w / imgEl.naturalWidth, h / imgEl.naturalHeight);
            const dw = imgEl.naturalWidth * fitScale;
            const dh = imgEl.naturalHeight * fitScale;
            targetCtx.drawImage(imgEl, -dw / 2, -dh / 2, dw, dh);
            drewSource = true;
          }
        }
      }

      if (!drewSource) {
        targetCtx.translate(-w / 2, -h / 2);
        if (asset?.proceduralKind) {
          drawProceduralScene(targetCtx, asset.proceduralKind, w, h, sourceTime);
        } else {
          targetCtx.fillStyle = '#14141d';
          targetCtx.fillRect(0, 0, w, h);
          targetCtx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
          targetCtx.lineWidth = Math.max(2, w * 0.003);
          targetCtx.strokeRect(w * 0.12, h * 0.28, w * 0.76, h * 0.44);
          targetCtx.fillStyle = '#f43f5e';
          targetCtx.font = `700 ${Math.round(h * 0.042)}px Inter, sans-serif`;
          targetCtx.textAlign = 'center';
          targetCtx.textBaseline = 'middle';
          targetCtx.fillText('MEDIA OFFLINE — RELINK FILE', w / 2, h * 0.46);
          targetCtx.fillStyle = '#a1a1b5';
          targetCtx.font = `500 ${Math.round(h * 0.026)}px Inter, sans-serif`;
          targetCtx.fillText(clip.name, w / 2, h * 0.55);
        }
        targetCtx.translate(w / 2, h / 2);
      }

      targetCtx.filter = 'none';
      targetCtx.restore();

      if (scratch) {
        applyPixelChromaOrCutout(scratch.ctx, w, h, clip);

        // Mirror / Split-screen / Pixelate transforms
        if (clip.effects.some((f) => f.type === 'mirror')) {
          scratch.ctx.save();
          scratch.ctx.translate(w, 0);
          scratch.ctx.scale(-1, 1);
          scratch.ctx.drawImage(scratch.canvas, 0, 0, w / 2, h, 0, 0, w / 2, h);
          scratch.ctx.restore();
        }
        if (clip.effects.some((f) => f.type === 'split-screen')) {
          const copy = document.createElement('canvas');
          copy.width = w;
          copy.height = h;
          copy.getContext('2d')?.drawImage(scratch.canvas, 0, 0);
          scratch.ctx.clearRect(0, 0, w, h);
          scratch.ctx.drawImage(copy, 0, 0, w / 2, h / 2);
          scratch.ctx.drawImage(copy, w / 2, 0, w / 2, h / 2);
          scratch.ctx.drawImage(copy, 0, h / 2, w / 2, h / 2);
          scratch.ctx.drawImage(copy, w / 2, h / 2, w / 2, h / 2);
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
        ctx.globalCompositeOperation =
          clip.transform.blendMode === 'normal'
            ? 'source-over'
            : (clip.transform.blendMode as GlobalCompositeOperation);
        ctx.drawImage(scratch.canvas, 0, 0);
        ctx.restore();
      }

      if (opacity > 0.005) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
        if (clip.mask.type !== 'none') {
          applyMaskPath(ctx, clip.mask, w, h);
        }
        ctx.translate(w / 2 + tx + shakeX, h / 2 + ty + shakeY);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.scale(sx, sy);
        ctx.beginPath();
        ctx.rect(-w / 2, -h / 2, w, h);
        ctx.clip();
        ctx.translate(-w / 2, -h / 2);
        applyPostEffects(ctx, w, h, clip, localTime);
        ctx.restore();
      }

      if (trans.blackOverlay > 0.01) {
        ctx.fillStyle = `rgba(0,0,0,${trans.blackOverlay.toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
      }
      if (trans.flashOverlay > 0.01) {
        ctx.fillStyle = `rgba(255,255,255,${trans.flashOverlay.toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }

  if (drawGuides && settings.safeZoneOverlay !== 'none') {
    drawSafeZoneOverlay(ctx, w, h, settings.safeZoneOverlay);
  }

  ctx.restore();
}
