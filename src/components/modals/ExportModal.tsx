'use client';

import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, Film, HardDrive, X } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import {
  exportTimelineVideo,
  resolveExportDimensions,
  type ExportProgress,
} from '@/lib/exporter';
import { formatFileSize, formatTimecode } from '@/lib/timecode';
import type { ExportSettings } from '@/types/editor';

export function ExportModal() {
  const exportModalOpen = useEditorStore((s) => s.exportModalOpen);
  const setExportModalOpen = useEditorStore((s) => s.setExportModalOpen);
  const settings = useEditorStore((s) => s.settings);
  const tracks = useEditorStore((s) => s.tracks);
  const clips = useEditorStore((s) => s.clips);
  const assets = useEditorStore((s) => s.assets);
  const inPoint = useEditorStore((s) => s.inPoint);
  const outPoint = useEditorStore((s) => s.outPoint);
  const getProjectDuration = useEditorStore((s) => s.getProjectDuration);
  const setToast = useEditorStore((s) => s.setToast);

  const [exportCfg, setExportCfg] = useState<ExportSettings>({
    filename: settings.name || 'CutPro-Export',
    format: 'mp4',
    resolution: '1080p',
    fps: 30,
    bitrateMbps: 12,
    quality: 'high',
    useStreamingDiskWrite: false,
    exportRange: 'full',
  });

  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  if (!exportModalOpen) return null;

  const projectDur = Math.max(1, getProjectDuration());
  const rangeStart = exportCfg.exportRange === 'in-out' && inPoint !== null ? inPoint : 0;
  const rangeEnd =
    exportCfg.exportRange === 'in-out' && outPoint !== null && outPoint > rangeStart
      ? outPoint
      : projectDur;
  const duration = Math.max(0.5, rangeEnd - rangeStart);
  const dims = resolveExportDimensions(exportCfg.resolution, settings.width, settings.height);
  const estBytes = Math.round(((exportCfg.bitrateMbps * 1_000_000) / 8) * duration);
  const isRunning =
    progress !== null &&
    (progress.stage === 'preparing' ||
      progress.stage === 'encoding' ||
      progress.stage === 'finalizing');

  const handleStartExport = async () => {
    setErrorMsg(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await exportTimelineVideo({
        exportSettings: exportCfg,
        projectSettings: settings,
        tracks,
        clips,
        assets,
        startTime: rangeStart,
        endTime: rangeEnd,
        signal: controller.signal,
        onProgress: setProgress,
      });
      if (!controller.signal.aborted && !res.cancelled) {
        setToast(`Exported ${res.filename} successfully!`);
      } else {
        setToast('Export cancelled');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed');
      setProgress(null);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#14141b] border border-[#2a2a38] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#24242f] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-[#00e5ff]" />
            <h2 className="text-sm font-semibold text-white">Export Video</h2>
          </div>
          <button
            type="button"
            disabled={isRunning}
            onClick={() => {
              setProgress(null);
              setErrorMsg(null);
              setExportModalOpen(false);
            }}
            className="p-1 rounded hover:bg-[#232330] disabled:opacity-40 text-[#8c8c9e] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="space-y-1">
            <label className="text-[11px] text-[#a1a1b0]">File Name</label>
            <input
              type="text"
              disabled={isRunning}
              value={exportCfg.filename}
              onChange={(e) => setExportCfg({ ...exportCfg, filename: e.target.value })}
              className="w-full bg-[#0e0e14] border border-[#2c2c38] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00e5ff]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Format</label>
              <select
                disabled={isRunning}
                value={exportCfg.format}
                onChange={(e) =>
                  setExportCfg({
                    ...exportCfg,
                    format: e.target.value as ExportSettings['format'],
                  })
                }
                className="w-full bg-[#0e0e14] border border-[#2c2c38] rounded-lg px-2 py-2 text-xs text-white"
              >
                <option value="mp4">MP4 (H.264)</option>
                <option value="webm">WebM (VP9)</option>
                <option value="srt">SRT Subtitles</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Resolution</label>
              <select
                disabled={isRunning}
                value={exportCfg.resolution}
                onChange={(e) =>
                  setExportCfg({
                    ...exportCfg,
                    resolution: e.target.value as ExportSettings['resolution'],
                  })
                }
                className="w-full bg-[#0e0e14] border border-[#2c2c38] rounded-lg px-2 py-2 text-xs text-white"
              >
                <option value="480p">480p SD</option>
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
                <option value="2k">2K 1440p</option>
                <option value="4k">4K UHD</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Frame Rate</label>
              <select
                disabled={isRunning}
                value={exportCfg.fps}
                onChange={(e) =>
                  setExportCfg({ ...exportCfg, fps: Number(e.target.value) as 24 | 25 | 30 | 60 })
                }
                className="w-full bg-[#0e0e14] border border-[#2c2c38] rounded-lg px-2 py-2 text-xs text-white"
              >
                <option value={24}>24 fps</option>
                <option value={30}>30 fps</option>
                <option value={60}>60 fps</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#a1a1b0]">Video Bitrate</span>
              <span className="font-mono text-white">{exportCfg.bitrateMbps} Mbps</span>
            </div>
            <input
              type="range"
              disabled={isRunning}
              min={2}
              max={40}
              step={1}
              value={exportCfg.bitrateMbps}
              onChange={(e) =>
                setExportCfg({ ...exportCfg, bitrateMbps: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <label className="p-2.5 rounded-xl bg-[#181822] border border-[#282838] flex items-center justify-between gap-2 cursor-pointer">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#00e5ff] shrink-0" />
              <div>
                <p className="font-medium text-white">10hr+ Streaming Disk Write</p>
                <p className="text-[10px] text-[#8c8c9e]">
                  Streams directly to local disk via File System Access API (zero RAM cap)
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              disabled={isRunning}
              checked={exportCfg.useStreamingDiskWrite}
              onChange={(e) =>
                setExportCfg({ ...exportCfg, useStreamingDiskWrite: e.target.checked })
              }
              className="accent-[#00e5ff] w-4 h-4"
            />
          </label>

          {/* Summary Row */}
          <div className="px-3 py-2 rounded-lg bg-[#0e0e14] border border-[#23232f] flex items-center justify-between text-[11px] font-mono text-[#a1a1b0]">
            <span>
              {dims.width}×{dims.height} @ {exportCfg.fps}fps
            </span>
            <span>{formatTimecode(duration, exportCfg.fps)}</span>
            <span>~{formatFileSize(estBytes)}</span>
          </div>

          {errorMsg && (
            <p className="p-2.5 rounded-lg bg-[#2c1218] border border-[#f43f5e]/40 text-[#fda4af] text-[11px]">
              {errorMsg}
            </p>
          )}

          {progress && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#00e5ff] capitalize flex items-center gap-1.5">
                  {progress.stage === 'done' && <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e]" />}
                  {progress.stage} ({progress.frame}/{progress.totalFrames} frames)
                </span>
                <span className="font-mono text-white">
                  {progress.percent}%{progress.etaSec > 0 ? ` • ETA ${progress.etaSec.toFixed(0)}s` : ''}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#1f1f2b] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#00e5ff] to-[#6366f1] transition-all"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            {isRunning ? (
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 rounded-lg bg-[#f43f5e] hover:bg-[#fb7185] text-white font-semibold cursor-pointer"
              >
                Cancel Export
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartExport}
                className="px-5 py-2 rounded-lg bg-[#00e5ff] hover:bg-[#33ecff] text-[#09090b] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
