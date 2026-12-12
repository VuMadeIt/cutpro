import type {
  AspectRatioPreset,
  CaptionStylePreset,
  Clip,
  ClipAudioSettings,
  ClipAutoCutout,
  ClipChromaKey,
  ClipColorGrade,
  ClipCrop,
  ClipMask,
  ClipTextData,
  ClipTransform,
  HslColorKey,
  ProjectSettings,
  SpeedCurvePoint,
  SpeedCurvePreset,
  Track,
  TrackType,
} from '@/types/editor';

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export const ASPECT_RATIO_DIMENSIONS: Record<
  AspectRatioPreset,
  { width: number; height: number; label: string }
> = {
  '16:9': { width: 1920, height: 1080, label: '16:9 YouTube' },
  '9:16': { width: 1080, height: 1920, label: '9:16 TikTok / Reels' },
  '1:1': { width: 1080, height: 1080, label: '1:1 Square' },
  '4:5': { width: 1080, height: 1350, label: '4:5 Instagram' },
  '21:9': { width: 2560, height: 1080, label: '21:9 Cinema' },
  '4:3': { width: 1440, height: 1080, label: '4:3 Classic' },
};

export function createDefaultTransform(): ClipTransform {
  return {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    scaleLinked: true,
    rotation: 0,
    opacity: 100,
    flipH: false,
    flipV: false,
    blendMode: 'normal',
  };
}

export function createDefaultCrop(): ClipCrop {
  return { top: 0, bottom: 0, left: 0, right: 0 };
}

export function createDefaultMask(): ClipMask {
  return {
    type: 'none',
    x: 0,
    y: 0,
    width: 60,
    height: 60,
    rotation: 0,
    feather: 8,
    invert: false,
  };
}

export function createDefaultChromaKey(): ClipChromaKey {
  return {
    enabled: false,
    color: '#00ff00',
    strength: 40,
    shadow: 10,
    feather: 12,
  };
}

export function createDefaultAutoCutout(): ClipAutoCutout {
  return {
    enabled: false,
    mode: 'portrait',
    threshold: 45,
    feather: 6,
  };
}

export function createDefaultHsl(): ClipColorGrade['hsl'] {
  const keys: HslColorKey[] = [
    'red',
    'orange',
    'yellow',
    'green',
    'cyan',
    'blue',
    'purple',
    'magenta',
  ];
  return keys.reduce((acc, k) => {
    acc[k] = { hue: 0, saturation: 0, luminance: 0 };
    return acc;
  }, {} as ClipColorGrade['hsl']);
}

export function createDefaultColorGrade(): ClipColorGrade {
  return {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    highlights: 0,
    shadows: 0,
    temperature: 0,
    tint: 0,
    sharpness: 0,
    vignette: 0,
    fade: 0,
    grain: 0,
    lutId: null,
    lutIntensity: 80,
    hsl: createDefaultHsl(),
    curveMidtone: 0,
    curveShadows: 0,
    curveHighlights: 0,
  };
}

export function createDefaultAudioSettings(): ClipAudioSettings {
  return {
    volume: 100,
    muted: false,
    fadeIn: 0,
    fadeOut: 0,
    pan: 0,
    voiceEffect: 'none',
    noiseReduction: 0,
    normalizeLoudness: false,
    audioDucking: false,
    pitchSemitones: 0,
  };
}

export const CAPTION_STYLE_PRESETS: Record<
  CaptionStylePreset,
  Partial<ClipTextData> & { label: string; tag?: string }
> = {
  'trahan-vlog': {
    label: 'Trahan Vlog Pop',
    tag: 'Ryan Trahan',
    fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
    fontSize: 54,
    fontWeight: 800,
    color: '#ffffff',
    highlightColor: '#fde047',
    strokeColor: '#111116',
    strokeWidth: 6,
    shadowColor: 'rgba(0,0,0,0.72)',
    shadowBlur: 10,
    shadowX: 0,
    shadowY: 4,
    bgOpacity: 0,
    uppercase: false,
    animation: 'hormozi',
  },
  'trahan-diary': {
    label: 'Trahan Quiet Note',
    tag: 'Ryan Trahan',
    fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
    fontSize: 40,
    fontWeight: 600,
    color: '#f8fafc',
    highlightColor: '#fde047',
    strokeWidth: 0,
    shadowColor: 'rgba(0,0,0,0.55)',
    shadowBlur: 6,
    shadowY: 2,
    bgColor: '#0c0c10',
    bgOpacity: 72,
    bgRadius: 999,
    bgPadding: 14,
    uppercase: false,
    animation: 'slide-up',
  },
  'trahan-deadpan': {
    label: 'Trahan Deadpan',
    tag: 'Ryan Trahan',
    fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
    fontSize: 46,
    fontWeight: 800,
    color: '#fef08a',
    highlightColor: '#ffffff',
    strokeColor: '#000000',
    strokeWidth: 4,
    shadowColor: 'rgba(0,0,0,0.65)',
    shadowBlur: 8,
    shadowY: 3,
    bgColor: '#14141b',
    bgOpacity: 88,
    bgRadius: 12,
    bgPadding: 14,
    uppercase: false,
    animation: 'pop',
  },
  'trahan-counter': {
    label: 'Trahan Day Stamp',
    tag: 'Ryan Trahan',
    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
    fontSize: 38,
    fontWeight: 800,
    color: '#ffffff',
    highlightColor: '#fbbf24',
    strokeWidth: 0,
    shadowColor: 'rgba(0,0,0,0.5)',
    shadowBlur: 6,
    shadowY: 2,
    bgColor: '#111116',
    bgOpacity: 90,
    bgRadius: 10,
    bgPadding: 14,
    uppercase: true,
    animation: 'pop',
  },
  classic: {
    label: 'Classic Subtitle',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 44,
    fontWeight: 700,
    color: '#ffffff',
    highlightColor: '#00e5ff',
    strokeColor: '#000000',
    strokeWidth: 4,
    bgColor: '#000000',
    bgOpacity: 45,
    bgRadius: 8,
    bgPadding: 12,
    uppercase: false,
    animation: 'fade',
  },
  hormozi: {
    label: 'Hormozi Pop',
    fontFamily: 'Impact, "Arial Black", sans-serif',
    fontSize: 64,
    fontWeight: 900,
    color: '#ffffff',
    highlightColor: '#ffe600',
    strokeColor: '#000000',
    strokeWidth: 8,
    shadowColor: '#000000',
    shadowBlur: 12,
    shadowY: 6,
    bgColor: '#000000',
    bgOpacity: 0,
    uppercase: true,
    animation: 'hormozi',
  },
  'karaoke-cyan': {
    label: 'Karaoke Cyan',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 54,
    fontWeight: 800,
    color: '#e5e7eb',
    highlightColor: '#00e5ff',
    strokeColor: '#000000',
    strokeWidth: 6,
    bgColor: '#09090b',
    bgOpacity: 60,
    bgRadius: 12,
    bgPadding: 14,
    uppercase: true,
    animation: 'karaoke',
  },
  mrbeast: {
    label: 'Creator Bold',
    fontFamily: '"Arial Black", Impact, sans-serif',
    fontSize: 68,
    fontWeight: 900,
    color: '#ffffff',
    highlightColor: '#22c55e',
    strokeColor: '#000000',
    strokeWidth: 10,
    shadowColor: '#000000',
    shadowBlur: 0,
    shadowY: 8,
    bgOpacity: 0,
    uppercase: true,
    animation: 'bounce',
  },
  netflix: {
    label: 'Cinema Clean',
    fontFamily: 'Georgia, serif',
    fontSize: 42,
    fontWeight: 600,
    color: '#f8fafc',
    highlightColor: '#fbbf24',
    strokeColor: '#000000',
    strokeWidth: 2,
    shadowColor: '#000000',
    shadowBlur: 8,
    shadowY: 3,
    bgOpacity: 0,
    uppercase: false,
    animation: 'fade',
  },
  'minimal-box': {
    label: 'Minimal Pill',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 40,
    fontWeight: 600,
    color: '#ffffff',
    highlightColor: '#38bdf8',
    strokeWidth: 0,
    bgColor: '#111114',
    bgOpacity: 85,
    bgRadius: 999,
    bgPadding: 16,
    uppercase: false,
    animation: 'slide-up',
  },
  'neon-glow': {
    label: 'Neon Glow',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 56,
    fontWeight: 800,
    color: '#ffffff',
    highlightColor: '#f43f5e',
    strokeColor: '#ec4899',
    strokeWidth: 3,
    shadowColor: '#f43f5e',
    shadowBlur: 24,
    shadowY: 0,
    bgOpacity: 0,
    uppercase: true,
    animation: 'glow-pulse',
  },
  'podcast-bold': {
    label: 'Podcast Highlight',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 52,
    fontWeight: 800,
    color: '#ffffff',
    highlightColor: '#a855f7',
    strokeColor: '#000000',
    strokeWidth: 5,
    bgColor: '#000000',
    bgOpacity: 55,
    bgRadius: 10,
    bgPadding: 12,
    uppercase: false,
    animation: 'karaoke',
  },
  'ali-abdaal': {
    label: 'Clean Educator',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 46,
    fontWeight: 700,
    color: '#111827',
    highlightColor: '#2563eb',
    strokeWidth: 0,
    bgColor: '#ffffff',
    bgOpacity: 92,
    bgRadius: 12,
    bgPadding: 14,
    uppercase: false,
    animation: 'pop',
  },
  editorial: {
    label: 'Editorial Serif',
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: 48,
    fontWeight: 700,
    italic: true,
    color: '#fef3c7',
    highlightColor: '#f59e0b',
    strokeColor: '#000000',
    strokeWidth: 2,
    bgOpacity: 0,
    uppercase: false,
    animation: 'fade',
  },
  'comic-pop': {
    label: 'Comic Punch',
    fontFamily: '"Arial Black", sans-serif',
    fontSize: 60,
    fontWeight: 900,
    color: '#fde047',
    highlightColor: '#ef4444',
    strokeColor: '#000000',
    strokeWidth: 9,
    shadowColor: '#000000',
    shadowBlur: 0,
    shadowX: 5,
    shadowY: 6,
    bgOpacity: 0,
    uppercase: true,
    animation: 'pop',
  },
  'typewriter-mono': {
    label: 'Code / Typewriter',
    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
    fontSize: 40,
    fontWeight: 700,
    color: '#4ade80',
    highlightColor: '#ffffff',
    strokeWidth: 0,
    bgColor: '#09090b',
    bgOpacity: 88,
    bgRadius: 6,
    bgPadding: 12,
    uppercase: false,
    animation: 'typewriter',
  },
};

export function createDefaultTextData(
  text = 'Default Text',
  preset: CaptionStylePreset = 'classic'
): ClipTextData {
  const p = CAPTION_STYLE_PRESETS[preset];
  return {
    text,
    fontFamily: p.fontFamily ?? 'Inter, system-ui, sans-serif',
    fontSize: p.fontSize ?? 48,
    fontWeight: p.fontWeight ?? 700,
    italic: p.italic ?? false,
    underline: false,
    uppercase: p.uppercase ?? false,
    color: p.color ?? '#ffffff',
    highlightColor: p.highlightColor ?? '#00e5ff',
    strokeColor: p.strokeColor ?? '#000000',
    strokeWidth: p.strokeWidth ?? 4,
    shadowColor: p.shadowColor ?? '#000000',
    shadowBlur: p.shadowBlur ?? 6,
    shadowX: p.shadowX ?? 0,
    shadowY: p.shadowY ?? 3,
    bgColor: p.bgColor ?? '#000000',
    bgOpacity: p.bgOpacity ?? 0,
    bgRadius: p.bgRadius ?? 8,
    bgPadding: p.bgPadding ?? 10,
    letterSpacing: 0,
    lineHeight: 1.2,
    align: 'center',
    animation: p.animation ?? 'fade',
    captionStyle: preset,
  };
}

export const SPEED_CURVE_PRESETS: Record<SpeedCurvePreset, SpeedCurvePoint[]> = {
  none: [
    { t: 0, speed: 1 },
    { t: 1, speed: 1 },
  ],
  montage: [
    { t: 0, speed: 0.5 },
    { t: 0.25, speed: 2.5 },
    { t: 0.5, speed: 0.4 },
    { t: 0.75, speed: 2.8 },
    { t: 1, speed: 1 },
  ],
  hero: [
    { t: 0, speed: 2.2 },
    { t: 0.35, speed: 0.35 },
    { t: 0.65, speed: 0.35 },
    { t: 1, speed: 2.2 },
  ],
  bullet: [
    { t: 0, speed: 3.5 },
    { t: 0.3, speed: 0.25 },
    { t: 0.7, speed: 0.25 },
    { t: 1, speed: 3.5 },
  ],
  'jump-cut': [
    { t: 0, speed: 1 },
    { t: 0.2, speed: 4 },
    { t: 0.35, speed: 1 },
    { t: 0.65, speed: 4 },
    { t: 0.8, speed: 1 },
    { t: 1, speed: 1 },
  ],
  'flash-in': [
    { t: 0, speed: 4 },
    { t: 0.25, speed: 1 },
    { t: 1, speed: 1 },
  ],
  'flash-out': [
    { t: 0, speed: 1 },
    { t: 0.75, speed: 1 },
    { t: 1, speed: 4 },
  ],
  custom: [
    { t: 0, speed: 1 },
    { t: 0.33, speed: 1.5 },
    { t: 0.66, speed: 0.6 },
    { t: 1, speed: 1 },
  ],
};

export function createDefaultProjectSettings(): ProjectSettings {
  return {
    id: createId('proj'),
    name: 'Untitled Project',
    width: 1920,
    height: 1080,
    fps: 30,
    aspectRatio: '16:9',
    backgroundColor: '#000000',
    sampleRate: 48000,
    autoReframeEnabled: false,
    safeZoneOverlay: 'none',
  };
}

export function createDefaultTracks(): Track[] {
  return [
    {
      id: 'track_caption_1',
      type: 'caption',
      name: 'Captions',
      muted: false,
      hidden: false,
      locked: false,
      height: 36,
    },
    {
      id: 'track_text_1',
      type: 'text',
      name: 'Text & Titles',
      muted: false,
      hidden: false,
      locked: false,
      height: 38,
    },
    {
      id: 'track_overlay_1',
      type: 'video',
      name: 'Overlay / PiP',
      muted: false,
      hidden: false,
      locked: false,
      height: 52,
    },
    {
      id: 'track_main_video',
      type: 'video',
      name: 'Main Video',
      muted: false,
      hidden: false,
      locked: false,
      height: 62,
      isMain: true,
    },
    {
      id: 'track_audio_1',
      type: 'audio',
      name: 'Audio / Music',
      muted: false,
      hidden: false,
      locked: false,
      height: 46,
    },
    {
      id: 'track_audio_2',
      type: 'audio',
      name: 'SFX / Voiceover',
      muted: false,
      hidden: false,
      locked: false,
      height: 44,
    },
  ];
}

export function createClip(params: {
  trackId: string;
  type: TrackType;
  name: string;
  startTime: number;
  duration: number;
  assetId?: string;
  sourceStart?: number;
  sourceDuration?: number;
  textData?: ClipTextData;
  stickerData?: Clip['stickerData'];
}): Clip {
  return {
    id: createId('clip'),
    trackId: params.trackId,
    assetId: params.assetId,
    name: params.name,
    type: params.type,
    startTime: Math.max(0, params.startTime),
    duration: Math.max(0.05, params.duration),
    sourceStart: params.sourceStart ?? 0,
    sourceDuration: params.sourceDuration ?? params.duration,
    speed: 1,
    reversed: false,
    frozen: false,
    transform: createDefaultTransform(),
    crop: createDefaultCrop(),
    mask: createDefaultMask(),
    chromaKey: createDefaultChromaKey(),
    autoCutout: createDefaultAutoCutout(),
    colorGrade: createDefaultColorGrade(),
    effects: [],
    filterId: null,
    filterIntensity: 80,
    transitionIn: { type: 'none', duration: 0.5 },
    transitionOut: { type: 'none', duration: 0.5 },
    speedCurvePreset: 'none',
    speedCurvePoints: [...SPEED_CURVE_PRESETS.none],
    audio: createDefaultAudioSettings(),
    textData: params.textData,
    stickerData: params.stickerData,
    keyframes: {},
  };
}
