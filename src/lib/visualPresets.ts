import type {
  ClipStickerData,
  TransitionType,
  VideoEffectType,
} from '@/types/editor';

export interface LutPreset {
  id: string;
  name: string;
  category: 'Cinema' | 'Film' | 'Social' | 'Moody' | 'Retro';
  swatch: string;
  cssFilter: string;
  tintColor?: string;
  tintOpacity?: number;
  tintBlend?: GlobalCompositeOperation;
}

export const LUT_PRESETS: LutPreset[] = [
  {
    id: 'teal-orange',
    name: 'Teal & Orange',
    category: 'Cinema',
    swatch: 'linear-gradient(135deg, #0d9488, #f97316)',
    cssFilter: 'contrast(1.12) saturate(1.22)',
    tintColor: '#f97316',
    tintOpacity: 0.12,
    tintBlend: 'soft-light',
  },
  {
    id: 'cyber-teal',
    name: 'Cyber Teal',
    category: 'Cinema',
    swatch: 'linear-gradient(135deg, #06b6d4, #6366f1)',
    cssFilter: 'contrast(1.18) saturate(1.3) hue-rotate(-8deg)',
    tintColor: '#00e5ff',
    tintOpacity: 0.14,
    tintBlend: 'screen',
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    category: 'Social',
    swatch: 'linear-gradient(135deg, #f59e0b, #ef4444)',
    cssFilter: 'brightness(1.06) contrast(1.08) saturate(1.25) sepia(0.18)',
    tintColor: '#fbbf24',
    tintOpacity: 0.16,
    tintBlend: 'soft-light',
  },
  {
    id: 'kodak-portra',
    name: 'Kodak Portra',
    category: 'Film',
    swatch: 'linear-gradient(135deg, #fcd34d, #f472b6)',
    cssFilter: 'brightness(1.05) contrast(0.95) saturate(1.1) sepia(0.12)',
    tintColor: '#fde68a',
    tintOpacity: 0.1,
    tintBlend: 'overlay',
  },
  {
    id: 'fuji-velvia',
    name: 'Fuji Velvia',
    category: 'Film',
    swatch: 'linear-gradient(135deg, #10b981, #3b82f6)',
    cssFilter: 'contrast(1.16) saturate(1.42)',
  },
  {
    id: 'kodak-2383',
    name: 'Kodak 2383 Print',
    category: 'Cinema',
    swatch: 'linear-gradient(135deg, #1e3a8a, #d97706)',
    cssFilter: 'contrast(1.22) saturate(1.15) sepia(0.1)',
    tintColor: '#1d4ed8',
    tintOpacity: 0.1,
    tintBlend: 'exclusion',
  },
  {
    id: 'noir-bw',
    name: 'Noir B&W',
    category: 'Moody',
    swatch: 'linear-gradient(135deg, #111827, #e5e7eb)',
    cssFilter: 'grayscale(1) contrast(1.35) brightness(0.96)',
  },
  {
    id: 'matte-film',
    name: 'Matte Film',
    category: 'Film',
    swatch: 'linear-gradient(135deg, #475569, #94a3b8)',
    cssFilter: 'contrast(0.88) brightness(1.08) saturate(0.82)',
    tintColor: '#334155',
    tintOpacity: 0.16,
    tintBlend: 'lighten',
  },
  {
    id: 'moody-dark',
    name: 'Moody Dark',
    category: 'Moody',
    swatch: 'linear-gradient(135deg, #09090b, #312e81)',
    cssFilter: 'brightness(0.86) contrast(1.26) saturate(0.85)',
    tintColor: '#1e1b4b',
    tintOpacity: 0.18,
    tintBlend: 'multiply',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk 2099',
    category: 'Social',
    swatch: 'linear-gradient(135deg, #ec4899, #06b6d4)',
    cssFilter: 'contrast(1.24) saturate(1.5) hue-rotate(15deg)',
    tintColor: '#ec4899',
    tintOpacity: 0.14,
    tintBlend: 'screen',
  },
  {
    id: 'warm-vintage',
    name: 'Warm Vintage',
    category: 'Retro',
    swatch: 'linear-gradient(135deg, #92400e, #fde68a)',
    cssFilter: 'sepia(0.38) contrast(1.05) brightness(0.98)',
  },
  {
    id: 'arctic-blue',
    name: 'Arctic Ice',
    category: 'Moody',
    swatch: 'linear-gradient(135deg, #0ea5e9, #e0f2fe)',
    cssFilter: 'brightness(1.04) contrast(1.1) saturate(0.9) hue-rotate(-14deg)',
    tintColor: '#38bdf8',
    tintOpacity: 0.14,
    tintBlend: 'soft-light',
  },
  {
    id: 'pastel-dream',
    name: 'Pastel Dream',
    category: 'Social',
    swatch: 'linear-gradient(135deg, #f9a8d4, #a5f3fc)',
    cssFilter: 'brightness(1.1) contrast(0.9) saturate(1.15)',
    tintColor: '#f472b6',
    tintOpacity: 0.12,
    tintBlend: 'screen',
  },
  {
    id: 'emerald-cinema',
    name: 'Matrix Emerald',
    category: 'Cinema',
    swatch: 'linear-gradient(135deg, #064e3b, #10b981)',
    cssFilter: 'contrast(1.2) saturate(0.95) hue-rotate(30deg)',
    tintColor: '#10b981',
    tintOpacity: 0.12,
    tintBlend: 'soft-light',
  },
  {
    id: 'bleach-bypass',
    name: 'Bleach Bypass',
    category: 'Cinema',
    swatch: 'linear-gradient(135deg, #27272a, #a1a1aa)',
    cssFilter: 'contrast(1.4) saturate(0.45) brightness(0.95)',
  },
  {
    id: 'sunset-glow',
    name: 'Sunset Glow',
    category: 'Social',
    swatch: 'linear-gradient(135deg, #f43f5e, #fb923c)',
    cssFilter: 'brightness(1.06) saturate(1.32)',
    tintColor: '#fb7185',
    tintOpacity: 0.16,
    tintBlend: 'soft-light',
  },
  {
    id: 'studio-crisp',
    name: 'Studio Crisp',
    category: 'Social',
    swatch: 'linear-gradient(135deg, #e2e8f0, #38bdf8)',
    cssFilter: 'brightness(1.04) contrast(1.12) saturate(1.08)',
  },
  {
    id: 'vhs-1994',
    name: 'VHS 1994',
    category: 'Retro',
    swatch: 'linear-gradient(135deg, #7c3aed, #f59e0b)',
    cssFilter: 'contrast(1.1) saturate(1.28) sepia(0.24) hue-rotate(-10deg)',
  },
  {
    id: 'sepia-nostalgia',
    name: 'Sepia Nostalgia',
    category: 'Retro',
    swatch: 'linear-gradient(135deg, #78350f, #d6d3d1)',
    cssFilter: 'sepia(0.75) contrast(1.06)',
  },
  {
    id: 'neon-night',
    name: 'Neon Night',
    category: 'Moody',
    swatch: 'linear-gradient(135deg, #4c1d95, #22d3ee)',
    cssFilter: 'brightness(0.92) contrast(1.3) saturate(1.45)',
    tintColor: '#8b5cf6',
    tintOpacity: 0.16,
    tintBlend: 'screen',
  },
];

export interface EffectCatalogItem {
  type: VideoEffectType;
  name: string;
  category: 'Trending' | 'Retro' | 'Lens' | 'Distort' | 'Color';
  accent: string;
}

export const VIDEO_EFFECTS_CATALOG: EffectCatalogItem[] = [
  { type: 'glitch', name: 'RGB Glitch', category: 'Trending', accent: '#f43f5e' },
  { type: 'vhs', name: 'VHS Tape', category: 'Retro', accent: '#a855f7' },
  { type: 'chromatic', name: 'Chromatic Split', category: 'Trending', accent: '#00e5ff' },
  { type: 'shake', name: 'Camera Shake', category: 'Trending', accent: '#f59e0b' },
  { type: 'zoom-pulse', name: 'Beat Zoom Pulse', category: 'Trending', accent: '#22c55e' },
  { type: 'light-leak', name: 'Warm Light Leak', category: 'Lens', accent: '#fb923c' },
  { type: 'film-burn', name: 'Film Burn', category: 'Retro', accent: '#ef4444' },
  { type: 'bloom', name: 'Dreamy Bloom', category: 'Lens', accent: '#e879f9' },
  { type: 'blur', name: 'Gaussian Blur', category: 'Lens', accent: '#38bdf8' },
  { type: 'radial-blur', name: 'Radial Zoom Blur', category: 'Lens', accent: '#60a5fa' },
  { type: 'motion-blur', name: 'Motion Blur', category: 'Lens', accent: '#94a3b8' },
  { type: 'crt-scanlines', name: 'CRT Scanlines', category: 'Retro', accent: '#4ade80' },
  { type: 'pixelate', name: 'Mosaic Pixelate', category: 'Distort', accent: '#facc15' },
  { type: 'halftone', name: 'Comic Halftone', category: 'Retro', accent: '#fb7185' },
  { type: 'mirror', name: 'Mirror Twin', category: 'Distort', accent: '#2dd4bf' },
  { type: 'split-screen', name: '4-Grid Split', category: 'Distort', accent: '#818cf8' },
  { type: 'edge-glow', name: 'Neon Edge Glow', category: 'Color', accent: '#00e5ff' },
  { type: 'sketch', name: 'Pencil Sketch', category: 'Color', accent: '#d4d4d8' },
  { type: 'thermal', name: 'Thermal Vision', category: 'Color', accent: '#f97316' },
  { type: 'night-vision', name: 'Night Vision', category: 'Color', accent: '#22c55e' },
];

export interface TransitionCatalogItem {
  type: TransitionType;
  name: string;
  category: 'Basic' | 'Camera' | 'MG' | 'Glitch' | 'Light';
  defaultDuration: number;
}

export const TRANSITIONS_CATALOG: TransitionCatalogItem[] = [
  { type: 'cross-dissolve', name: 'Cross Dissolve', category: 'Basic', defaultDuration: 0.6 },
  { type: 'dip-black', name: 'Dip to Black', category: 'Basic', defaultDuration: 0.5 },
  { type: 'dip-white', name: 'Dip to White', category: 'Light', defaultDuration: 0.4 },
  { type: 'whip-pan', name: 'Whip Pan', category: 'Camera', defaultDuration: 0.35 },
  { type: 'zoom-in', name: 'Zoom In', category: 'Camera', defaultDuration: 0.45 },
  { type: 'zoom-out', name: 'Zoom Out', category: 'Camera', defaultDuration: 0.45 },
  { type: 'spin', name: '360 Spin', category: 'Camera', defaultDuration: 0.45 },
  { type: 'slide-left', name: 'Slide Left', category: 'MG', defaultDuration: 0.45 },
  { type: 'slide-right', name: 'Slide Right', category: 'MG', defaultDuration: 0.45 },
  { type: 'slide-up', name: 'Slide Up', category: 'MG', defaultDuration: 0.45 },
  { type: 'slide-down', name: 'Slide Down', category: 'MG', defaultDuration: 0.45 },
  { type: 'glitch-cut', name: 'Glitch Cut', category: 'Glitch', defaultDuration: 0.35 },
  { type: 'flash', name: 'Camera Flash', category: 'Light', defaultDuration: 0.3 },
  { type: 'blur-dissolve', name: 'Blur Dissolve', category: 'Light', defaultDuration: 0.5 },
  { type: 'wipe-left', name: 'Linear Wipe', category: 'MG', defaultDuration: 0.5 },
  { type: 'iris-circle', name: 'Iris Circle', category: 'MG', defaultDuration: 0.55 },
];

export const STICKER_PRESETS: ClipStickerData[] = [
  {
    stickerId: 'sub-pill',
    label: 'Subscribe CTA',
    kind: 'subscribe',
    primaryColor: '#ef4444',
    secondaryColor: '#ffffff',
    text: 'SUBSCRIBE',
  },
  {
    stickerId: 'lower-third-pro',
    label: 'Creator Lower Third',
    kind: 'lower-third',
    primaryColor: '#00e5ff',
    secondaryColor: '#111116',
    text: 'LUCAS VU • CREATOR',
  },
  {
    stickerId: 'callout-box',
    label: 'Pro Tip Callout',
    kind: 'callout',
    primaryColor: '#8b5cf6',
    secondaryColor: '#ffffff',
    text: 'PRO TIP',
  },
  {
    stickerId: 'arrow-neon',
    label: 'Neon Arrow',
    kind: 'arrow',
    primaryColor: '#fde047',
    secondaryColor: '#000000',
  },
  {
    stickerId: 'badge-fire',
    label: 'Viral Fire Badge',
    kind: 'badge',
    primaryColor: '#f97316',
    secondaryColor: '#fde047',
    text: 'HOT',
  },
  {
    stickerId: 'badge-live',
    label: 'LIVE Indicator',
    kind: 'badge',
    primaryColor: '#ef4444',
    secondaryColor: '#ffffff',
    text: 'LIVE',
  },
  {
    stickerId: 'shape-ring',
    label: 'Focus Ring',
    kind: 'shape',
    primaryColor: '#00e5ff',
    secondaryColor: '#00e5ff',
  },
  {
    stickerId: 'badge-100',
    label: '100% Verified',
    kind: 'badge',
    primaryColor: '#22c55e',
    secondaryColor: '#ffffff',
    text: '100%',
  },
];
