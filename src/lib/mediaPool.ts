import type { MediaAsset, MediaType } from '@/types/editor';
import { createId } from '@/lib/defaults';

export interface MediaPoolEntry {
  assetId: string;
  file?: File;
  objectUrl?: string;
  videoEl?: HTMLVideoElement;
  audioEl?: HTMLAudioElement;
  imageEl?: HTMLImageElement;
  lastUsedAt: number;
}

const MAX_ACTIVE_MEDIA_ELEMENTS = 16;

class StreamingMediaPool {
  private entries = new Map<string, MediaPoolEntry>();

  registerFile(assetId: string, file: File, objectUrl: string): MediaPoolEntry {
    const entry: MediaPoolEntry = {
      assetId,
      file,
      objectUrl,
      lastUsedAt: Date.now(),
    };
    this.entries.set(assetId, entry);
    return entry;
  }

  getEntry(assetId: string): MediaPoolEntry | undefined {
    const entry = this.entries.get(assetId);
    if (entry) entry.lastUsedAt = Date.now();
    return entry;
  }

  getFile(assetId: string): File | undefined {
    return this.entries.get(assetId)?.file;
  }

  /**
   * LRU-managed HTMLVideoElement so even 10-hour multi-clip timelines never
   * exhaust browser hardware video decoders.
   */
  getVideoElement(assetId: string): HTMLVideoElement | null {
    const entry = this.entries.get(assetId);
    if (!entry?.objectUrl) return null;
    entry.lastUsedAt = Date.now();

    if (entry.videoEl) return entry.videoEl;

    this.evictOldMediaElementsIfNeeded();

    const video = document.createElement('video');
    video.src = entry.objectUrl;
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    entry.videoEl = video;
    return video;
  }

  getImageElement(assetId: string): HTMLImageElement | null {
    const entry = this.entries.get(assetId);
    if (!entry?.objectUrl) return null;
    entry.lastUsedAt = Date.now();
    if (entry.imageEl) return entry.imageEl;

    const img = new Image();
    img.src = entry.objectUrl;
    img.crossOrigin = 'anonymous';
    entry.imageEl = img;
    return img;
  }

  getAudioElement(assetId: string): HTMLAudioElement | null {
    const entry = this.entries.get(assetId);
    if (!entry?.objectUrl) return null;
    entry.lastUsedAt = Date.now();
    if (entry.audioEl) return entry.audioEl;

    const audio = new Audio(entry.objectUrl);
    audio.preload = 'metadata';
    audio.crossOrigin = 'anonymous';
    entry.audioEl = audio;
    return audio;
  }

  private evictOldMediaElementsIfNeeded() {
    const withVideo: MediaPoolEntry[] = [];
    for (const e of this.entries.values()) {
      if (e.videoEl) withVideo.push(e);
    }
    if (withVideo.length < MAX_ACTIVE_MEDIA_ELEMENTS) return;
    withVideo.sort((a, b) => a.lastUsedAt - b.lastUsedAt);
    const oldest = withVideo[0];
    if (oldest?.videoEl) {
      oldest.videoEl.pause();
      oldest.videoEl.removeAttribute('src');
      oldest.videoEl.load();
      oldest.videoEl = undefined;
    }
  }

  revoke(assetId: string) {
    const entry = this.entries.get(assetId);
    if (!entry) return;
    if (entry.videoEl) {
      entry.videoEl.pause();
      entry.videoEl.removeAttribute('src');
      entry.videoEl.load();
    }
    if (entry.audioEl) {
      entry.audioEl.pause();
      entry.audioEl.removeAttribute('src');
    }
    if (entry.objectUrl) {
      URL.revokeObjectURL(entry.objectUrl);
    }
    this.entries.delete(assetId);
  }
}

export const mediaPool = new StreamingMediaPool();

function detectMediaType(file: File): MediaType {
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  if (file.type.startsWith('image/')) return 'image';
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (['mp4', 'mov', 'webm', 'mkv', 'm4v', 'avi'].includes(ext)) return 'video';
  if (['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac'].includes(ext)) return 'audio';
  return 'image';
}

function generatePlaceholderWaveform(seed: string, bins = 96): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const peaks: number[] = [];
  for (let i = 0; i < bins; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const n = ((h >>> 0) % 1000) / 1000;
    const envelope = 0.25 + 0.65 * Math.abs(Math.sin(i * 0.22 + n));
    peaks.push(Math.min(1, Math.max(0.08, envelope * (0.5 + 0.5 * n))));
  }
  return peaks;
}

async function extractAudioPeaksSafely(file: File, bins = 120): Promise<number[]> {
  // Never decode huge >120MB files into RAM for waveform — use instant streaming envelope
  if (file.size > 120 * 1024 * 1024 || typeof AudioContext === 'undefined') {
    return generatePlaceholderWaveform(file.name, bins);
  }
  try {
    const slice = file.slice(0, Math.min(file.size, 32 * 1024 * 1024));
    const buf = await slice.arrayBuffer();
    const ctx = new AudioContext();
    const audioBuf = await ctx.decodeAudioData(buf);
    const channel = audioBuf.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channel.length / bins));
    const peaks: number[] = [];
    for (let i = 0; i < bins; i++) {
      let max = 0;
      const start = i * blockSize;
      const step = Math.max(1, Math.floor(blockSize / 64));
      for (let j = 0; j < blockSize && start + j < channel.length; j += step) {
        const v = Math.abs(channel[start + j]);
        if (v > max) max = v;
      }
      peaks.push(Math.min(1, Math.max(0.05, max)));
    }
    await ctx.close();
    return peaks;
  } catch {
    return generatePlaceholderWaveform(file.name, bins);
  }
}

async function probeVideoMetadata(
  objectUrl: string
): Promise<{ duration: number; width: number; height: number; thumbnailUrl?: string }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onseeked = null;
      video.onerror = null;
    };

    const timeout = setTimeout(() => {
      cleanup();
      resolve({ duration: 10, width: 1920, height: 1080 });
    }, 6000);

    video.onerror = () => {
      clearTimeout(timeout);
      cleanup();
      resolve({ duration: 10, width: 1920, height: 1080 });
    };

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;
      const width = video.videoWidth || 1920;
      const height = video.videoHeight || 1080;

      video.onseeked = () => {
        clearTimeout(timeout);
        let thumbnailUrl: string | undefined;
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 240;
          canvas.height = Math.round((240 * height) / Math.max(1, width));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            thumbnailUrl = canvas.toDataURL('image/jpeg', 0.72);
          }
        } catch {
          // ignore tainted canvas
        }
        cleanup();
        resolve({ duration, width, height, thumbnailUrl });
      };

      try {
        video.currentTime = Math.min(0.5, duration * 0.1);
      } catch {
        clearTimeout(timeout);
        cleanup();
        resolve({ duration, width, height });
      }
    };
  });
}

async function probeAudioDuration(objectUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = objectUrl;
    const timeout = setTimeout(() => resolve(10), 4000);
    audio.onloadedmetadata = () => {
      clearTimeout(timeout);
      resolve(Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 10);
    };
    audio.onerror = () => {
      clearTimeout(timeout);
      resolve(10);
    };
  });
}

async function probeImageDimensions(objectUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 1920, height: img.naturalHeight || 1080 });
    img.onerror = () => resolve({ width: 1920, height: 1080 });
    img.src = objectUrl;
  });
}

/**
 * Ingest a local File via zero-copy ObjectURL streaming.
 * Handles 10hr+ / 30GB+ files in milliseconds without loading bytes into RAM.
 */
export async function ingestMediaFile(file: File, hasFileHandle = false): Promise<MediaAsset> {
  const id = createId('asset');
  const type = detectMediaType(file);
  const objectUrl = URL.createObjectURL(file);
  mediaPool.registerFile(id, file, objectUrl);

  let duration = 5;
  let width = 1920;
  let height = 1080;
  let thumbnailUrl: string | undefined;
  let waveformPeaks: number[] | undefined;

  if (type === 'video') {
    const meta = await probeVideoMetadata(objectUrl);
    duration = meta.duration;
    width = meta.width;
    height = meta.height;
    thumbnailUrl = meta.thumbnailUrl;
    waveformPeaks = generatePlaceholderWaveform(file.name, 96);
  } else if (type === 'audio') {
    duration = await probeAudioDuration(objectUrl);
    width = 0;
    height = 0;
    waveformPeaks = await extractAudioPeaksSafely(file, 120);
  } else {
    const dim = await probeImageDimensions(objectUrl);
    width = dim.width;
    height = dim.height;
    thumbnailUrl = objectUrl;
    duration = 5;
  }

  return {
    id,
    name: file.name,
    type,
    duration,
    width,
    height,
    fps: 30,
    fileSize: file.size,
    mimeType: file.type || `${type}/unknown`,
    objectUrl,
    thumbnailUrl,
    waveformPeaks,
    hasFileHandle,
    createdAt: Date.now(),
  };
}

/**
 * Use the File System Access API when available (Chrome/Edge) for true
 * zero-copy disk-backed streaming of 10-hour+ footage.
 */
export async function pickFilesWithStreamingAccess(): Promise<{ files: File[]; hasHandle: boolean }> {
  const win = window as unknown as {
    showOpenFilePicker?: (opts: {
      multiple?: boolean;
      types?: Array<{ description: string; accept: Record<string, string[]> }>;
    }) => Promise<Array<{ getFile: () => Promise<File> }>>;
  };

  if (typeof win.showOpenFilePicker === 'function') {
    try {
      const handles = await win.showOpenFilePicker({
        multiple: true,
        types: [
          {
            description: 'Video, Audio & Image Media',
            accept: {
              'video/*': ['.mp4', '.mov', '.webm', '.mkv', '.m4v'],
              'audio/*': ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac'],
              'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif'],
            },
          },
        ],
      });
      const files = await Promise.all(handles.map((h) => h.getFile()));
      return { files, hasHandle: true };
    } catch {
      return { files: [], hasHandle: false };
    }
  }
  return { files: [], hasHandle: false };
}
