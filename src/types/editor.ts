export type MediaType = 'video' | 'audio' | 'image' | 'compound';

export type TrackType =
  | 'video'
  | 'audio'
  | 'text'
  | 'caption'
  | 'sticker'
  | 'effect'
  | 'adjustment';

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'soft-light'
  | 'hard-light'
  | 'difference'
  | 'exclusion';

export type MaskType =
  | 'none'
  | 'split'
  | 'filmstrip'
  | 'circle'
  | 'rectangle'
  | 'heart'
  | 'star';

export type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

export type KeyframeProperty =
  | 'x'
  | 'y'
  | 'scaleX'
  | 'scaleY'
  | 'rotation'
  | 'opacity'
  | 'volume'
  | 'brightness'
  | 'contrast'
  | 'saturation';

export interface Keyframe {
  id: string;
  /** Seconds relative to clip start */
  time: number;
  value: number;
  easing: EasingType;
}

export interface ClipTransform {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  scaleLinked: boolean;
  rotation: number;
  opacity: number;
  flipH: boolean;
  flipV: boolean;
  blendMode: BlendMode;
}

export interface ClipCrop {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface ClipMask {
  type: MaskType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  feather: number;
  invert: boolean;
}

export interface ClipChromaKey {
  enabled: boolean;
  color: string;
  strength: number;
  shadow: number;
  feather: number;
}

export interface ClipAutoCutout {
  enabled: boolean;
  mode: 'portrait' | 'luminance' | 'edge';
  threshold: number;
  feather: number;
}

export interface HslChannel {
  hue: number;
  saturation: number;
  luminance: number;
}

export type HslColorKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'cyan'
  | 'blue'
  | 'purple'
  | 'magenta';

export interface ClipColorGrade {
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  exposure: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  temperature: number; // -100 to 100
  tint: number; // -100 to 100
  sharpness: number; // 0 to 100
  vignette: number; // 0 to 100
  fade: number; // 0 to 100
  grain: number; // 0 to 100
  lutId: string | null;
  lutIntensity: number; // 0 to 100
  hsl: Record<HslColorKey, HslChannel>;
  curveMidtone: number; // -50 to 50 quick curve bend
  curveShadows: number; // -50 to 50
  curveHighlights: number; // -50 to 50
}

export interface ClipEffect {
  id: string;
  type: VideoEffectType;
  intensity: number; // 0 to 100
  speed: number; // 0 to 100
}

export type VideoEffectType =
  | 'glitch'
  | 'vhs'
  | 'chromatic'
  | 'shake'
  | 'blur'
  | 'radial-blur'
  | 'pixelate'
  | 'halftone'
  | 'edge-glow'
  | 'film-burn'
  | 'light-leak'
  | 'zoom-pulse'
  | 'mirror'
  | 'split-screen'
  | 'sketch'
  | 'thermal'
  | 'night-vision'
  | 'crt-scanlines'
  | 'motion-blur'
  | 'bloom';

export type TransitionType =
  | 'none'
  | 'cross-dissolve'
  | 'dip-black'
  | 'dip-white'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'zoom-in'
  | 'zoom-out'
  | 'whip-pan'
  | 'spin'
  | 'glitch-cut'
  | 'flash'
  | 'blur-dissolve'
  | 'wipe-left'
  | 'iris-circle';

export interface ClipTransition {
  type: TransitionType;
  duration: number; // seconds
}

export type SpeedCurvePreset =
  | 'none'
  | 'montage'
  | 'hero'
  | 'bullet'
  | 'jump-cut'
  | 'flash-in'
  | 'flash-out'
  | 'custom';

export interface SpeedCurvePoint {
  t: number; // normalized 0..1
  speed: number; // 0.1..10
}

export type VoiceEffectType =
  | 'none'
  | 'deep'
  | 'chipmunk'
  | 'robot'
  | 'radio'
  | 'echo'
  | 'reverb'
  | 'telephone'
  | 'lofi'
  | 'megaphone'
  | 'ethereal';

export interface ClipAudioSettings {
  volume: number; // 0 to 200 (100 = 0dB)
  muted: boolean;
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  pan: number; // -100 to 100
  voiceEffect: VoiceEffectType;
  noiseReduction: number; // 0 to 100
  normalizeLoudness: boolean;
  audioDucking: boolean;
  pitchSemitones: number; // -12 to 12
}

export type TextAnimationType =
  | 'none'
  | 'fade'
  | 'pop'
  | 'bounce'
  | 'slide-up'
  | 'slide-left'
  | 'typewriter'
  | 'karaoke'
  | 'hormozi'
  | 'wave'
  | 'glitch'
  | 'glow-pulse';

export type CaptionStylePreset =
  | 'trahan-vlog'
  | 'trahan-diary'
  | 'trahan-deadpan'
  | 'trahan-counter'
  | 'gaming-chaos'
  | 'gaming-shout'
  | 'tech-minimal'
  | 'tech-spec'
  | 'docu-bold'
  | 'docu-evidence'
  | 'classic'
  | 'hormozi'
  | 'karaoke-cyan'
  | 'mrbeast'
  | 'netflix'
  | 'minimal-box'
  | 'neon-glow'
  | 'podcast-bold'
  | 'ali-abdaal'
  | 'editorial'
  | 'comic-pop'
  | 'typewriter-mono';

export interface TimedWord {
  id: string;
  word: string;
  start: number; // absolute timeline seconds or relative to clip
  end: number;
  confidence?: number;
  isFiller?: boolean;
  deleted?: boolean;
}

export interface ClipTextData {
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  uppercase: boolean;
  color: string;
  highlightColor: string;
  strokeColor: string;
  strokeWidth: number;
  shadowColor: string;
  shadowBlur: number;
  shadowX: number;
  shadowY: number;
  bgColor: string;
  bgOpacity: number;
  bgRadius: number;
  bgPadding: number;
  letterSpacing: number;
  lineHeight: number;
  align: 'left' | 'center' | 'right';
  animation: TextAnimationType;
  captionStyle: CaptionStylePreset;
  words?: TimedWord[];
}

export interface ClipStickerData {
  stickerId: string;
  label: string;
  kind: 'emoji' | 'badge' | 'arrow' | 'shape' | 'lower-third' | 'callout' | 'subscribe';
  primaryColor: string;
  secondaryColor: string;
  text?: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  type: MediaType;
  duration: number; // seconds — supports 36000s+ (10hr+)
  width: number;
  height: number;
  fps: number;
  fileSize: number;
  mimeType: string;
  objectUrl?: string;
  thumbnailUrl?: string;
  waveformPeaks?: number[];
  /** Synthetic/procedural demo clip identifier for zero-upload testing */
  proceduralKind?: 'neon-city' | 'podcast-cam' | 'broll-ocean' | 'synth-beat' | 'sfx-whoosh' | 'sfx-boom' | 'sfx-pop' | 'sfx-riser' | 'sfx-glitch' | 'sfx-chime';
  hasFileHandle?: boolean;
  createdAt: number;
}

export interface Track {
  id: string;
  type: TrackType;
  name: string;
  muted: boolean;
  hidden: boolean;
  locked: boolean;
  height: number;
  isMain?: boolean;
}

export interface Clip {
  id: string;
  trackId: string;
  assetId?: string;
  name: string;
  type: TrackType;
  /** Timeline start position in seconds */
  startTime: number;
  /** Visible timeline duration in seconds */
  duration: number;
  /** Trim offset inside source media in seconds */
  sourceStart: number;
  /** Total source media duration in seconds */
  sourceDuration: number;
  speed: number;
  reversed: boolean;
  frozen: boolean;
  colorTag?: string;
  transform: ClipTransform;
  crop: ClipCrop;
  mask: ClipMask;
  chromaKey: ClipChromaKey;
  autoCutout: ClipAutoCutout;
  colorGrade: ClipColorGrade;
  effects: ClipEffect[];
  filterId: string | null;
  filterIntensity: number;
  transitionIn: ClipTransition;
  transitionOut: ClipTransition;
  speedCurvePreset: SpeedCurvePreset;
  speedCurvePoints: SpeedCurvePoint[];
  audio: ClipAudioSettings;
  textData?: ClipTextData;
  stickerData?: ClipStickerData;
  keyframes: Partial<Record<KeyframeProperty, Keyframe[]>>;
  compoundClipIds?: string[];
}

export interface TimelineMarker {
  id: string;
  time: number;
  label: string;
  color: string;
  kind: 'manual' | 'beat' | 'highlight' | 'silence';
}

export interface TranscriptSegment {
  id: string;
  start: number;
  end: number;
  speaker?: string;
  text: string;
  words: TimedWord[];
  viralScore?: number; // 0-100 for Stanley Studio highlight finder
  hookReason?: string;
}

export type AspectRatioPreset = '16:9' | '9:16' | '1:1' | '4:5' | '21:9' | '4:3';
export type SafeZonePreset = 'none' | 'tiktok' | 'reels' | 'shorts' | 'youtube';

export interface ProjectSettings {
  id: string;
  name: string;
  width: number;
  height: number;
  fps: number;
  aspectRatio: AspectRatioPreset;
  backgroundColor: string;
  sampleRate: number;
  autoReframeEnabled: boolean;
  safeZoneOverlay: SafeZonePreset;
}

export type StudioPanelTab =
  | 'media'
  | 'library'
  | 'audio'
  | 'text'
  | 'captions'
  | 'effects'
  | 'transitions'
  | 'filters'
  | 'stickers'
  | 'adjustments'
  | 'stanley';

export type InspectorTab =
  | 'video'
  | 'audio'
  | 'speed'
  | 'animation'
  | 'adjust'
  | 'text'
  | 'cutout'
  | 'mask';

export interface ExportSettings {
  filename: string;
  format: 'mp4' | 'webm' | 'wav' | 'gif' | 'srt';
  resolution: '480p' | '720p' | '1080p' | '2k' | '4k';
  fps: 24 | 25 | 30 | 50 | 60;
  bitrateMbps: number;
  quality: 'low' | 'recommended' | 'high' | 'custom';
  useStreamingDiskWrite: boolean;
  exportRange: 'full' | 'in-out';
}

export interface ElevenLabsConfig {
  apiKey: string;
  selectedVoiceId: string;
  modelId: string;
  remainingCredits: number | null;
  totalCredits: number | null;
  lastCheckedAt: number | null;
}

export interface ProjectSnapshot {
  settings: ProjectSettings;
  tracks: Track[];
  clips: Clip[];
  markers: TimelineMarker[];
  transcript: TranscriptSegment[];
}
