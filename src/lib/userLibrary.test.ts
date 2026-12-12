import { describe, expect, it } from 'vitest';
import { createDefaultTextData } from './defaults';
import { extractCaptionStylePayload, parseTagsInput } from './userLibrary';

describe('userLibrary helpers', () => {
  it('parses, trims, deduplicates, and strips hashes from tags', () => {
    expect(parseTagsInput(' #Trahan, vlog,  SFX , trahan, , #pop ')).toEqual([
      'trahan',
      'vlog',
      'sfx',
      'pop',
    ]);
  });

  it('extracts a clean reusable caption style payload from Trahan presets', () => {
    const td = createDefaultTextData('Day 1 with 1 penny', 'trahan-vlog');
    const payload = extractCaptionStylePayload(td);
    expect(payload.highlightColor).toBe('#fde047');
    expect(payload.animation).toBe('hormozi');
    expect(payload.fontWeight).toBe(800);
  });
});
