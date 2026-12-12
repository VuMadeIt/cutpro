'use client';

import {
  ArrayBufferTarget as Mp4ArrayBufferTarget,
  FileSystemWritableFileStreamTarget as Mp4FileSystemTarget,
  Muxer as Mp4Muxer,
} from 'mp4-muxer';
import {
  ArrayBufferTarget as WebmArrayBufferTarget,
  FileSystemWritableFileStreamTarget as WebmFileSystemTarget,
  Muxer as WebmMuxer,
} from 'webm-muxer';
import { renderCompositeFrame } from '@/lib/compositor';
import { formatSrtTime } from '@/lib/timecode';
import type {
  Clip,
  ExportSettings,
  MediaAsset,
  ProjectSettings,
  Track,
} from '@/types/editor';

export interface ExportProgress {
  frame: number;
  totalFrames: number;
  percent: number;
  elapsedSec: number;
  etaSec: number;
  stage: 'preparing' | 'encoding' | 'finalizing' | 'done' | 'cancelled';
}

export function resolveExportDimensions(
  resolution: ExportSettings['resolution'],
  aspectW: number,
  aspectH: number
): { width: number; height: number } {
  const shortSideMap: Record<ExportSettings['resolution'], number> = {
    '480p': 480,
    '720p': 720,
    '1080p': 1080,
    '2k': 1440,
    '4k': 2160,
  };
  const shortSide = shortSideMap[resolution] ?? 1080;
  const ratio = aspectW / Math.max(1, aspectH);
  let w: number;
  let h: number;
  if (ratio >= 1) {
    h = shortSide;
    w = Math.round(shortSide * ratio);
  } else {
    w = shortSide;
    h = Math.round(shortSide / ratio);
  }
  // H.264 / VP9 require even dimensions
  return {
    width: w % 2 === 0 ? w : w + 1,
    height: h % 2 === 0 ? h : h + 1,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function exportProjectSrt(clips: Clip[], filename: string): number {
  const captions = clips
    .filter((c) => c.type === 'caption' && c.textData?.text.trim())
    .sort((a, b) => a.startTime - b.startTime);

  const srt = captions
    .map(
      (c, i) =>
        `${i + 1}\n${formatSrtTime(c.startTime)} --> ${formatSrtTime(c.startTime + c.duration)}\n${c.textData?.text ?? ''}\n`
    )
    .join('\n');

  triggerBlobDownload(new Blob([srt], { type: 'text/plain;charset=utf-8' }), `${filename}.srt`);
  return captions.length;
}

export async function exportTimelineVideo(params: {
  exportSettings: ExportSettings;
  projectSettings: ProjectSettings;
  tracks: Track[];
  clips: Clip[];
  assets: MediaAsset[];
  startTime: number;
  endTime: number;
  signal: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}): Promise<{ filename: string; bytesWritten?: number; cancelled?: boolean }> {
  const {
    exportSettings,
    projectSettings,
    tracks,
    clips,
    assets,
    startTime,
    endTime,
    signal,
    onProgress,
  } = params;

  const duration = Math.max(0.2, endTime - startTime);
  const fps = exportSettings.fps;
  const totalFrames = Math.max(1, Math.ceil(duration * fps));
  const { width, height } = resolveExportDimensions(
    exportSettings.resolution,
    projectSettings.width,
    projectSettings.height
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D export canvas');

  const safeName = (exportSettings.filename || projectSettings.name || 'cutpro-export')
    .replace(/[^a-z0-9-_ ]/gi, '')
    .trim() || 'cutpro-export';

  // PNG single-frame or SRT quick paths
  if (exportSettings.format === 'srt') {
    exportProjectSrt(clips, safeName);
    onProgress({
      frame: totalFrames,
      totalFrames,
      percent: 100,
      elapsedSec: 0,
      etaSec: 0,
      stage: 'done',
    });
    return { filename: `${safeName}.srt` };
  }

  const format = exportSettings.format === 'webm' ? 'webm' : 'mp4';
  const ext = format === 'webm' ? 'webm' : 'mp4';
  const filename = `${safeName}.${ext}`;

  // Optional direct-to-disk FileSystemWritableFileStream for 10hr+ zero-RAM exports
  let fileWritable: FileSystemWritableFileStream | null = null;
  if (exportSettings.useStreamingDiskWrite) {
    if (typeof window === 'undefined' || !('showSaveFilePicker' in window)) {
      throw new Error('Streaming disk write requires a browser with File System Access API (Chrome/Edge).');
    }
    try {
      const picker = window.showSaveFilePicker as (opts: unknown) => Promise<FileSystemFileHandle>;
      const handle = await picker({
        suggestedName: filename,
        types: [
          {
            description: format === 'mp4' ? 'MP4 Video' : 'WebM Video',
            accept: format === 'mp4' ? { 'video/mp4': ['.mp4'] } : { 'video/webm': ['.webm'] },
          },
        ],
      });
      fileWritable = await handle.createWritable();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        onProgress({
          frame: 0,
          totalFrames,
          percent: 0,
          elapsedSec: 0,
          etaSec: 0,
          stage: 'cancelled',
        });
        return { filename, cancelled: true };
      }
      throw err;
    }
  }

  const startedAt = performance.now();
  onProgress({
    frame: 0,
    totalFrames,
    percent: 0,
    elapsedSec: 0,
    etaSec: 0,
    stage: 'preparing',
  });

  // WebCodecs hardware-accelerated offline frame-by-frame encoder (supports 4K60 & 10hr+ disk streaming)
  if (typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
    const bitrate = Math.max(1, exportSettings.bitrateMbps) * 1_000_000;

    if (format === 'mp4') {
      const target = fileWritable
        ? new Mp4FileSystemTarget(fileWritable)
        : new Mp4ArrayBufferTarget();
      const muxer = new Mp4Muxer({
        target,
        video: { codec: 'avc', width, height },
        fastStart: fileWritable ? false : 'in-memory',
      });

      const encoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (err) => {
          throw err;
        },
      });

      const avcCodec = width * height > 1920 * 1080 ? 'avc1.640033' : 'avc1.4d002a';
      encoder.configure({
        codec: avcCodec,
        width,
        height,
        bitrate,
        framerate: fps,
      });

      for (let i = 0; i < totalFrames; i++) {
        if (signal.aborted) {
          encoder.close();
          if (fileWritable) await fileWritable.abort();
          onProgress({
            frame: i,
            totalFrames,
            percent: Math.round((i / totalFrames) * 100),
            elapsedSec: (performance.now() - startedAt) / 1000,
            etaSec: 0,
            stage: 'cancelled',
          });
          return { filename, cancelled: true };
        }

        const t = startTime + i / fps;
        renderCompositeFrame({
          ctx,
          width,
          height,
          playhead: t,
          tracks,
          clips,
          assets,
          settings: projectSettings,
          drawGuides: false,
        });

        const frame = new VideoFrame(canvas, {
          timestamp: Math.round((i / fps) * 1_000_000),
          duration: Math.round((1 / fps) * 1_000_000),
        });
        encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
        frame.close();

        // Backpressure guard for multi-hour exports
        if (encoder.encodeQueueSize > 8) {
          await encoder.flush();
        }

        if (i % 4 === 0 || i === totalFrames - 1) {
          const elapsed = (performance.now() - startedAt) / 1000;
          const rate = Math.max(0.1, (i + 1) / Math.max(0.01, elapsed));
          onProgress({
            frame: i + 1,
            totalFrames,
            percent: Math.min(99, Math.round(((i + 1) / totalFrames) * 100)),
            elapsedSec: elapsed,
            etaSec: Math.max(0, (totalFrames - i - 1) / rate),
            stage: 'encoding',
          });
          // Yield to UI thread so progress bar & Cancel button stay responsive
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      onProgress({
        frame: totalFrames,
        totalFrames,
        percent: 99,
        elapsedSec: (performance.now() - startedAt) / 1000,
        etaSec: 0,
        stage: 'finalizing',
      });

      await encoder.flush();
      encoder.close();
      muxer.finalize();

      let bytesWritten: number | undefined;
      if (fileWritable) {
        await fileWritable.close();
      } else {
        const buffer = (target as Mp4ArrayBufferTarget).buffer;
        bytesWritten = buffer.byteLength;
        triggerBlobDownload(new Blob([buffer], { type: 'video/mp4' }), filename);
      }

      onProgress({
        frame: totalFrames,
        totalFrames,
        percent: 100,
        elapsedSec: (performance.now() - startedAt) / 1000,
        etaSec: 0,
        stage: 'done',
      });
      return { filename, bytesWritten };
    } else {
      const target = fileWritable
        ? new WebmFileSystemTarget(fileWritable)
        : new WebmArrayBufferTarget();
      const muxer = new WebmMuxer({
        target,
        video: { codec: 'V_VP9', width, height, frameRate: fps },
      });

      const encoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (err) => {
          throw err;
        },
      });

      encoder.configure({
        codec: 'vp09.00.31.08',
        width,
        height,
        bitrate,
        framerate: fps,
      });

      for (let i = 0; i < totalFrames; i++) {
        if (signal.aborted) {
          encoder.close();
          if (fileWritable) await fileWritable.abort();
          onProgress({
            frame: i,
            totalFrames,
            percent: Math.round((i / totalFrames) * 100),
            elapsedSec: (performance.now() - startedAt) / 1000,
            etaSec: 0,
            stage: 'cancelled',
          });
          return { filename, cancelled: true };
        }

        const t = startTime + i / fps;
        renderCompositeFrame({
          ctx,
          width,
          height,
          playhead: t,
          tracks,
          clips,
          assets,
          settings: projectSettings,
          drawGuides: false,
        });

        const frame = new VideoFrame(canvas, {
          timestamp: Math.round((i / fps) * 1_000_000),
          duration: Math.round((1 / fps) * 1_000_000),
        });
        encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
        frame.close();

        if (encoder.encodeQueueSize > 8) {
          await encoder.flush();
        }

        if (i % 4 === 0 || i === totalFrames - 1) {
          const elapsed = (performance.now() - startedAt) / 1000;
          const rate = Math.max(0.1, (i + 1) / Math.max(0.01, elapsed));
          onProgress({
            frame: i + 1,
            totalFrames,
            percent: Math.min(99, Math.round(((i + 1) / totalFrames) * 100)),
            elapsedSec: elapsed,
            etaSec: Math.max(0, (totalFrames - i - 1) / rate),
            stage: 'encoding',
          });
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      await encoder.flush();
      encoder.close();
      muxer.finalize();

      let bytesWritten: number | undefined;
      if (fileWritable) {
        await fileWritable.close();
      } else {
        const buffer = (target as WebmArrayBufferTarget).buffer;
        bytesWritten = buffer.byteLength;
        triggerBlobDownload(new Blob([buffer], { type: 'video/webm' }), filename);
      }

      onProgress({
        frame: totalFrames,
        totalFrames,
        percent: 100,
        elapsedSec: (performance.now() - startedAt) / 1000,
        etaSec: 0,
        stage: 'done',
      });
      return { filename, bytesWritten };
    }
  }

  // Fallback: MediaRecorder realtime capture for browsers without WebCodecs
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  recorder.start();
  for (let i = 0; i < totalFrames; i++) {
    if (signal.aborted) break;
    const t = startTime + i / fps;
    renderCompositeFrame({
      ctx,
      width,
      height,
      playhead: t,
      tracks,
      clips,
      assets,
      settings: projectSettings,
      drawGuides: false,
    });
    if (i % 4 === 0) {
      onProgress({
        frame: i + 1,
        totalFrames,
        percent: Math.min(99, Math.round(((i + 1) / totalFrames) * 100)),
        elapsedSec: (performance.now() - startedAt) / 1000,
        etaSec: 0,
        stage: 'encoding',
      });
    }
    await new Promise((r) => setTimeout(r, Math.round(1000 / fps)));
  }

  const blob = await new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    recorder.stop();
  });

  if (!signal.aborted) {
    triggerBlobDownload(blob, `${safeName}.webm`);
    onProgress({
      frame: totalFrames,
      totalFrames,
      percent: 100,
      elapsedSec: (performance.now() - startedAt) / 1000,
      etaSec: 0,
      stage: 'done',
    });
  }
  return { filename: `${safeName}.webm`, bytesWritten: blob.size };
}
