'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { renderCompositeFrame } from '@/lib/compositor';
import { timelineAudioPlayback } from '@/lib/audioPlayback';
import { formatTimecode } from '@/lib/timecode';

export function VideoPlayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const settings = useEditorStore((s) => s.settings);
  const playhead = useEditorStore((s) => s.playhead);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const playbackRate = useEditorStore((s) => s.playbackRate);
  const loopEnabled = useEditorStore((s) => s.loopEnabled);
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const clips = useEditorStore((s) => s.clips);
  const tracks = useEditorStore((s) => s.tracks);
  const assets = useEditorStore((s) => s.assets);

  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const setIsPlaying = useEditorStore((s) => s.setIsPlaying);
  const togglePlay = useEditorStore((s) => s.togglePlay);
  const setPlaybackRate = useEditorStore((s) => s.setPlaybackRate);
  const toggleLoop = useEditorStore((s) => s.toggleLoop);
  const updateClipTransform = useEditorStore((s) => s.updateClipTransform);
  const pushHistory = useEditorStore((s) => s.pushHistory);
  const getProjectDuration = useEditorStore((s) => s.getProjectDuration);
  const setToast = useEditorStore((s) => s.setToast);

  const [snapGuideX, setSnapGuideX] = useState(false);
  const [snapGuideY, setSnapGuideY] = useState(false);

  const totalDuration = getProjectDuration();

  // Compute preview canvas resolution (keeps 60fps smooth while preserving exact aspect ratio)
  const aspect = settings.width / Math.max(1, settings.height);
  const renderW = aspect >= 1 ? 960 : Math.round(960 * aspect);
  const renderH = aspect >= 1 ? Math.round(960 / aspect) : 960;

  // Main 60fps playback + composite render loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const state = useEditorStore.getState();
      if (state.isPlaying) {
        const dt = Math.min(0.1, (now - lastTs) / 1000) * state.playbackRate;
        const dur = state.getProjectDuration();
        const endLimit = state.outPoint ?? dur;
        const startLimit = state.inPoint ?? 0;
        let nextT = state.playhead + dt;
        if (nextT >= endLimit) {
          if (state.loopEnabled) {
            nextT = startLimit;
          } else {
            nextT = endLimit;
            state.setIsPlaying(false);
          }
        }
        state.setPlayhead(nextT);
      }
      lastTs = now;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const cur = useEditorStore.getState();
        renderCompositeFrame({
          ctx,
          width: canvas.width,
          height: canvas.height,
          playhead: cur.playhead,
          tracks: cur.tracks,
          clips: cur.clips,
          assets: cur.assets,
          settings: cur.settings,
          drawGuides: true,
        });
        timelineAudioPlayback.sync({
          isPlaying: cur.isPlaying,
          playhead: cur.playhead,
          playbackRate: cur.playbackRate,
          tracks: cur.tracks,
          clips: cur.clips,
          assets: cur.assets,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      timelineAudioPlayback.pauseAll();
    };
  }, []);

  // Re-render immediately whenever state changes while paused
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    renderCompositeFrame({
      ctx,
      width: canvas.width,
      height: canvas.height,
      playhead,
      tracks,
      clips,
      assets,
      settings,
      drawGuides: true,
    });
  }, [playhead, tracks, clips, assets, settings, renderW, renderH]);

  // Direct canvas drag-to-move selected clip
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const activeClip = clips.find(
      (c) =>
        selectedClipIds.includes(c.id) &&
        c.type !== 'audio' &&
        playhead >= c.startTime &&
        playhead <= c.startTime + c.duration
    );
    if (!activeClip) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleTo1080 = 1080 / Math.max(1, rect.height);
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = activeClip.transform.x;
    const origY = activeClip.transform.y;
    let pushed = false;

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startClientX) * scaleTo1080;
      const dy = (ev.clientY - startClientY) * scaleTo1080;
      if (!pushed && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
        pushHistory();
        pushed = true;
      }
      let nextX = Math.round(origX + dx);
      let nextY = Math.round(origY + dy);

      // Magnetic snap to center X/Y
      if (Math.abs(nextX) < 18) {
        nextX = 0;
        setSnapGuideX(true);
      } else {
        setSnapGuideX(false);
      }
      if (Math.abs(nextY) < 18) {
        nextY = 0;
        setSnapGuideY(true);
      } else {
        setSnapGuideY(false);
      }

      updateClipTransform(activeClip.id, { x: nextX, y: nextY });
    };

    const onUp = () => {
      setSnapGuideX(false);
      setSnapGuideY(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${settings.name.replace(/[^a-z0-9-_]+/gi, '_')}_frame.png`;
    a.click();
    setToast('Saved PNG frame snapshot', 'success');
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen?.();
    }
  };

  return (
    <div ref={containerRef} className="flex-1 flex flex-col min-h-0 bg-[#0d0d10]">
      {/* Viewport Header */}
      <div className="h-8 shrink-0 px-3 flex items-center justify-between border-b border-[#1c1c24] text-[11px] text-[#8c8c9e]">
        <span>Player</span>
        <span className="font-mono text-[10px] text-[#6c6c7c]">
          {settings.width}×{settings.height} • {settings.fps}fps
        </span>
      </div>

      {/* Centered Aspect-Preserving Canvas Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 relative overflow-hidden">
        <div
          style={{ aspectRatio: `${settings.width} / ${settings.height}` }}
          className="relative max-w-full max-h-full bg-black shadow-2xl ring-1 ring-[#262634] rounded-sm overflow-hidden flex items-center justify-center"
        >
          <canvas
            ref={canvasRef}
            width={renderW}
            height={renderH}
            onMouseDown={handleCanvasMouseDown}
            className="w-full h-full object-contain cursor-move block"
          />

          {/* Center Alignment Snap Guides */}
          {snapGuideX && (
            <div className="absolute top-0 bottom-0 left-1/2 w-px bg-[#00e5ff] pointer-events-none" />
          )}
          {snapGuideY && (
            <div className="absolute left-0 right-0 top-1/2 h-px bg-[#00e5ff] pointer-events-none" />
          )}

          {clips.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
              <p className="text-xs font-medium text-[#8c8c9e]">
                Import footage or click <span className="text-[#00e5ff]">Load Demo Edit</span> to begin
              </p>
            </div>
          )}
        </div>
      </div>

      {/* CapCut Transport Bar */}
      <div className="h-10 shrink-0 px-3 border-t border-[#1e1e28] bg-[#121217] flex items-center justify-between gap-2 text-xs">
        {/* Timecode */}
        <div className="font-mono text-[11px] flex items-center gap-1 min-w-[165px]">
          <span className="text-[#00e5ff]">{formatTimecode(playhead, settings.fps)}</span>
          <span className="text-[#4c4c5e]">/</span>
          <span className="text-[#8c8c9e]">{formatTimecode(totalDuration, settings.fps)}</span>
        </div>

        {/* Center Playback Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setPlayhead(0);
            }}
            title="Jump to Start"
            className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPlayhead(Math.max(0, playhead - 1 / settings.fps))}
            title="Previous Frame (Left Arrow)"
            className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            title="Play / Pause (Space)"
            className="w-8 h-8 rounded-full bg-white hover:bg-[#00e5ff] text-[#09090b] flex items-center justify-center shadow transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setPlayhead(playhead + 1 / settings.fps)}
            title="Next Frame (Right Arrow)"
            className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setPlayhead(totalDuration);
            }}
            title="Jump to End"
            className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right Preview Controls */}
        <div className="flex items-center gap-1.5 min-w-[165px] justify-end">
          <button
            type="button"
            onClick={toggleLoop}
            title="Toggle Loop"
            className={`p-1.5 rounded cursor-pointer ${
              loopEnabled ? 'bg-[#00e5ff]/20 text-[#00e5ff]' : 'text-[#8c8c9e] hover:text-white'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>

          <select
            aria-label="Playback Speed"
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            className="bg-[#1b1b24] border border-[#2a2a36] rounded px-1.5 py-0.5 text-[11px] font-mono text-[#d4d4e2]"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1.0x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2.0x</option>
            <option value={4}>4.0x</option>
          </select>

          <button
            type="button"
            onClick={handleSnapshot}
            title="Export Frame Snapshot (PNG)"
            className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            title="Fullscreen Preview"
            className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white cursor-pointer"
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
