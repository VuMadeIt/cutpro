import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { current, isDraft } from 'immer';
import type {
  AspectRatioPreset,
  Clip,
  ClipAudioSettings,
  ClipAutoCutout,
  ClipChromaKey,
  ClipColorGrade,
  ClipCrop,
  ClipEffect,
  ClipMask,
  ClipTextData,
  ClipTransform,
  ClipTransition,
  EasingType,
  ElevenLabsConfig,
  InspectorTab,
  KeyframeProperty,
  MediaAsset,
  ProjectSettings,
  ProjectSnapshot,
  SpeedCurvePoint,
  SpeedCurvePreset,
  StudioPanelTab,
  TimelineMarker,
  Track,
  TrackType,
  TranscriptSegment,
  VideoEffectType,
} from '@/types/editor';
import {
  ASPECT_RATIO_DIMENSIONS,
  SPEED_CURVE_PRESETS,
  createClip,
  createDefaultProjectSettings,
  createDefaultTextData,
  createDefaultTracks,
  createId,
} from '@/lib/defaults';
import { loadElevenLabsConfig, saveElevenLabsConfig } from '@/lib/storage';
import { clamp } from '@/lib/timecode';
import { evaluateKeyframes, mapTimelineToSourceTime } from '@/lib/keyframes';

export type EditorTool = 'select' | 'razor' | 'hand';

interface HistoryEntry {
  tracks: Track[];
  clips: Clip[];
  markers: TimelineMarker[];
  transcript: TranscriptSegment[];
}

export interface EditorState {
  settings: ProjectSettings;
  assets: MediaAsset[];
  tracks: Track[];
  clips: Clip[];
  markers: TimelineMarker[];
  transcript: TranscriptSegment[];

  selectedClipIds: string[];
  selectedTrackId: string | null;

  // Playback & timeline viewport
  playhead: number;
  isPlaying: boolean;
  playbackRate: number;
  loopEnabled: boolean;
  inPoint: number | null;
  outPoint: number | null;
  pixelsPerSecond: number; // 0.02 (10hr view) .. 400 (frame view)
  scrollLeft: number;
  snapEnabled: boolean;
  magneticMainTrack: boolean;
  activeTool: EditorTool;

  // UI state
  activeLeftTab: StudioPanelTab;
  activeInspectorTab: InspectorTab;
  exportModalOpen: boolean;
  settingsModalOpen: boolean;
  shortcutsModalOpen: boolean;
  toast: { message: string; kind: 'info' | 'success' | 'error' } | null;

  // ElevenLabs BYOK (local-only)
  elevenLabs: ElevenLabsConfig;

  // Undo / Redo stacks
  past: HistoryEntry[];
  future: HistoryEntry[];

  // Actions
  setToast: (message: string, kind?: 'info' | 'success' | 'error') => void;
  clearToast: () => void;

  setActiveLeftTab: (tab: StudioPanelTab) => void;
  setActiveInspectorTab: (tab: InspectorTab) => void;
  setExportModalOpen: (open: boolean) => void;
  setSettingsModalOpen: (open: boolean) => void;
  setShortcutsModalOpen: (open: boolean) => void;
  updateElevenLabs: (patch: Partial<ElevenLabsConfig>) => void;

  updateProjectSettings: (patch: Partial<ProjectSettings>) => void;
  setAspectRatio: (ratio: AspectRatioPreset) => void;

  // Playback
  setPlayhead: (time: number) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  setPlaybackRate: (rate: number) => void;
  toggleLoop: () => void;
  setInOutPoints: (inPt: number | null, outPt: number | null) => void;
  setPixelsPerSecond: (pps: number) => void;
  setScrollLeft: (px: number) => void;
  toggleSnap: () => void;
  toggleMagneticMainTrack: () => void;
  setActiveTool: (tool: EditorTool) => void;

  // Assets
  addAsset: (asset: MediaAsset) => void;
  updateAsset: (id: string, patch: Partial<MediaAsset>) => void;
  removeAsset: (id: string) => void;

  // Tracks
  addTrack: (type: TrackType, name?: string) => string;
  removeTrack: (trackId: string) => void;
  toggleTrackMute: (trackId: string) => void;
  toggleTrackHide: (trackId: string) => void;
  toggleTrackLock: (trackId: string) => void;

  // Clips
  addClip: (clip: Clip) => void;
  addAssetToTimeline: (assetId: string, startTime?: number, trackId?: string) => Clip | null;
  selectClip: (clipId: string, multi?: boolean) => void;
  clearSelection: () => void;
  moveClip: (clipId: string, newStartTime: number, newTrackId?: string) => void;
  trimClipLeft: (clipId: string, newStartTime: number) => void;
  trimClipRight: (clipId: string, newDuration: number) => void;
  splitClipAtTime: (time?: number, clipId?: string) => number;
  deleteSelectedClips: (ripple?: boolean) => void;
  rippleCutTimeRanges: (ranges: Array<{ start: number; end: number }>) => number;
  duplicateSelectedClips: () => void;
  freezeFrameAtPlayhead: () => void;
  reverseSelectedClip: () => void;
  extractAudioFromSelectedClip: () => void;
  createCompoundFromSelection: () => void;

  // Clip property updates
  updateClip: (clipId: string, updater: (clip: Clip) => void, recordHistory?: boolean) => void;
  updateClipTransform: (clipId: string, patch: Partial<ClipTransform>) => void;
  updateClipCrop: (clipId: string, patch: Partial<ClipCrop>) => void;
  updateClipMask: (clipId: string, patch: Partial<ClipMask>) => void;
  updateClipChromaKey: (clipId: string, patch: Partial<ClipChromaKey>) => void;
  updateClipAutoCutout: (clipId: string, patch: Partial<ClipAutoCutout>) => void;
  updateClipColorGrade: (clipId: string, patch: Partial<ClipColorGrade>) => void;
  updateClipAudio: (clipId: string, patch: Partial<ClipAudioSettings>) => void;
  updateClipText: (clipId: string, patch: Partial<ClipTextData>) => void;
  setClipSpeed: (clipId: string, speed: number) => void;
  setClipSpeedCurve: (clipId: string, preset: SpeedCurvePreset, points?: SpeedCurvePoint[]) => void;
  addClipEffect: (clipId: string, effectType: VideoEffectType) => void;
  removeClipEffect: (clipId: string, effectId: string) => void;
  updateClipEffect: (clipId: string, effectId: string, patch: Partial<ClipEffect>) => void;
  setClipFilter: (clipId: string, filterId: string | null, intensity?: number) => void;
  setClipTransition: (clipId: string, edge: 'in' | 'out', transition: ClipTransition) => void;

  // Keyframes
  setKeyframe: (
    clipId: string,
    prop: KeyframeProperty,
    localTime: number,
    value: number,
    easing?: EasingType
  ) => void;
  removeKeyframe: (clipId: string, prop: KeyframeProperty, keyframeId: string) => void;

  // Markers
  addMarker: (marker: Omit<TimelineMarker, 'id'>) => void;
  removeMarker: (id: string) => void;
  clearMarkersByKind: (kind: TimelineMarker['kind']) => void;

  // Transcript / Stanley Studio
  setTranscript: (segments: TranscriptSegment[]) => void;
  toggleTranscriptWordDeleted: (segmentId: string, wordId: string) => void;
  applyTranscriptDeletionsToTimeline: () => number;

  // History & Snapshots
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  getProjectDuration: () => number;
  getSnapshot: () => ProjectSnapshot;
  loadSnapshot: (snapshot: ProjectSnapshot) => void;
  resetProject: () => void;
}

const MAX_HISTORY = 100;

function deepClone<T>(value: T): T {
  const plain = isDraft(value) ? current(value) : value;
  return JSON.parse(JSON.stringify(plain)) as T;
}

function cloneHistory(state: EditorState): HistoryEntry {
  return {
    tracks: deepClone(state.tracks),
    clips: deepClone(state.clips),
    markers: deepClone(state.markers),
    transcript: deepClone(state.transcript),
  };
}

function getDurationFromClips(clips: Clip[]): number {
  if (clips.length === 0) return 30;
  let maxEnd = 0;
  for (const c of clips) {
    const end = c.startTime + c.duration;
    if (end > maxEnd) maxEnd = end;
  }
  return Math.max(10, maxEnd);
}

export const useEditorStore = create<EditorState>()(
  immer((set, get) => ({
    settings: createDefaultProjectSettings(),
    assets: [],
    tracks: createDefaultTracks(),
    clips: [],
    markers: [],
    transcript: [],

    selectedClipIds: [],
    selectedTrackId: null,

    playhead: 0,
    isPlaying: false,
    playbackRate: 1,
    loopEnabled: false,
    inPoint: null,
    outPoint: null,
    pixelsPerSecond: 60,
    scrollLeft: 0,
    snapEnabled: true,
    magneticMainTrack: true,
    activeTool: 'select',

    activeLeftTab: 'media',
    activeInspectorTab: 'video',
    exportModalOpen: false,
    settingsModalOpen: false,
    shortcutsModalOpen: false,
    toast: null,

    elevenLabs: loadElevenLabsConfig(),

    past: [],
    future: [],

    setToast: (message, kind = 'info') =>
      set((s) => {
        s.toast = { message, kind };
      }),

    clearToast: () =>
      set((s) => {
        s.toast = null;
      }),

    setActiveLeftTab: (tab) =>
      set((s) => {
        s.activeLeftTab = tab;
      }),

    setActiveInspectorTab: (tab) =>
      set((s) => {
        s.activeInspectorTab = tab;
      }),

    setExportModalOpen: (open) =>
      set((s) => {
        s.exportModalOpen = open;
      }),

    setSettingsModalOpen: (open) =>
      set((s) => {
        s.settingsModalOpen = open;
      }),

    setShortcutsModalOpen: (open) =>
      set((s) => {
        s.shortcutsModalOpen = open;
      }),

    updateElevenLabs: (patch) =>
      set((s) => {
        s.elevenLabs = { ...s.elevenLabs, ...patch };
        saveElevenLabsConfig(s.elevenLabs);
      }),

    updateProjectSettings: (patch) =>
      set((s) => {
        Object.assign(s.settings, patch);
      }),

    setAspectRatio: (ratio) =>
      set((s) => {
        const dim = ASPECT_RATIO_DIMENSIONS[ratio];
        s.settings.aspectRatio = ratio;
        s.settings.width = dim.width;
        s.settings.height = dim.height;
      }),

    setPlayhead: (time) =>
      set((s) => {
        s.playhead = Math.max(0, Number.isFinite(time) ? time : 0);
      }),

    setIsPlaying: (playing) =>
      set((s) => {
        s.isPlaying = playing;
      }),

    togglePlay: () =>
      set((s) => {
        s.isPlaying = !s.isPlaying;
      }),

    setPlaybackRate: (rate) =>
      set((s) => {
        s.playbackRate = clamp(rate, 0.25, 8);
      }),

    toggleLoop: () =>
      set((s) => {
        s.loopEnabled = !s.loopEnabled;
      }),

    setInOutPoints: (inPt, outPt) =>
      set((s) => {
        s.inPoint = inPt;
        s.outPoint = outPt;
      }),

    setPixelsPerSecond: (pps) =>
      set((s) => {
        s.pixelsPerSecond = clamp(pps, 0.02, 400);
      }),

    setScrollLeft: (px) =>
      set((s) => {
        s.scrollLeft = Math.max(0, px);
      }),

    toggleSnap: () =>
      set((s) => {
        s.snapEnabled = !s.snapEnabled;
      }),

    toggleMagneticMainTrack: () =>
      set((s) => {
        s.magneticMainTrack = !s.magneticMainTrack;
      }),

    setActiveTool: (tool) =>
      set((s) => {
        s.activeTool = tool;
      }),

    addAsset: (asset) =>
      set((s) => {
        s.assets.unshift(asset);
      }),

    updateAsset: (id, patch) =>
      set((s) => {
        const a = s.assets.find((item) => item.id === id);
        if (a) Object.assign(a, patch);
      }),

    removeAsset: (id) =>
      set((s) => {
        s.assets = s.assets.filter((a) => a.id !== id);
      }),

    addTrack: (type, name) => {
      const id = createId(`track_${type}`);
      set((s) => {
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
        const count = s.tracks.filter((t) => t.type === type).length + 1;
        const height = type === 'video' ? 54 : type === 'audio' ? 46 : 38;
        const track: Track = {
          id,
          type,
          name: name ?? `${type[0].toUpperCase()}${type.slice(1)} ${count}`,
          muted: false,
          hidden: false,
          locked: false,
          height,
        };
        if (type === 'audio') {
          s.tracks.push(track);
        } else {
          s.tracks.unshift(track);
        }
      });
      return id;
    },

    removeTrack: (trackId) =>
      set((s) => {
        const track = s.tracks.find((t) => t.id === trackId);
        if (!track || track.isMain) return;
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
        s.tracks = s.tracks.filter((t) => t.id !== trackId);
        s.clips = s.clips.filter((c) => c.trackId !== trackId);
      }),

    toggleTrackMute: (trackId) =>
      set((s) => {
        const t = s.tracks.find((tr) => tr.id === trackId);
        if (t) t.muted = !t.muted;
      }),

    toggleTrackHide: (trackId) =>
      set((s) => {
        const t = s.tracks.find((tr) => tr.id === trackId);
        if (t) t.hidden = !t.hidden;
      }),

    toggleTrackLock: (trackId) =>
      set((s) => {
        const t = s.tracks.find((tr) => tr.id === trackId);
        if (t) t.locked = !t.locked;
      }),

    addClip: (clip) =>
      set((s) => {
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
        s.clips.push(clip);
        s.selectedClipIds = [clip.id];
      }),

    addAssetToTimeline: (assetId, startTime, targetTrackId) => {
      const state = get();
      const asset = state.assets.find((a) => a.id === assetId);
      if (!asset) return null;

      let trackId = targetTrackId;
      if (!trackId) {
        if (asset.type === 'audio') {
          trackId =
            state.tracks.find((t) => t.type === 'audio' && !t.locked)?.id ??
            state.tracks[state.tracks.length - 1]?.id;
        } else {
          trackId =
            state.tracks.find((t) => t.isMain)?.id ??
            state.tracks.find((t) => t.type === 'video' && !t.locked)?.id;
        }
      }
      if (!trackId) return null;

      let start = startTime;
      if (start === undefined) {
        // Append after last clip on that track (CapCut magnetic style)
        const trackClips = state.clips.filter((c) => c.trackId === trackId);
        start = trackClips.reduce((acc, c) => Math.max(acc, c.startTime + c.duration), 0);
      }

      const clip = createClip({
        trackId,
        type: asset.type === 'audio' ? 'audio' : 'video',
        name: asset.name,
        startTime: start,
        duration: asset.type === 'image' ? 5 : Math.max(0.5, asset.duration),
        assetId: asset.id,
        sourceStart: 0,
        sourceDuration: asset.type === 'image' ? 3600 : asset.duration,
      });

      get().addClip(clip);
      return clip;
    },

    selectClip: (clipId, multi = false) =>
      set((s) => {
        if (multi) {
          if (s.selectedClipIds.includes(clipId)) {
            s.selectedClipIds = s.selectedClipIds.filter((id) => id !== clipId);
          } else {
            s.selectedClipIds.push(clipId);
          }
        } else {
          s.selectedClipIds = [clipId];
        }
        const clip = s.clips.find((c) => c.id === clipId);
        if (clip) {
          if (clip.type === 'text' || clip.type === 'caption') {
            s.activeInspectorTab = 'text';
          } else if (clip.type === 'audio') {
            s.activeInspectorTab = 'audio';
          } else if (s.activeInspectorTab === 'text') {
            s.activeInspectorTab = 'video';
          }
        }
      }),

    clearSelection: () =>
      set((s) => {
        s.selectedClipIds = [];
      }),

    moveClip: (clipId, newStartTime, newTrackId) =>
      set((s) => {
        const clip = s.clips.find((c) => c.id === clipId);
        if (!clip) return;
        const track = s.tracks.find((t) => t.id === (newTrackId ?? clip.trackId));
        if (track?.locked) return;
        clip.startTime = Math.max(0, newStartTime);
        if (newTrackId) clip.trackId = newTrackId;
      }),

    trimClipLeft: (clipId, newStartTime) =>
      set((s) => {
        const clip = s.clips.find((c) => c.id === clipId);
        if (!clip) return;
        const clampedStart = Math.max(0, Math.min(newStartTime, clip.startTime + clip.duration - 0.1));
        const delta = clampedStart - clip.startTime;
        const newSourceStart = Math.max(0, clip.sourceStart + delta * clip.speed);
        const actualDelta = (newSourceStart - clip.sourceStart) / clip.speed;
        clip.startTime += actualDelta;
        clip.duration = Math.max(0.1, clip.duration - actualDelta);
        clip.sourceStart = newSourceStart;
      }),

    trimClipRight: (clipId, newDuration) =>
      set((s) => {
        const clip = s.clips.find((c) => c.id === clipId);
        if (!clip) return;
        const maxDur =
          clip.type === 'text' || clip.type === 'caption' || clip.type === 'sticker' || clip.type === 'adjustment' || clip.type === 'effect'
            ? 36000
            : Math.max(0.1, (clip.sourceDuration - clip.sourceStart) / clip.speed);
        clip.duration = clamp(newDuration, 0.1, maxDur);
      }),

    splitClipAtTime: (time, targetClipId) => {
      let splitCount = 0;
      set((s) => {
        const t = time ?? s.playhead;
        const candidates = targetClipId
          ? s.clips.filter((c) => c.id === targetClipId)
          : s.selectedClipIds.length > 0
            ? s.clips.filter((c) => s.selectedClipIds.includes(c.id))
            : s.clips;

        const splittable = candidates.filter((c) => {
          const track = s.tracks.find((tr) => tr.id === c.trackId);
          if (track?.locked) return false;
          return t > c.startTime + 0.05 && t < c.startTime + c.duration - 0.05;
        });

        if (splittable.length === 0) return;

        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];

        const newIds: string[] = [];
        for (const clip of splittable) {
          const leftDur = t - clip.startTime;
          const rightDur = clip.duration - leftDur;
          const rightClip: Clip = deepClone(clip);
          rightClip.id = createId('clip');
          rightClip.startTime = t;
          rightClip.duration = rightDur;
          rightClip.transitionIn = { type: 'none', duration: 0.5 };

          // Preserve exact source frames across frozen, reversed, and speed-ramped splits
          const plainClip = deepClone(clip);
          if (clip.frozen) {
            rightClip.sourceStart = clip.sourceStart;
          } else if (clip.reversed) {
            const cutSourceTime = mapTimelineToSourceTime(plainClip, leftDur);
            clip.sourceStart = cutSourceTime;
            rightClip.sourceStart = plainClip.sourceStart;
          } else {
            rightClip.sourceStart = mapTimelineToSourceTime(plainClip, leftDur);
          }

          // Split speed curve points if a speed curve is active
          if (clip.speedCurvePreset !== 'none' && clip.speedCurvePoints.length >= 2) {
            const splitRatio = leftDur / clip.duration;
            const pts = clip.speedCurvePoints;
            const leftPts = pts
              .filter((p) => p.t <= splitRatio)
              .map((p) => ({ t: splitRatio > 0 ? p.t / splitRatio : 0, speed: p.speed }));
            const rightPts = pts
              .filter((p) => p.t >= splitRatio)
              .map((p) => ({
                t: splitRatio < 1 ? (p.t - splitRatio) / (1 - splitRatio) : 1,
                speed: p.speed,
              }));
            clip.speedCurvePreset = 'custom';
            rightClip.speedCurvePreset = 'custom';
            clip.speedCurvePoints = leftPts.length >= 2 ? leftPts : [{ t: 0, speed: 1 }, { t: 1, speed: 1 }];
            rightClip.speedCurvePoints = rightPts.length >= 2 ? rightPts : [{ t: 0, speed: 1 }, { t: 1, speed: 1 }];
          }

          // Preserve continuous keyframe animation across the split boundary
          for (const key of Object.keys(clip.keyframes) as KeyframeProperty[]) {
            const kfs = clip.keyframes[key];
            if (!kfs || kfs.length === 0) continue;
            const exactAtSplit = kfs.find((k) => Math.abs(k.time - leftDur) <= 1e-4);
            const boundaryVal = exactAtSplit
              ? exactAtSplit.value
              : evaluateKeyframes(kfs, leftDur, kfs[0].value);
            const boundaryEasing = exactAtSplit ? exactAtSplit.easing : 'linear';
            const leftKfs = kfs.filter((k) => k.time < leftDur - 1e-4);
            const rightKfs = kfs
              .filter((k) => k.time > leftDur + 1e-4)
              .map((k) => ({ ...k, id: createId('kf'), time: k.time - leftDur }));

            clip.keyframes[key] = [
              ...leftKfs,
              { id: createId('kf'), time: leftDur, value: boundaryVal, easing: boundaryEasing },
            ];
            rightClip.keyframes[key] = [
              { id: createId('kf'), time: 0, value: boundaryVal, easing: boundaryEasing },
              ...rightKfs,
            ];
          }

          clip.duration = leftDur;
          clip.transitionOut = { type: 'none', duration: 0.5 };

          s.clips.push(rightClip);
          newIds.push(rightClip.id);
          splitCount += 1;
        }
        if (newIds.length > 0) {
          s.selectedClipIds = newIds;
        }
      });
      return splitCount;
    },

    deleteSelectedClips: (ripple) =>
      set((s) => {
        if (s.selectedClipIds.length === 0) return;
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];

        const toDelete = s.clips.filter((c) => {
          const tr = s.tracks.find((t) => t.id === c.trackId);
          return s.selectedClipIds.includes(c.id) && !tr?.locked;
        });

        const deleteIds = new Set(toDelete.map((c) => c.id));
        s.clips = s.clips.filter((c) => !deleteIds.has(c.id));
        s.selectedClipIds = [];

        // Ripple close gaps on magnetic main track or when ripple=true
        for (const del of toDelete) {
          const tr = s.tracks.find((t) => t.id === del.trackId);
          const shouldRipple = ripple ?? Boolean(tr?.isMain && s.magneticMainTrack);
          if (shouldRipple) {
            for (const c of s.clips) {
              if (c.trackId === del.trackId && c.startTime >= del.startTime) {
                c.startTime = Math.max(0, c.startTime - del.duration);
              }
            }
          }
        }
      }),

    rippleCutTimeRanges: (ranges) => {
      // Merge overlapping / adjacent ranges and sort ascending
      const sorted = [...ranges]
        .filter((r) => r.end > r.start + 0.04)
        .sort((a, b) => a.start - b.start);
      if (sorted.length === 0) return 0;

      const merged: Array<{ start: number; end: number }> = [sorted[0]];
      for (let i = 1; i < sorted.length; i++) {
        const prev = merged[merged.length - 1];
        if (sorted[i].start <= prev.end + 0.02) {
          prev.end = Math.max(prev.end, sorted[i].end);
        } else {
          merged.push({ ...sorted[i] });
        }
      }

      let totalRemoved = 0;
      set((s) => {
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];

        // Process from right to left so earlier timestamps stay valid
        for (let i = merged.length - 1; i >= 0; i--) {
          const { start, end } = merged[i];
          const cutDur = end - start;
          totalRemoved += cutDur;

          const nextClips: Clip[] = [];
          for (const clip of s.clips) {
            const tr = s.tracks.find((t) => t.id === clip.trackId);
            if (tr?.locked) {
              nextClips.push(clip);
              continue;
            }
            const cStart = clip.startTime;
            const cEnd = clip.startTime + clip.duration;

            if (cEnd <= start) {
              // Completely before cut
              nextClips.push(clip);
            } else if (cStart >= end) {
              // Completely after cut -> ripple left
              clip.startTime = Math.max(0, clip.startTime - cutDur);
              nextClips.push(clip);
            } else if (cStart >= start && cEnd <= end) {
              // Completely inside cut -> remove
              continue;
            } else if (cStart < start && cEnd > end) {
              // Cut is strictly inside clip -> split into left + right, ripple right
              const leftDur = start - cStart;
              const rightDur = cEnd - end;
              const rightClip: Clip = deepClone(clip);
              rightClip.id = createId('clip');
              rightClip.startTime = start;
              rightClip.duration = rightDur;
              rightClip.sourceStart = clip.sourceStart + (end - cStart) * clip.speed;
              clip.duration = leftDur;
              nextClips.push(clip, rightClip);
            } else if (cStart < start && cEnd > start && cEnd <= end) {
              // Overlaps left boundary -> trim right
              clip.duration = Math.max(0.05, start - cStart);
              nextClips.push(clip);
            } else if (cStart >= start && cStart < end && cEnd > end) {
              // Overlaps right boundary -> trim left & ripple
              const trimAmt = end - cStart;
              clip.sourceStart += trimAmt * clip.speed;
              clip.duration = Math.max(0.05, cEnd - end);
              clip.startTime = start;
              nextClips.push(clip);
            }
          }
          s.clips = nextClips;

          // Shift markers after cut
          s.markers = s.markers
            .filter((m) => m.time < start || m.time >= end)
            .map((m) => (m.time >= end ? { ...m, time: Math.max(0, m.time - cutDur) } : m));

          // Shift transcript timestamps
          s.transcript = s.transcript
            .map((seg) => ({
              ...seg,
              start: seg.start >= end ? Math.max(0, seg.start - cutDur) : seg.start,
              end: seg.end >= end ? Math.max(0, seg.end - cutDur) : Math.min(seg.end, start),
              words: seg.words
                .filter((w) => w.end <= start || w.start >= end)
                .map((w) =>
                  w.start >= end
                    ? { ...w, start: Math.max(0, w.start - cutDur), end: Math.max(0, w.end - cutDur) }
                    : w
                ),
            }))
            .filter((seg) => seg.words.length > 0);
        }
        s.selectedClipIds = [];
      });
      return totalRemoved;
    },

    duplicateSelectedClips: () =>
      set((s) => {
        if (s.selectedClipIds.length === 0) return;
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
        const newIds: string[] = [];
        for (const id of s.selectedClipIds) {
          const orig = s.clips.find((c) => c.id === id);
          if (!orig) continue;
          const dup: Clip = deepClone(orig);
          dup.id = createId('clip');
          dup.startTime = orig.startTime + orig.duration;
          dup.name = `${orig.name} (Copy)`;
          s.clips.push(dup);
          newIds.push(dup.id);
        }
        s.selectedClipIds = newIds;
      }),

    freezeFrameAtPlayhead: () =>
      set((s) => {
        const target =
          s.clips.find(
            (c) =>
              s.selectedClipIds.includes(c.id) &&
              c.type === 'video' &&
              s.playhead >= c.startTime &&
              s.playhead <= c.startTime + c.duration
          ) ??
          s.clips.find(
            (c) =>
              c.type === 'video' &&
              s.playhead >= c.startTime &&
              s.playhead <= c.startTime + c.duration
          );
        if (!target) return;

        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];

        const freezeDur = 3;
        const localT = s.playhead - target.startTime;
        const freezeClip: Clip = deepClone(target);
        freezeClip.id = createId('clip');
        freezeClip.name = `${target.name} (Freeze)`;
        freezeClip.startTime = s.playhead;
        freezeClip.duration = freezeDur;
        freezeClip.sourceStart = target.sourceStart + localT * target.speed;
        freezeClip.frozen = true;

        // Shift clips after playhead on same track
        if (localT > 0.05 && localT < target.duration - 0.05) {
          const rightClip: Clip = deepClone(target);
          rightClip.id = createId('clip');
          rightClip.startTime = s.playhead + freezeDur;
          rightClip.duration = target.duration - localT;
          rightClip.sourceStart = target.sourceStart + localT * target.speed;
          target.duration = localT;
          for (const c of s.clips) {
            if (c.trackId === target.trackId && c.id !== target.id && c.startTime >= s.playhead) {
              c.startTime += freezeDur;
            }
          }
          s.clips.push(freezeClip, rightClip);
        } else {
          freezeClip.startTime = target.startTime + target.duration;
          s.clips.push(freezeClip);
        }
        s.selectedClipIds = [freezeClip.id];
      }),

    reverseSelectedClip: () =>
      set((s) => {
        if (s.selectedClipIds.length === 0) return;
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
        for (const id of s.selectedClipIds) {
          const c = s.clips.find((cl) => cl.id === id);
          if (c) c.reversed = !c.reversed;
        }
      }),

    extractAudioFromSelectedClip: () =>
      set((s) => {
        const videoClip = s.clips.find(
          (c) => s.selectedClipIds.includes(c.id) && c.type === 'video'
        );
        if (!videoClip) return;
        const audioTrack = s.tracks.find((t) => t.type === 'audio' && !t.locked);
        if (!audioTrack) return;

        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];

        const audioClip = createClip({
          trackId: audioTrack.id,
          type: 'audio',
          name: `${videoClip.name} (Audio)`,
          startTime: videoClip.startTime,
          duration: videoClip.duration,
          assetId: videoClip.assetId,
          sourceStart: videoClip.sourceStart,
          sourceDuration: videoClip.sourceDuration,
        });
        audioClip.audio = deepClone(videoClip.audio);
        audioClip.speed = videoClip.speed;
        videoClip.audio.muted = true;
        s.clips.push(audioClip);
        s.selectedClipIds = [audioClip.id];
      }),

    createCompoundFromSelection: () =>
      set((s) => {
        if (s.selectedClipIds.length < 2) return;
        const selected = s.clips.filter((c) => s.selectedClipIds.includes(c.id));
        if (selected.length < 2) return;

        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];

        const minStart = Math.min(...selected.map((c) => c.startTime));
        const maxEnd = Math.max(...selected.map((c) => c.startTime + c.duration));
        const targetTrack = selected[0].trackId;
        const compound = createClip({
          trackId: targetTrack,
          type: 'video',
          name: `Compound Clip (${selected.length})`,
          startTime: minStart,
          duration: maxEnd - minStart,
          assetId: selected[0].assetId,
        });
        compound.compoundClipIds = selected.map((c) => c.id);
        compound.colorTag = '#8b5cf6';

        const removeSet = new Set(s.selectedClipIds);
        s.clips = s.clips.filter((c) => !removeSet.has(c.id));
        s.clips.push(compound);
        s.selectedClipIds = [compound.id];
      }),

    updateClip: (clipId, updater, recordHistory = false) =>
      set((s) => {
        const clip = s.clips.find((c) => c.id === clipId);
        if (!clip) return;
        if (recordHistory) {
          s.past.push(cloneHistory(s));
          if (s.past.length > MAX_HISTORY) s.past.shift();
          s.future = [];
        }
        updater(clip);
      }),

    updateClipTransform: (clipId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (c) Object.assign(c.transform, patch);
      }),

    updateClipCrop: (clipId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (c) Object.assign(c.crop, patch);
      }),

    updateClipMask: (clipId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (c) Object.assign(c.mask, patch);
      }),

    updateClipChromaKey: (clipId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (c) Object.assign(c.chromaKey, patch);
      }),

    updateClipAutoCutout: (clipId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (c) Object.assign(c.autoCutout, patch);
      }),

    updateClipColorGrade: (clipId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (c) Object.assign(c.colorGrade, patch);
      }),

    updateClipAudio: (clipId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (c) Object.assign(c.audio, patch);
      }),

    updateClipText: (clipId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c) return;
        if (!c.textData) c.textData = createDefaultTextData();
        Object.assign(c.textData, patch);
      }),

    setClipSpeed: (clipId, speed) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c) return;
        const clamped = clamp(speed, 0.1, 100);
        const ratio = c.speed / clamped;
        c.speed = clamped;
        c.duration = Math.max(0.1, c.duration * ratio);
      }),

    setClipSpeedCurve: (clipId, preset, points) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c) return;
        c.speedCurvePreset = preset;
        c.speedCurvePoints = points
          ? deepClone(points)
          : deepClone(SPEED_CURVE_PRESETS[preset]);
      }),

    addClipEffect: (clipId, effectType) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c) return;
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
        c.effects.push({
          id: createId('fx'),
          type: effectType,
          intensity: 65,
          speed: 50,
        });
      }),

    removeClipEffect: (clipId, effectId) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c) return;
        c.effects = c.effects.filter((fx) => fx.id !== effectId);
      }),

    updateClipEffect: (clipId, effectId, patch) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        const fx = c?.effects.find((f) => f.id === effectId);
        if (fx) Object.assign(fx, patch);
      }),

    setClipFilter: (clipId, filterId, intensity = 80) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c) return;
        c.filterId = filterId;
        c.filterIntensity = intensity;
      }),

    setClipTransition: (clipId, edge, transition) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c) return;
        if (edge === 'in') c.transitionIn = transition;
        else c.transitionOut = transition;
      }),

    setKeyframe: (clipId, prop, localTime, value, easing = 'easeInOut') =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c) return;
        const list = c.keyframes[prop] ?? [];
        const existing = list.find((k) => Math.abs(k.time - localTime) < 0.04);
        if (existing) {
          existing.value = value;
          existing.easing = easing;
        } else {
          list.push({
            id: createId('kf'),
            time: Math.max(0, localTime),
            value,
            easing,
          });
          list.sort((a, b) => a.time - b.time);
        }
        c.keyframes[prop] = list;
      }),

    removeKeyframe: (clipId, prop, keyframeId) =>
      set((s) => {
        const c = s.clips.find((cl) => cl.id === clipId);
        if (!c || !c.keyframes[prop]) return;
        c.keyframes[prop] = c.keyframes[prop]!.filter((k) => k.id !== keyframeId);
      }),

    addMarker: (marker) =>
      set((s) => {
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
        s.markers.push({ ...marker, id: createId('mkr') });
        s.markers.sort((a, b) => a.time - b.time);
      }),

    removeMarker: (id) =>
      set((s) => {
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
        s.markers = s.markers.filter((m) => m.id !== id);
      }),

    clearMarkersByKind: (kind) =>
      set((s) => {
        s.markers = s.markers.filter((m) => m.kind !== kind);
      }),

    setTranscript: (segments) =>
      set((s) => {
        s.transcript = segments;
      }),

    toggleTranscriptWordDeleted: (segmentId, wordId) =>
      set((s) => {
        const seg = s.transcript.find((sg) => sg.id === segmentId);
        const word = seg?.words.find((w) => w.id === wordId);
        if (word) word.deleted = !word.deleted;
      }),

    applyTranscriptDeletionsToTimeline: () => {
      const state = get();
      const ranges: Array<{ start: number; end: number }> = [];
      for (const seg of state.transcript) {
        for (const w of seg.words) {
          if (w.deleted) {
            ranges.push({ start: w.start, end: w.end });
          }
        }
      }
      if (ranges.length === 0) return 0;
      return get().rippleCutTimeRanges(ranges);
    },

    pushHistory: () =>
      set((s) => {
        s.past.push(cloneHistory(s));
        if (s.past.length > MAX_HISTORY) s.past.shift();
        s.future = [];
      }),

    undo: () =>
      set((s) => {
        const prev = s.past.pop();
        if (!prev) return;
        s.future.push(cloneHistory(s));
        s.tracks = prev.tracks;
        s.clips = prev.clips;
        s.markers = prev.markers;
        s.transcript = prev.transcript;
        s.selectedClipIds = [];
      }),

    redo: () =>
      set((s) => {
        const next = s.future.pop();
        if (!next) return;
        s.past.push(cloneHistory(s));
        s.tracks = next.tracks;
        s.clips = next.clips;
        s.markers = next.markers;
        s.transcript = next.transcript;
        s.selectedClipIds = [];
      }),

    getProjectDuration: () => getDurationFromClips(get().clips),

    getSnapshot: () => {
      const s = get();
      return {
        settings: deepClone(s.settings),
        tracks: deepClone(s.tracks),
        clips: deepClone(s.clips),
        markers: deepClone(s.markers),
        transcript: deepClone(s.transcript),
      };
    },

    loadSnapshot: (snapshot) =>
      set((s) => {
        s.settings = deepClone(snapshot.settings);
        s.tracks = deepClone(snapshot.tracks);
        s.clips = deepClone(snapshot.clips);
        s.markers = deepClone(snapshot.markers ?? []);
        s.transcript = deepClone(snapshot.transcript ?? []);
        s.selectedClipIds = [];
        s.playhead = 0;
        s.isPlaying = false;
        s.past = [];
        s.future = [];
      }),

    resetProject: () =>
      set((s) => {
        s.settings = createDefaultProjectSettings();
        s.tracks = createDefaultTracks();
        s.clips = [];
        s.markers = [];
        s.transcript = [];
        s.selectedClipIds = [];
        s.playhead = 0;
        s.isPlaying = false;
        s.past = [];
        s.future = [];
      }),
  }))
);
