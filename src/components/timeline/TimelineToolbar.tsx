'use client';

import React from 'react';
import {
  Bookmark,
  Copy,
  Flag,
  Hand,
  Layers,
  Magnet,
  Maximize2,
  MousePointer2,
  Music,
  Rewind,
  Scissors,
  Snowflake,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { formatTimecode } from '@/lib/timecode';

// Logarithmic zoom mapping: slider 0..100 maps smoothly from 0.02 px/s (10hr+) to 400 px/s (frame-level)
const MIN_PPS = 0.02;
const MAX_PPS = 400;

function ppsToSlider(pps: number): number {
  const clamped = Math.max(MIN_PPS, Math.min(MAX_PPS, pps));
  return (Math.log(clamped / MIN_PPS) / Math.log(MAX_PPS / MIN_PPS)) * 100;
}

function sliderToPps(val: number): number {
  return MIN_PPS * Math.pow(MAX_PPS / MIN_PPS, val / 100);
}

interface TimelineToolbarProps {
  onFitToView: () => void;
}

export function TimelineToolbar({ onFitToView }: TimelineToolbarProps) {
  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const playhead = useEditorStore((s) => s.playhead);
  const fps = useEditorStore((s) => s.settings.fps);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const magneticMainTrack = useEditorStore((s) => s.magneticMainTrack);
  const pixelsPerSecond = useEditorStore((s) => s.pixelsPerSecond);

  const splitClipAtTime = useEditorStore((s) => s.splitClipAtTime);
  const deleteSelectedClips = useEditorStore((s) => s.deleteSelectedClips);
  const duplicateSelectedClips = useEditorStore((s) => s.duplicateSelectedClips);
  const freezeFrameAtPlayhead = useEditorStore((s) => s.freezeFrameAtPlayhead);
  const reverseSelectedClip = useEditorStore((s) => s.reverseSelectedClip);
  const extractAudioFromSelectedClip = useEditorStore((s) => s.extractAudioFromSelectedClip);
  const createCompoundFromSelection = useEditorStore((s) => s.createCompoundFromSelection);
  const addMarker = useEditorStore((s) => s.addMarker);
  const toggleSnap = useEditorStore((s) => s.toggleSnap);
  const toggleMagneticMainTrack = useEditorStore((s) => s.toggleMagneticMainTrack);
  const setPixelsPerSecond = useEditorStore((s) => s.setPixelsPerSecond);
  const setToast = useEditorStore((s) => s.setToast);

  const hasSelection = selectedClipIds.length > 0;

  return (
    <div className="h-9 shrink-0 bg-[#16161c] border-b border-[#24242d] px-2.5 flex items-center justify-between gap-2 text-xs">
      {/* Left: NLE Edit Tools */}
      <div className="flex items-center gap-0.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTool('select')}
          title="Select Tool (V)"
          className={`p-1.5 rounded cursor-pointer ${
            activeTool === 'select'
              ? 'bg-[#00e5ff]/20 text-[#00e5ff]'
              : 'text-[#9b9bac] hover:text-white hover:bg-[#24242f]'
          }`}
        >
          <MousePointer2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTool('razor')}
          title="Razor / Blade Tool (C) — click any clip to split"
          className={`p-1.5 rounded cursor-pointer ${
            activeTool === 'razor'
              ? 'bg-[#00e5ff]/20 text-[#00e5ff]'
              : 'text-[#9b9bac] hover:text-white hover:bg-[#24242f]'
          }`}
        >
          <Scissors className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTool('hand')}
          title="Hand / Pan Tool (H)"
          className={`p-1.5 rounded cursor-pointer ${
            activeTool === 'hand'
              ? 'bg-[#00e5ff]/20 text-[#00e5ff]'
              : 'text-[#9b9bac] hover:text-white hover:bg-[#24242f]'
          }`}
        >
          <Hand className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-[#282834] mx-1" />

        <button
          type="button"
          onClick={() => {
            const n = splitClipAtTime();
            setToast(n > 0 ? `Split ${n} clip${n > 1 ? 's' : ''}` : 'Place playhead inside a clip to split');
          }}
          title="Split at Playhead (B)"
          className="px-2 py-1 rounded hover:bg-[#24242f] text-[#d4d4e2] hover:text-white flex items-center gap-1 cursor-pointer"
        >
          <Scissors className="w-3.5 h-3.5 text-[#00e5ff]" />
          <span className="hidden sm:inline">Split</span>
        </button>

        <button
          type="button"
          onClick={() => deleteSelectedClips()}
          disabled={!hasSelection}
          title="Delete Selected (Del)"
          className="p-1.5 rounded hover:bg-[#24242f] disabled:opacity-30 text-[#d4d4e2] hover:text-[#f43f5e] cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => duplicateSelectedClips()}
          disabled={!hasSelection}
          title="Duplicate Clip (Ctrl+D)"
          className="p-1.5 rounded hover:bg-[#24242f] disabled:opacity-30 text-[#d4d4e2] hover:text-white cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            freezeFrameAtPlayhead();
            setToast('Inserted 3s freeze frame');
          }}
          title="Freeze Frame at Playhead"
          className="p-1.5 rounded hover:bg-[#24242f] text-[#d4d4e2] hover:text-[#38bdf8] cursor-pointer"
        >
          <Snowflake className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            reverseSelectedClip();
            setToast('Toggled reverse playback');
          }}
          disabled={!hasSelection}
          title="Reverse Selected Clip"
          className="p-1.5 rounded hover:bg-[#24242f] disabled:opacity-30 text-[#d4d4e2] hover:text-white cursor-pointer"
        >
          <Rewind className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            extractAudioFromSelectedClip();
            setToast('Extracted audio to Audio track');
          }}
          disabled={!hasSelection}
          title="Extract Audio from Video Clip"
          className="p-1.5 rounded hover:bg-[#24242f] disabled:opacity-30 text-[#d4d4e2] hover:text-[#34d399] cursor-pointer"
        >
          <Music className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            createCompoundFromSelection();
            setToast('Created compound clip');
          }}
          disabled={selectedClipIds.length < 2}
          title="Create Compound Clip (select 2+ clips with Shift+Click)"
          className="p-1.5 rounded hover:bg-[#24242f] disabled:opacity-30 text-[#d4d4e2] hover:text-[#a855f7] cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            addMarker({ time: playhead, label: 'Marker', color: '#00e5ff', kind: 'manual' });
            setToast('Added marker');
          }}
          title="Add Marker (M)"
          className="p-1.5 rounded hover:bg-[#24242f] text-[#d4d4e2] hover:text-[#00e5ff] cursor-pointer"
        >
          <Flag className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Center: Live Playhead Timecode */}
      <div className="hidden lg:flex items-center gap-2 font-mono text-[11px] text-[#00e5ff] bg-[#101014] px-2.5 py-1 rounded border border-[#24242d]">
        {formatTimecode(playhead, fps)}
      </div>

      {/* Right: Snapping, Magnetic Track & 10hr Logarithmic Zoom */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleMagneticMainTrack}
          title="Main Track Magnet (auto-close gaps on delete)"
          className={`p-1.5 rounded cursor-pointer ${
            magneticMainTrack
              ? 'bg-[#00e5ff]/15 text-[#00e5ff]'
              : 'text-[#7c7c8e] hover:text-white'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={toggleSnap}
          title="Magnetic Snapping (N)"
          className={`p-1.5 rounded cursor-pointer ${
            snapEnabled
              ? 'bg-[#00e5ff]/15 text-[#00e5ff]'
              : 'text-[#7c7c8e] hover:text-white'
          }`}
        >
          <Magnet className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-[#282834] mx-0.5" />

        <button
          type="button"
          onClick={() => setPixelsPerSecond(pixelsPerSecond / 1.5)}
          title="Zoom Out (-)"
          className="p-1 rounded hover:bg-[#24242f] text-[#9b9bac] hover:text-white cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <input
          aria-label="Timeline Zoom"
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={ppsToSlider(pixelsPerSecond)}
          onChange={(e) => setPixelsPerSecond(sliderToPps(Number(e.target.value)))}
          className="w-24"
        />
        <button
          type="button"
          onClick={() => setPixelsPerSecond(pixelsPerSecond * 1.5)}
          title="Zoom In (+)"
          className="p-1 rounded hover:bg-[#24242f] text-[#9b9bac] hover:text-white cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onFitToView}
          title="Fit Full Timeline to View (works up to 10hr+)"
          className="p-1 rounded hover:bg-[#24242f] text-[#9b9bac] hover:text-white cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
