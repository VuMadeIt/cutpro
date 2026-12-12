'use client';

export interface BuiltInAudioPreset {
  id: string;
  name: string;
  category: 'Music' | 'SFX';
  duration: number;
  bpm?: number;
  accent: string;
}

export const BUILT_IN_AUDIO_PRESETS: BuiltInAudioPreset[] = [
  { id: 'sfx-whoosh', name: 'Cinematic Whoosh', category: 'SFX', duration: 1.1, accent: '#00e5ff' },
  { id: 'sfx-boom', name: 'Sub Bass Impact', category: 'SFX', duration: 1.6, accent: '#f43f5e' },
  { id: 'sfx-pop', name: 'Bubble Pop UI', category: 'SFX', duration: 0.4, accent: '#22c55e' },
  { id: 'sfx-riser', name: 'Tension Riser', category: 'SFX', duration: 3.0, accent: '#a855f7' },
  { id: 'sfx-glitch', name: 'Cyber Glitch Zap', category: 'SFX', duration: 0.8, accent: '#f59e0b' },
  { id: 'sfx-ding', name: 'Notification Ding', category: 'SFX', duration: 0.9, accent: '#38bdf8' },
  { id: 'music-lofi', name: 'Midnight Lo-Fi Study', category: 'Music', duration: 16, bpm: 84, accent: '#6366f1' },
  { id: 'music-synth', name: 'Neon Synthwave Drive', category: 'Music', duration: 16, bpm: 112, accent: '#ec4899' },
  { id: 'music-podcast', name: 'Warm Podcast Bed', category: 'Music', duration: 20, bpm: 92, accent: '#14b8a6' },
  { id: 'music-hype', name: 'Viral Shorts Trap Beat', category: 'Music', duration: 14, bpm: 132, accent: '#f97316' },
];

function encodeWavFromFloat32(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function synthesizeAudioPresetWav(presetId: string): {
  blob: Blob;
  waveform: number[];
  duration: number;
} {
  const preset = BUILT_IN_AUDIO_PRESETS.find((p) => p.id === presetId) ?? BUILT_IN_AUDIO_PRESETS[0];
  const sampleRate = 22050;
  const totalSamples = Math.floor(preset.duration * sampleRate);
  const data = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const norm = i / totalSamples;
    let v = 0;

    if (preset.id === 'sfx-whoosh') {
      const env = Math.sin(norm * Math.PI);
      const noise = Math.random() * 2 - 1;
      const sweep = Math.sin(2 * Math.PI * (140 + 480 * env) * t);
      v = (noise * 0.45 + sweep * 0.35) * env * 0.85;
    } else if (preset.id === 'sfx-boom') {
      const env = Math.exp(-t * 2.8);
      const freq = 95 * Math.exp(-t * 3.5) + 34;
      v = Math.sin(2 * Math.PI * freq * t) * env * 0.95;
    } else if (preset.id === 'sfx-pop') {
      const env = Math.exp(-t * 14);
      const freq = 320 + 680 * norm;
      v = Math.sin(2 * Math.PI * freq * t) * env * 0.85;
    } else if (preset.id === 'sfx-riser') {
      const env = norm * norm;
      const freq = 110 + norm * norm * 1400;
      v = (Math.sin(2 * Math.PI * freq * t) * 0.5 + (Math.random() * 2 - 1) * 0.25) * env;
    } else if (preset.id === 'sfx-glitch') {
      const gate = Math.sin(t * 90) > 0 ? 1 : 0.15;
      const freq = 220 + ((Math.floor(t * 28) * 193) % 900);
      v = Math.sign(Math.sin(2 * Math.PI * freq * t)) * 0.45 * gate * (1 - norm);
    } else if (preset.id === 'sfx-ding') {
      const env = Math.exp(-t * 4.2);
      v =
        (Math.sin(2 * Math.PI * 1046.5 * t) * 0.6 + Math.sin(2 * Math.PI * 1567.98 * t) * 0.35) *
        env;
    } else {
      // Procedural royalty-free music bed
      const bpm = preset.bpm ?? 96;
      const beatSec = 60 / bpm;
      const beatPos = (t % beatSec) / beatSec;
      const barIndex = Math.floor(t / (beatSec * 4)) % 4;
      const roots = preset.id === 'music-synth' ? [110, 87.3, 98, 82.4] : [130.8, 110, 98, 116.5];
      const root = roots[barIndex];

      // Kick on beats
      const kick = Math.sin(2 * Math.PI * (55 + 90 * Math.exp(-beatPos * 18)) * beatPos) *
        Math.exp(-beatPos * 10) *
        0.48;
      // Warm chord pad
      const chord =
        (Math.sin(2 * Math.PI * root * t) +
          Math.sin(2 * Math.PI * root * 1.25 * t) +
          Math.sin(2 * Math.PI * root * 1.5 * t)) *
        0.13;
      // Hi-hat tick on eighth notes
      const hatPos = ((t * 2) % beatSec) / beatSec;
      const hat = (Math.random() * 2 - 1) * Math.exp(-hatPos * 35) * 0.12;
      const fadeOut = norm > 0.92 ? (1 - norm) / 0.08 : 1;
      v = (kick + chord + hat) * fadeOut;
    }

    data[i] = v;
  }

  // Build 120 waveform peaks
  const peaksCount = 120;
  const blockSize = Math.max(1, Math.floor(totalSamples / peaksCount));
  const waveform: number[] = [];
  for (let p = 0; p < peaksCount; p++) {
    let maxAmp = 0;
    const start = p * blockSize;
    for (let j = 0; j < blockSize && start + j < totalSamples; j += 8) {
      const a = Math.abs(data[start + j]);
      if (a > maxAmp) maxAmp = a;
    }
    waveform.push(Math.max(0.08, Math.min(1, maxAmp)));
  }

  return {
    blob: encodeWavFromFloat32(data, sampleRate),
    waveform,
    duration: preset.duration,
  };
}
