import { describe, expect, it } from 'vitest';
import {
  formatFileSize,
  formatShortTime,
  formatSrtTime,
  formatTimecode,
  getRulerInterval,
} from '@/lib/timecode';

describe('timecode utilities (including 10hr+ footage)', () => {
  it('formats frame-accurate timecodes up to 10+ hours', () => {
    expect(formatTimecode(0, 30)).toBe('00:00:00:00');
    expect(formatTimecode(65.5, 30)).toBe('00:01:05:15');
    // 10 hours, 15 minutes, 30 seconds, 12 frames at 30fps
    const tenHours = 10 * 3600 + 15 * 60 + 30 + 12 / 30;
    expect(formatTimecode(tenHours, 30)).toBe('10:15:30:12');
  });

  it('formats short times with hours when >= 1 hour', () => {
    expect(formatShortTime(95)).toBe('01:35');
    expect(formatShortTime(36000)).toBe('10:00:00');
  });

  it('formats SRT timestamps accurately', () => {
    expect(formatSrtTime(3661.25)).toBe('01:01:01,250');
  });

  it('selects clean ruler intervals from frame zoom to 10-hour overview', () => {
    expect(getRulerInterval(200)).toBe(0.5);
    expect(getRulerInterval(60)).toBe(2);
    expect(getRulerInterval(0.05)).toBe(1800);
    expect(getRulerInterval(0.02)).toBe(7200);
  });

  it('formats large multi-gigabyte file sizes', () => {
    expect(formatFileSize(1024 * 1024 * 1024 * 24.5)).toBe('24.5 GB');
  });
});
