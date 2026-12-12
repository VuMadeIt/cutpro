'use client';

export interface BuiltInAudioPreset {
  id: string;
  name: string;
  category: 'Music' | 'SFX';
  pack: 'trahan' | 'general';
  description?: string;
  duration: number;
  bpm?: number;
  accent: string;
}

export const BUILT_IN_AUDIO_PRESETS: BuiltInAudioPreset[] = [
  // Ryan Trahan Signature SFX Pack
  {
    id: 'sfx-trahan-pop',
    name: 'Trahan Soft Pop',
    category: 'SFX',
    pack: 'trahan',
    description: 'Warm wooden pop for captions & callouts',
    duration: 0.35,
    accent: '#fbbf24',
  },
  {
    id: 'sfx-trahan-coin',
    name: 'Penny Clink',
    category: 'SFX',
    pack: 'trahan',
    description: 'Bright metallic coin clink for budget counters',
    duration: 0.75,
    accent: '#f59e0b',
  },
  {
    id: 'sfx-trahan-whoosh',
    name: 'Vlog Whip Whoosh',
    category: 'SFX',
    pack: 'trahan',
    description: 'Crisp airy swipe for fast jump cuts & maps',
    duration: 0.55,
    accent: '#38bdf8',
  },
  {
    id: 'sfx-trahan-vineboom',
    name: 'Deadpan Boom',
    category: 'SFX',
    pack: 'trahan',
    description: 'Comedic punch-in thud for deadpan zooms',
    duration: 1.25,
    accent: '#f43f5e',
  },
  {
    id: 'sfx-trahan-scratch',
    name: 'Record Scratch Freeze',
    category: 'SFX',
    pack: 'trahan',
    description: 'Vinyl pitch-drop freeze frame gag',
    duration: 0.65,
    accent: '#a855f7',
  },
  {
    id: 'sfx-trahan-ding',
    name: 'Challenge Ding',
    category: 'SFX',
    pack: 'trahan',
    description: 'Two-note marimba chime for milestones',
    duration: 0.85,
    accent: '#22c55e',
  },
  {
    id: 'sfx-trahan-camera',
    name: 'Polaroid Shutter',
    category: 'SFX',
    pack: 'trahan',
    description: 'Mechanical click for photo & receipt overlays',
    duration: 0.32,
    accent: '#e2e8f0',
  },
  {
    id: 'sfx-trahan-sparkle',
    name: 'Wholesome Sparkle',
    category: 'SFX',
    pack: 'trahan',
    description: 'Ascending bell chime for feel-good moments',
    duration: 1.2,
    accent: '#fcd34d',
  },

  // Ryan Trahan Signature Music Beds
  {
    id: 'music-trahan-marimba',
    name: 'Penny Series Marimba',
    category: 'Music',
    pack: 'trahan',
    description: 'Quirky marimba + pizzicato travel bed',
    duration: 16,
    bpm: 118,
    accent: '#fbbf24',
  },
  {
    id: 'music-trahan-ukulele',
    name: 'Sunny Roadtrip Ukulele',
    category: 'Music',
    pack: 'trahan',
    description: 'Upbeat acoustic strum for sunny montages',
    duration: 16,
    bpm: 108,
    accent: '#34d399',
  },
  {
    id: 'music-trahan-sneaky',
    name: 'Sneaky Mission Pizzicato',
    category: 'Music',
    pack: 'trahan',
    description: 'Comedic tiptoe strings for challenge schemes',
    duration: 14,
    bpm: 124,
    accent: '#c084fc',
  },
  {
    id: 'music-trahan-wholesome',
    name: 'Warm Hotel Piano',
    category: 'Music',
    pack: 'trahan',
    description: 'Gentle Rhodes/piano for late-night reflections',
    duration: 18,
    bpm: 78,
    accent: '#60a5fa',
  },
  {
    id: 'music-trahan-chase',
    name: 'Sprint Montage Groove',
    category: 'Music',
    pack: 'trahan',
    description: 'Energetic funky groove for catching the bus',
    duration: 14,
    bpm: 136,
    accent: '#fb7185',
  },

  // General Studio SFX & Music
  { id: 'sfx-whoosh', name: 'Cinematic Whoosh', category: 'SFX', pack: 'general', duration: 1.1, accent: '#00e5ff' },
  { id: 'sfx-boom', name: 'Sub Bass Impact', category: 'SFX', pack: 'general', duration: 1.6, accent: '#f43f5e' },
  { id: 'sfx-pop', name: 'Bubble Pop UI', category: 'SFX', pack: 'general', duration: 0.4, accent: '#22c55e' },
  { id: 'sfx-riser', name: 'Tension Riser', category: 'SFX', pack: 'general', duration: 3.0, accent: '#a855f7' },
  { id: 'sfx-glitch', name: 'Cyber Glitch Zap', category: 'SFX', pack: 'general', duration: 0.8, accent: '#f59e0b' },
  { id: 'sfx-ding', name: 'Notification Ding', category: 'SFX', pack: 'general', duration: 0.9, accent: '#38bdf8' },
  { id: 'music-lofi', name: 'Midnight Lo-Fi Study', category: 'Music', pack: 'general', duration: 16, bpm: 84, accent: '#6366f1' },
  { id: 'music-synth', name: 'Neon Synthwave Drive', category: 'Music', pack: 'general', duration: 16, bpm: 112, accent: '#ec4899' },
  { id: 'music-podcast', name: 'Warm Podcast Bed', category: 'Music', pack: 'general', duration: 20, bpm: 92, accent: '#14b8a6' },
  { id: 'music-hype', name: 'Viral Shorts Trap Beat', category: 'Music', pack: 'general', duration: 14, bpm: 132, accent: '#f97316' },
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

    if (preset.id === 'sfx-trahan-pop') {
      const env = Math.exp(-t * 18);
      const freq = 420 + 520 * Math.exp(-t * 25);
      v = (Math.sin(2 * Math.PI * freq * t) * 0.8 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.2) * env;
    } else if (preset.id === 'sfx-trahan-coin') {
      const env = Math.exp(-t * 6.5);
      const ping1 = Math.sin(2 * Math.PI * 2093 * t) * 0.45;
      const ping2 = Math.sin(2 * Math.PI * 3136 * t) * 0.35 * (t > 0.04 ? 1 : 0.2);
      const shimmer = Math.sin(2 * Math.PI * 4186 * t) * 0.2 * Math.exp(-t * 10);
      v = (ping1 + ping2 + shimmer) * env;
    } else if (preset.id === 'sfx-trahan-whoosh') {
      const env = Math.sin(norm * Math.PI) * Math.pow(1 - Math.abs(norm - 0.45), 1.4);
      const noise = Math.random() * 2 - 1;
      const air = Math.sin(2 * Math.PI * (240 + 780 * env) * t);
      v = (noise * 0.42 + air * 0.28) * env * 0.9;
    } else if (preset.id === 'sfx-trahan-vineboom') {
      const env = Math.exp(-t * 3.1);
      const freq = 115 * Math.exp(-t * 5.2) + 38;
      const punch = Math.tanh(Math.sin(2 * Math.PI * freq * t) * 2.2) * 0.88;
      const sub = Math.sin(2 * Math.PI * 46 * t) * 0.25;
      v = (punch + sub) * env;
    } else if (preset.id === 'sfx-trahan-scratch') {
      const env = Math.sin(norm * Math.PI);
      const freq = 980 * Math.pow(1 - norm, 1.8) + 90;
      const grit = Math.sin(2 * Math.PI * freq * t) * 0.55 + (Math.random() * 2 - 1) * 0.22;
      v = Math.tanh(grit * 1.8) * env * 0.85;
    } else if (preset.id === 'sfx-trahan-ding') {
      const note1 = Math.sin(2 * Math.PI * 783.99 * t) * Math.exp(-t * 8) * 0.55;
      const t2 = Math.max(0, t - 0.14);
      const note2 = t > 0.14 ? Math.sin(2 * Math.PI * 1046.5 * t2) * Math.exp(-t2 * 5.2) * 0.65 : 0;
      v = note1 + note2;
    } else if (preset.id === 'sfx-trahan-camera') {
      const click1 = t < 0.04 ? (Math.random() * 2 - 1) * Math.exp(-t * 95) * 0.9 : 0;
      const t2 = Math.max(0, t - 0.09);
      const click2 = t >= 0.09 && t < 0.16 ? (Math.random() * 2 - 1) * Math.exp(-t2 * 80) * 0.7 : 0;
      v = click1 + click2;
    } else if (preset.id === 'sfx-trahan-sparkle') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      let sum = 0;
      for (let n = 0; n < notes.length; n++) {
        const nt = t - n * 0.11;
        if (nt > 0) {
          sum += Math.sin(2 * Math.PI * notes[n] * nt) * Math.exp(-nt * 6.5) * 0.28;
        }
      }
      v = sum;
    } else if (preset.id === 'sfx-whoosh') {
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
    } else if (preset.id === 'music-trahan-marimba') {
      const bpm = preset.bpm ?? 118;
      const eighth = 60 / bpm / 2;
      const step = Math.floor(t / eighth);
      const stepT = t % eighth;
      const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 783.99];
      const f = melody[step % melody.length];
      const marimba =
        (Math.sin(2 * Math.PI * f * stepT) * 0.45 + Math.sin(2 * Math.PI * f * 4 * stepT) * 0.08) *
        Math.exp(-stepT * 14);
      const bassStep = Math.floor(t / (eighth * 4)) % 4;
      const bassNotes = [130.81, 146.83, 164.81, 196.0];
      const bass = Math.sin(2 * Math.PI * bassNotes[bassStep] * t) * 0.22;
      const shaker = (Math.random() * 2 - 1) * Math.exp(-stepT * 38) * 0.07;
      const fadeOut = norm > 0.92 ? (1 - norm) / 0.08 : 1;
      v = (marimba + bass + shaker) * fadeOut;
    } else if (preset.id === 'music-trahan-ukulele') {
      const bpm = preset.bpm ?? 108;
      const beatSec = 60 / bpm;
      const beatT = t % beatSec;
      const bar = Math.floor(t / (beatSec * 4)) % 4;
      const chords = [
        [261.63, 329.63, 392.0], // C
        [196.0, 246.94, 392.0], // G
        [220.0, 261.63, 329.63], // Am
        [174.61, 220.0, 261.63], // F
      ];
      const chord = chords[bar];
      const strumEnv = Math.exp(-beatT * 7.5);
      const strum =
        (Math.sin(2 * Math.PI * chord[0] * t) +
          Math.sin(2 * Math.PI * chord[1] * t) +
          Math.sin(2 * Math.PI * chord[2] * t)) *
        0.18 *
        strumEnv;
      const clap = Math.floor(t / beatSec) % 2 === 1 ? (Math.random() * 2 - 1) * Math.exp(-beatT * 28) * 0.14 : 0;
      const fadeOut = norm > 0.92 ? (1 - norm) / 0.08 : 1;
      v = (strum + clap) * fadeOut;
    } else if (preset.id === 'music-trahan-sneaky') {
      const bpm = preset.bpm ?? 124;
      const eighth = 60 / bpm / 2;
      const step = Math.floor(t / eighth);
      const stepT = t % eighth;
      const notes = [196, 207.65, 220, 246.94, 220, 207.65, 196, 164.81];
      const f = notes[step % notes.length];
      const pizz = Math.sin(2 * Math.PI * f * stepT) * Math.exp(-stepT * 22) * 0.55;
      const woodblock = step % 2 === 0 ? Math.sin(2 * Math.PI * 840 * stepT) * Math.exp(-stepT * 42) * 0.18 : 0;
      const fadeOut = norm > 0.92 ? (1 - norm) / 0.08 : 1;
      v = (pizz + woodblock) * fadeOut;
    } else if (preset.id === 'music-trahan-wholesome') {
      const bpm = preset.bpm ?? 78;
      const beatSec = 60 / bpm;
      const bar = Math.floor(t / (beatSec * 4)) % 4;
      const beatT = t % (beatSec * 2);
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G6
      ];
      const c = chords[bar];
      const env = Math.exp(-beatT * 1.8) * (1 - Math.exp(-beatT * 30));
      const rhodes =
        (Math.sin(2 * Math.PI * c[0] * t) +
          Math.sin(2 * Math.PI * c[1] * t) +
          Math.sin(2 * Math.PI * c[2] * t) +
          Math.sin(2 * Math.PI * c[3] * t) * 0.6) *
        0.15 *
        env;
      const fadeOut = norm > 0.9 ? (1 - norm) / 0.1 : 1;
      v = rhodes * fadeOut;
    } else {
      // Procedural royalty-free music bed
      const bpm = preset.bpm ?? 96;
      const beatSec = 60 / bpm;
      const beatPos = (t % beatSec) / beatSec;
      const barIndex = Math.floor(t / (beatSec * 4)) % 4;
      const roots = preset.id === 'music-synth' ? [110, 87.3, 98, 82.4] : [130.8, 110, 98, 116.5];
      const root = roots[barIndex];

      const kick =
        Math.sin(2 * Math.PI * (55 + 90 * Math.exp(-beatPos * 18)) * beatPos) *
        Math.exp(-beatPos * 10) *
        0.48;
      const chord =
        (Math.sin(2 * Math.PI * root * t) +
          Math.sin(2 * Math.PI * root * 1.25 * t) +
          Math.sin(2 * Math.PI * root * 1.5 * t)) *
        0.13;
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
