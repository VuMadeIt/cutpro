import { describe, expect, it } from 'vitest';
import { BUILT_IN_AUDIO_PRESETS, synthesizeAudioPresetWav } from './audioSynth';

describe('audioSynth', () => {
  it('synthesizes valid WAV blobs and normalized waveforms for every built-in preset', async () => {
    for (const preset of BUILT_IN_AUDIO_PRESETS) {
      const { blob, waveform, duration } = synthesizeAudioPresetWav(preset.id);
      expect(blob.type).toBe('audio/wav');
      expect(blob.size).toBeGreaterThan(44);
      expect(duration).toBe(preset.duration);
      expect(waveform.length).toBe(120);
      expect(Math.max(...waveform)).toBeLessThanOrEqual(1);
      expect(Math.min(...waveform)).toBeGreaterThanOrEqual(0.08);
    }
  });
});
