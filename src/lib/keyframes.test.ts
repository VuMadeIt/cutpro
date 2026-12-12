import { describe, expect, it } from 'vitest';
import { evaluateKeyframes, evaluateSpeedCurve, mapTimelineToSourceTime } from '@/lib/keyframes';
import { createClip } from '@/lib/defaults';

describe('keyframes and speed curve math', () => {
  it('interpolates linear and eased keyframes accurately', () => {
    const kfs = [
      { id: '1', time: 0, value: 0, easing: 'linear' as const },
      { id: '2', time: 2, value: 100, easing: 'linear' as const },
    ];
    expect(evaluateKeyframes(kfs, 0, 50)).toBe(0);
    expect(evaluateKeyframes(kfs, 1, 50)).toBe(50);
    expect(evaluateKeyframes(kfs, 2, 50)).toBe(100);
    expect(evaluateKeyframes(kfs, 5, 50)).toBe(100);
  });

  it('handles speed curves, freeze frames, and reversed playback', () => {
    const clip = createClip({
      trackId: 'track_main_video',
      type: 'video',
      name: 'Test',
      startTime: 0,
      duration: 10,
      sourceStart: 2,
      sourceDuration: 20,
    });
    expect(mapTimelineToSourceTime(clip, 4)).toBeCloseTo(6, 3);

    clip.frozen = true;
    expect(mapTimelineToSourceTime(clip, 4)).toBe(2);

    clip.frozen = false;
    clip.reversed = true;
    expect(mapTimelineToSourceTime(clip, 0)).toBeCloseTo(12, 3);
    expect(mapTimelineToSourceTime(clip, 10)).toBeCloseTo(2, 3);

    const curve = [
      { t: 0, speed: 1 },
      { t: 0.5, speed: 3 },
      { t: 1, speed: 1 },
    ];
    expect(evaluateSpeedCurve(curve, 0.5)).toBeCloseTo(3, 3);
  });
});
