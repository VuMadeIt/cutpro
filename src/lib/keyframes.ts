import type { Clip, EasingType, Keyframe, KeyframeProperty, SpeedCurvePoint } from '@/types/editor';

export function applyEasing(t: number, easing: EasingType): number {
  const x = Math.min(1, Math.max(0, t));
  switch (easing) {
    case 'easeIn':
      return x * x * x;
    case 'easeOut':
      return 1 - Math.pow(1 - x, 3);
    case 'easeInOut':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'linear':
    default:
      return x;
  }
}

export function evaluateKeyframes(
  keyframes: Keyframe[] | undefined,
  localTime: number,
  fallbackValue: number
): number {
  if (!keyframes || keyframes.length === 0) return fallbackValue;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  if (localTime <= sorted[0].time) return sorted[0].value;
  if (localTime >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (localTime >= a.time && localTime <= b.time) {
      const span = b.time - a.time;
      if (span <= 1e-6) return b.value;
      const progress = applyEasing((localTime - a.time) / span, b.easing);
      return a.value + (b.value - a.value) * progress;
    }
  }
  return fallbackValue;
}

export function getAnimatedClipValue(
  clip: Clip,
  prop: KeyframeProperty,
  localTime: number
): number {
  let base = 0;
  switch (prop) {
    case 'x':
      base = clip.transform.x;
      break;
    case 'y':
      base = clip.transform.y;
      break;
    case 'scaleX':
      base = clip.transform.scaleX;
      break;
    case 'scaleY':
      base = clip.transform.scaleY;
      break;
    case 'rotation':
      base = clip.transform.rotation;
      break;
    case 'opacity':
      base = clip.transform.opacity;
      break;
    case 'volume':
      base = clip.audio.volume;
      break;
    case 'brightness':
      base = clip.colorGrade.brightness;
      break;
    case 'contrast':
      base = clip.colorGrade.contrast;
      break;
    case 'saturation':
      base = clip.colorGrade.saturation;
      break;
  }
  return evaluateKeyframes(clip.keyframes[prop], localTime, base);
}

/**
 * Evaluate instantaneous speed multiplier at normalized clip progress u in [0, 1]
 */
export function evaluateSpeedCurve(points: SpeedCurvePoint[], u: number): number {
  if (!points || points.length === 0) return 1;
  const sorted = [...points].sort((a, b) => a.t - b.t);
  const clamped = Math.min(1, Math.max(0, u));
  if (clamped <= sorted[0].t) return sorted[0].speed;
  if (clamped >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1].speed;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const span = b.t - a.t;
      if (span <= 1e-6) return b.speed;
      const local = (clamped - a.t) / span;
      // Smoothstep for natural CapCut-style speed ramps
      const smooth = local * local * (3 - 2 * local);
      return a.speed + (b.speed - a.speed) * smooth;
    }
  }
  return 1;
}

/**
 * Map a timeline localTime (0..clip.duration) into source media time (seconds),
 * honoring clip.speed, clip.speedCurvePoints, clip.reversed, and clip.frozen.
 */
export function mapTimelineToSourceTime(clip: Clip, localTime: number): number {
  const clampedLocal = Math.min(clip.duration, Math.max(0, localTime));
  if (clip.frozen) {
    return clip.sourceStart;
  }

  let sourceOffset: number;
  if (clip.speedCurvePreset === 'none' || clip.speedCurvePoints.length < 2) {
    sourceOffset = clampedLocal * clip.speed;
  } else {
    // Numerical integration (trapezoidal, 32 steps) of speed curve
    const steps = 32;
    const uEnd = clip.duration > 0 ? clampedLocal / clip.duration : 0;
    const dt = clampedLocal / steps;
    let integral = 0;
    for (let i = 0; i < steps; i++) {
      const u0 = (i / steps) * uEnd;
      const u1 = ((i + 1) / steps) * uEnd;
      const s0 = evaluateSpeedCurve(clip.speedCurvePoints, u0);
      const s1 = evaluateSpeedCurve(clip.speedCurvePoints, u1);
      integral += 0.5 * (s0 + s1) * dt;
    }
    sourceOffset = integral * clip.speed;
  }

  if (clip.reversed) {
    const endPos = Math.min(clip.sourceDuration, clip.sourceStart + clip.duration * clip.speed);
    return Math.max(0, endPos - sourceOffset);
  }
  return Math.min(clip.sourceDuration, clip.sourceStart + sourceOffset);
}
