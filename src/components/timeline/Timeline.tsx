'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { TimelineToolbar } from '@/components/timeline/TimelineToolbar';
import { TimelineRuler } from '@/components/timeline/TimelineRuler';
import {
  TimelineTrackHeader,
  TimelineTrackLane,
} from '@/components/timeline/TimelineTrackRow';
import type { TrackType } from '@/types/editor';

export function Timeline() {
  const tracks = useEditorStore((s) => s.tracks);
  const clips = useEditorStore((s) => s.clips);
  const playhead = useEditorStore((s) => s.playhead);
  const pixelsPerSecond = useEditorStore((s) => s.pixelsPerSecond);
  const scrollLeft = useEditorStore((s) => s.scrollLeft);
  const activeTool = useEditorStore((s) => s.activeTool);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const setPixelsPerSecond = useEditorStore((s) => s.setPixelsPerSecond);
  const setScrollLeft = useEditorStore((s) => s.setScrollLeft);
  const addTrack = useEditorStore((s) => s.addTrack);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const getProjectDuration = useEditorStore((s) => s.getProjectDuration);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const headerScrollRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(1000);
  const [showAddTrackMenu, setShowAddTrackMenu] = useState(false);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateWidth = () => setViewportWidth(el.clientWidth || 1000);
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Total virtual canvas duration: project duration + generous breathing room
  const projectDuration = getProjectDuration();
  const displayDuration = Math.max(60, projectDuration * 1.25 + 15);
  // Up to 12M px covers 10+ hours even at 330 px/s without cutting off ruler/lanes
  const totalWidth = Math.max(viewportWidth + 200, Math.min(12_000_000, displayDuration * pixelsPerSecond));

  const handleViewportMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== 'hand') return;
    const el = scrollContainerRef.current;
    if (!el) return;
    e.preventDefault();
    const startX = e.clientX;
    const startScroll = el.scrollLeft;
    const onMove = (ev: MouseEvent) => {
      el.scrollLeft = Math.max(0, startScroll - (ev.clientX - startX));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleFitToView = useCallback(() => {
    const dur = Math.max(10, getProjectDuration());
    const targetPps = Math.max(0.02, Math.min(400, (viewportWidth - 80) / dur));
    setPixelsPerSecond(targetPps);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = 0;
    }
    setScrollLeft(0);
  }, [getProjectDuration, setPixelsPerSecond, setScrollLeft, viewportWidth]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
      setPixelsPerSecond(pixelsPerSecond * factor);
    }
  };

  const handleAddTrack = (type: TrackType) => {
    addTrack(type);
    setShowAddTrackMenu(false);
  };

  const playheadX = playhead * pixelsPerSecond;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#121216]">
      <TimelineToolbar onFitToView={handleFitToView} />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sticky Track Headers Column */}
        <div className="w-[172px] shrink-0 border-r border-[#24242d] bg-[#14141a] flex flex-col min-h-0">
          {/* Header corner above tracks (+ Add Track button) */}
          <div className="h-7 shrink-0 border-b border-[#24242d] px-2 flex items-center justify-between relative">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6c6c7c]">
              Tracks ({tracks.length})
            </span>
            <button
              type="button"
              onClick={() => setShowAddTrackMenu((v) => !v)}
              className="px-1.5 py-0.5 rounded bg-[#22222c] hover:bg-[#2d2d3b] text-[10px] text-[#00e5ff] flex items-center gap-0.5 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>

            {showAddTrackMenu && (
              <div className="absolute left-2 top-7 z-40 w-36 bg-[#1b1b24] border border-[#323244] rounded-lg shadow-xl py-1 text-xs">
                {(
                  [
                    ['video', 'Video / Overlay'],
                    ['audio', 'Audio / SFX'],
                    ['text', 'Text & Titles'],
                    ['caption', 'Captions'],
                    ['sticker', 'Stickers'],
                    ['adjustment', 'Adjustment Layer'],
                  ] as const
                ).map(([type, label]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleAddTrack(type)}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#2a2a38] text-[#e4e4ec] cursor-pointer"
                  >
                    + {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Scrollable Track Headers (vertical scroll synced with clip lanes) */}
          <div
            ref={headerScrollRef}
            onScroll={(e) => {
              if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTop = e.currentTarget.scrollTop;
              }
            }}
            className="flex-1 overflow-y-auto overflow-x-hidden pb-[6px]"
          >
            {tracks.map((track) => (
              <TimelineTrackHeader key={track.id} track={track} />
            ))}
          </div>
        </div>

        {/* Right Scrollable Virtualized Timeline Viewport */}
        <div
          ref={scrollContainerRef}
          onWheel={handleWheel}
          onMouseDown={handleViewportMouseDown}
          onScroll={(e) => {
            setScrollLeft(e.currentTarget.scrollLeft);
            if (headerScrollRef.current) {
              headerScrollRef.current.scrollTop = e.currentTarget.scrollTop;
            }
          }}
          onClick={() => clearSelection()}
          className={`flex-1 overflow-auto relative min-h-0 ${
            activeTool === 'hand' ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
        >
          <div style={{ width: `${totalWidth}px` }} className="relative min-h-full">
            {/* Sticky Ruler */}
            <div className="sticky top-0 z-30">
              <TimelineRuler
                totalWidth={totalWidth}
                scrollLeft={scrollLeft}
                viewportWidth={viewportWidth}
                onSeek={(t) => setPlayhead(t)}
              />
            </div>

            {/* Track Lanes */}
            <div>
              {tracks.map((track) => (
                <TimelineTrackLane
                  key={track.id}
                  track={track}
                  clips={clips.filter((c) => c.trackId === track.id)}
                  totalWidth={totalWidth}
                  scrollLeft={scrollLeft}
                  viewportWidth={viewportWidth}
                  allTracks={tracks}
                />
              ))}
            </div>

            {/* CapCut Signature Red/White Vertical Playhead Needle */}
            <div
              style={{ left: `${playheadX}px` }}
              className="absolute top-0 bottom-0 w-px bg-[#ffffff] shadow-[0_0_8px_rgba(0,229,255,0.9)] z-40 pointer-events-none"
            >
              <div className="w-2.5 h-3 -ml-[4.5px] bg-[#00e5ff] rounded-b-sm shadow" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
