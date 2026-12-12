'use client';

import type { Clip, MediaAsset, Track } from '@/types/editor';

/**
 * Syncs HTMLAudioElement instances for active audio clips on the timeline during playback.
 * Uses lazy pooling keyed by clipId so 10hr+ timelines never open unbounded audio decoders.
 */
class TimelineAudioPlayback {
  private elements = new Map<string, HTMLAudioElement>();

  sync(params: {
    isPlaying: boolean;
    playhead: number;
    playbackRate: number;
    tracks: Track[];
    clips: Clip[];
    assets: MediaAsset[];
  }) {
    if (typeof window === 'undefined') return;
    const { isPlaying, playhead, playbackRate, tracks, clips, assets } = params;

    const mutedTrackIds = new Set(tracks.filter((t) => t.muted).map((t) => t.id));
    const assetMap = new Map(assets.map((a) => [a.id, a]));
    const activeIds = new Set<string>();

    for (const clip of clips) {
      if (clip.type !== 'audio' || clip.audio.muted || mutedTrackIds.has(clip.trackId)) continue;
      if (!clip.assetId) continue;
      const asset = assetMap.get(clip.assetId);
      if (!asset || !asset.objectUrl || asset.objectUrl.startsWith('demo://')) continue;

      const isActive = playhead >= clip.startTime && playhead < clip.startTime + clip.duration;
      if (!isActive || !isPlaying) continue;

      activeIds.add(clip.id);
      let el = this.elements.get(clip.id);
      if (!el) {
        el = new Audio(asset.objectUrl);
        el.preload = 'auto';
        this.elements.set(clip.id, el);
      } else if (el.src !== asset.objectUrl) {
        el.src = asset.objectUrl;
      }

      const localTime = playhead - clip.startTime;
      const targetTime = Math.max(0, clip.sourceStart + localTime * clip.speed);

      // Compute fade-in / fade-out envelope
      let gain = Math.max(0, Math.min(1, clip.audio.volume / 100));
      if (clip.audio.fadeIn > 0 && localTime < clip.audio.fadeIn) {
        gain *= localTime / clip.audio.fadeIn;
      }
      const remaining = clip.duration - localTime;
      if (clip.audio.fadeOut > 0 && remaining < clip.audio.fadeOut) {
        gain *= Math.max(0, remaining / clip.audio.fadeOut);
      }
      el.volume = Math.max(0, Math.min(1, gain));
      el.playbackRate = Math.max(0.25, Math.min(4, playbackRate * clip.speed));

      if (Math.abs(el.currentTime - targetTime) > 0.18) {
        try {
          el.currentTime = targetTime;
        } catch {
          // ignore seek before metadata
        }
      }
      if (el.paused) {
        el.play().catch(() => {});
      }
    }

    // Pause any non-active elements
    for (const [id, el] of this.elements.entries()) {
      if (!activeIds.has(id) && !el.paused) {
        el.pause();
      }
    }
  }

  pauseAll() {
    for (const el of this.elements.values()) {
      if (!el.paused) el.pause();
    }
  }
}

export const timelineAudioPlayback = new TimelineAudioPlayback();
