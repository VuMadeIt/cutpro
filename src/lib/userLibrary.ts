'use client';

import type { ClipTextData } from '@/types/editor';
import { createId } from '@/lib/defaults';

export type LibraryItemKind = 'audio-music' | 'audio-sfx' | 'caption-preset' | 'media-overlay';

export interface CustomCaptionStylePayload {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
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
  animation: ClipTextData['animation'];
}

export interface LibraryItem {
  id: string;
  name: string;
  kind: LibraryItemKind;
  tags: string[];
  favorite: boolean;
  createdAt: number;
  /** Stored media blob for audio-music, audio-sfx, or media-overlay */
  blob?: Blob;
  mimeType?: string;
  fileSize?: number;
  duration?: number;
  width?: number;
  height?: number;
  waveformPeaks?: number[];
  /** Stored caption style payload for caption-preset */
  captionStyle?: CustomCaptionStylePayload;
}

const DB_NAME = 'cutpro_personal_library_v1';
const DB_VERSION = 1;
const STORE_NAME = 'items';

export function parseTagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim().toLowerCase().replace(/^#/, '');
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      tags.push(clean);
    }
  }
  return tags;
}

export function extractCaptionStylePayload(td: ClipTextData): CustomCaptionStylePayload {
  return {
    fontFamily: td.fontFamily,
    fontSize: td.fontSize,
    fontWeight: td.fontWeight,
    italic: td.italic,
    uppercase: td.uppercase,
    color: td.color,
    highlightColor: td.highlightColor,
    strokeColor: td.strokeColor,
    strokeWidth: td.strokeWidth,
    shadowColor: td.shadowColor,
    shadowBlur: td.shadowBlur,
    shadowX: td.shadowX,
    shadowY: td.shadowY,
    bgColor: td.bgColor,
    bgOpacity: td.bgOpacity,
    bgRadius: td.bgRadius,
    bgPadding: td.bgPadding,
    animation: td.animation,
  };
}

function openLibraryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open library DB'));
  });
}

export async function listLibraryItems(): Promise<LibraryItem[]> {
  try {
    const db = await openLibraryDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as LibraryItem[]).sort((a, b) => {
          if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
          return b.createdAt - a.createdAt;
        });
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveLibraryItem(item: LibraryItem): Promise<boolean> {
  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

export async function deleteLibraryItem(id: string): Promise<boolean> {
  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

export async function toggleLibraryFavorite(id: string): Promise<LibraryItem | null> {
  const items = await listLibraryItems();
  const target = items.find((i) => i.id === id);
  if (!target) return null;
  const updated: LibraryItem = { ...target, favorite: !target.favorite };
  const ok = await saveLibraryItem(updated);
  return ok ? updated : null;
}

export async function analyzeAudioFile(
  file: Blob
): Promise<{ duration: number; waveformPeaks: number[] }> {
  const fallbackPeaks = Array.from({ length: 64 }, (_, i) =>
    Math.max(0.15, Math.min(0.95, 0.35 + 0.45 * Math.abs(Math.sin(i * 0.42))))
  );
  if (typeof window === 'undefined') {
    return { duration: 4, waveformPeaks: fallbackPeaks };
  }
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return { duration: 4, waveformPeaks: fallbackPeaks };
    const ctx = new AudioCtx();
    try {
      const buf = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(buf.slice(0));
      const channel = decoded.getChannelData(0);
      const count = 64;
      const step = Math.max(1, Math.floor(channel.length / count));
      const peaks: number[] = [];
      for (let i = 0; i < count; i++) {
        let max = 0;
        const start = i * step;
        for (let j = 0; j < step && start + j < channel.length; j += Math.max(1, Math.floor(step / 32))) {
          const amp = Math.abs(channel[start + j]);
          if (amp > max) max = amp;
        }
        peaks.push(Math.max(0.08, Math.min(1, max)));
      }
      return {
        duration: Math.max(0.2, decoded.duration),
        waveformPeaks: peaks,
      };
    } finally {
      await ctx.close();
    }
  } catch {
    return { duration: 4, waveformPeaks: fallbackPeaks };
  }
}

export async function importFilesIntoLibrary(
  files: File[],
  kind: 'audio-music' | 'audio-sfx' | 'media-overlay',
  rawTags: string
): Promise<LibraryItem[]> {
  const tags = parseTagsInput(rawTags);
  const created: LibraryItem[] = [];

  for (const file of files) {
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    let duration = 5;
    let waveformPeaks: number[] | undefined;
    let width = 1920;
    let height = 1080;

    if (kind === 'audio-music' || kind === 'audio-sfx' || file.type.startsWith('audio/')) {
      const info = await analyzeAudioFile(file);
      duration = info.duration;
      waveformPeaks = info.waveformPeaks;
    } else if (file.type.startsWith('image/')) {
      duration = 4;
      try {
        const bmp = await createImageBitmap(file);
        width = bmp.width;
        height = bmp.height;
        bmp.close();
      } catch {
        // default 1920x1080
      }
    } else if (file.type.startsWith('video/') && typeof document !== 'undefined') {
      try {
        const probeUrl = URL.createObjectURL(file);
        try {
          const meta = await new Promise<{ duration: number; width: number; height: number }>(
            (resolve, reject) => {
              const video = document.createElement('video');
              video.preload = 'metadata';
              video.muted = true;
              video.onloadedmetadata = () => {
                resolve({
                  duration: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5,
                  width: video.videoWidth || 1920,
                  height: video.videoHeight || 1080,
                });
              };
              video.onerror = () => reject(new Error('Video probe failed'));
              video.src = probeUrl;
            }
          );
          duration = meta.duration;
          width = meta.width;
          height = meta.height;
        } finally {
          URL.revokeObjectURL(probeUrl);
        }
      } catch {
        // fallback 5s / 1920x1080
      }
    }

    const item: LibraryItem = {
      id: createId('lib'),
      name: baseName,
      kind,
      tags,
      favorite: false,
      createdAt: Date.now(),
      blob: file,
      mimeType: file.type || (kind === 'media-overlay' ? 'image/png' : 'audio/mpeg'),
      fileSize: file.size,
      duration,
      width,
      height,
      waveformPeaks,
    };

    const ok = await saveLibraryItem(item);
    if (ok) created.push(item);
  }

  return created;
}

export async function saveCustomCaptionPresetToLibrary(
  name: string,
  textData: ClipTextData,
  rawTags = 'custom, captions'
): Promise<LibraryItem | null> {
  const item: LibraryItem = {
    id: createId('lib_cap'),
    name: name.trim() || 'My Caption Style',
    kind: 'caption-preset',
    tags: parseTagsInput(rawTags),
    favorite: true,
    createdAt: Date.now(),
    captionStyle: extractCaptionStylePayload(textData),
  };
  const ok = await saveLibraryItem(item);
  return ok ? item : null;
}
