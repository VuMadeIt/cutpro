import { describe, expect, it } from 'vitest';
import { resolveExportDimensions } from './exporter';

describe('exporter', () => {
  it('resolves even export dimensions for 16:9, 9:16, and 1:1 across 720p-4K', () => {
    expect(resolveExportDimensions('1080p', 1920, 1080)).toEqual({ width: 1920, height: 1080 });
    expect(resolveExportDimensions('4k', 1920, 1080)).toEqual({ width: 3840, height: 2160 });
    expect(resolveExportDimensions('1080p', 1080, 1920)).toEqual({ width: 1080, height: 1920 });
    expect(resolveExportDimensions('720p', 1080, 1080)).toEqual({ width: 720, height: 720 });

    // Odd aspect ratio still produces even H.264-compatible dimensions
    const odd = resolveExportDimensions('720p', 1001, 777);
    expect(odd.width % 2).toBe(0);
    expect(odd.height % 2).toBe(0);
  });
});
