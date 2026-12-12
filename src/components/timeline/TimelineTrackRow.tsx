'use client';

import React, { useMemo } from 'react';
import {
  Captions,
  Eye,
  EyeOff,
  Film,
  Lock,
  Music,
  SlidersHorizontal,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import type { Clip, Track } from '@/types/editor';

interface TimelineTrackHeaderProps {
  track: Track;
}

export function TimelineTrackHeader({ track }: TimelineTrackHeaderProps) {
  const toggleTrackMute = useEditorStore((s) => s.toggleTrackMute);
  const toggleTrackHide = useEditorStore((s) => s.toggleTrackHide);
  const toggleTrackLock = useEditorStore((s) => s.toggleTrackLock);
  const removeTrack = useEditorStore((s) => s.removeTrack);

  const Icon =
    track.type === 'video'
      ? Film
      : track.type === 'audio'
        ? Music
        : track.type === 'text'
          ? Type
          : track.type === 'caption'
            ? Captions
            : track.type === 'sticker'
              ? Sticker
              : track.type === 'adjustment'
                ? SlidersHorizontal
                : Sparkles;

  return (
    <div
      style={{ height: `${track.height}px` }}
      className={`px-2 border-b border-[#20202a] flex items-center justify-between gap-1 text-[11px] shrink-0 ${
        track.isMain ? 'bg-[#1a1c24]' : 'bg-[#14141a]'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <Icon
          className={`w-3.5 h-3.5 shrink-0 ${
            track.isMain ? 'text-[#00e5ff]' : 'text-[#8c8c9e]'
          }`}
        />
        <span className="truncate font-medium text-[#d4d4e2]" title={track.name}>
          {track.name}
        </span>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        {(track.type === 'video' || track.type === 'audio') && (
          <button
            type="button"
            onClick={() => toggleTrackMute(track.id)}
            title={track.muted ? 'Unmute track' : 'Mute track'}
            className={`p-1 rounded hover:bg-[#262634] cursor-pointer ${
              track.muted ? 'text-[#f43f5e]' : 'text-[#7c7c8e] hover:text-white'
            }`}
          >
            {track.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
          </button>
        )}
        {track.type !== 'audio' && (
          <button
            type="button"
            onClick={() => toggleTrackHide(track.id)}
            title={track.hidden ? 'Show track' : 'Hide track'}
            className={`p-1 rounded hover:bg-[#262634] cursor-pointer ${
              track.hidden ? 'text-[#f59e0b]' : 'text-[#7c7c8e] hover:text-white'
            }`}
          >
            {track.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => toggleTrackLock(track.id)}
          title={track.locked ? 'Unlock track' : 'Lock track'}
          className={`p-1 rounded hover:bg-[#262634] cursor-pointer ${
            track.locked ? 'text-[#00e5ff]' : 'text-[#7c7c8e] hover:text-white'
          }`}
        >
          {track.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
        </button>
        {!track.isMain && (
          <button
            type="button"
            onClick={() => removeTrack(track.id)}
            title="Remove track"
            className="p-1 rounded hover:bg-[#262634] text-[#5c5c6e] hover:text-[#f43f5e] cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

function getClipColors(clip: Clip): { bg: string; border: string; accent: string } {
  if (clip.colorTag) {
    return { bg: 'bg-[#2e1f4d]', border: 'border-[#8b5cf6]', accent: '#a855f7' };
  }
  switch (clip.type) {
    case 'video':
      return { bg: 'bg-[#1b3048]', border: 'border-[#38bdf8]/60', accent: '#38bdf8' };
    case 'audio':
      return { bg: 'bg-[#12382c]', border: 'border-[#34d399]/60', accent: '#34d399' };
    case 'text':
      return { bg: 'bg-[#422a12]', border: 'border-[#fb923c]/60', accent: '#fb923c' };
    case 'caption':
      return { bg: 'bg-[#123642]', border: 'border-[#00e5ff]/70', accent: '#00e5ff' };
    case 'sticker':
      return { bg: 'bg-[#421834]', border: 'border-[#f472b6]/60', accent: '#f472b6' };
    case 'adjustment':
    case 'effect':
      return { bg: 'bg-[#2c1c47]', border: 'border-[#a855f7]/60', accent: '#a855f7' };
    default:
      return { bg: 'bg-[#242430]', border: 'border-[#4a4a5e]', accent: '#a1a1b0' };
  }
}

interface TimelineTrackLaneProps {
  track: Track;
  clips: Clip[];
  totalWidth: number;
  scrollLeft: number;
  viewportWidth: number;
  allTracks: Track[];
}

export function TimelineTrackLane({
  track,
  clips,
  totalWidth,
  scrollLeft,
  viewportWidth,
  allTracks,
}: TimelineTrackLaneProps) {
  const pixelsPerSecond = useEditorStore((s) => s.pixelsPerSecond);
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const activeTool = useEditorStore((s) => s.activeTool);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const assets = useEditorStore((s) => s.assets);

  const selectClip = useEditorStore((s) => s.selectClip);
  const moveClip = useEditorStore((s) => s.moveClip);
  const trimClipLeft = useEditorStore((s) => s.trimClipLeft);
  const trimClipRight = useEditorStore((s) => s.trimClipRight);
  const splitClipAtTime = useEditorStore((s) => s.splitClipAtTime);
  const addAssetToTimeline = useEditorStore((s) => s.addAssetToTimeline);
  const pushHistory = useEditorStore((s) => s.pushHistory);
  const setToast = useEditorStore((s) => s.setToast);

  // Virtualization: only render clips intersecting the visible scroll viewport
  const visibleClips = useMemo(() => {
    const minT = Math.max(0, (scrollLeft - 240) / pixelsPerSecond);
    const maxT = (scrollLeft + viewportWidth + 240) / pixelsPerSecond;
    return clips.filter((c) => c.startTime + c.duration >= minT && c.startTime <= maxT);
  }, [clips, scrollLeft, viewportWidth, pixelsPerSecond]);

  const snapTime = (rawTime: number, excludeClipId: string): number => {
    if (!snapEnabled) return Math.max(0, rawTime);
    const state = useEditorStore.getState();
    const thresholdSec = 8 / pixelsPerSecond;
    const snapPoints: number[] = [0, state.playhead];
    for (const c of state.clips) {
      if (c.id === excludeClipId) continue;
      snapPoints.push(c.startTime, c.startTime + c.duration);
    }
    for (const m of state.markers) {
      snapPoints.push(m.time);
    }
    let best = rawTime;
    let bestDist = thresholdSec;
    for (const pt of snapPoints) {
      const d = Math.abs(rawTime - pt);
      if (d < bestDist) {
        bestDist = d;
        best = pt;
      }
    }
    return Math.max(0, best);
  };

  const handleClipMouseDown = (e: React.MouseEvent, clip: Clip) => {
    if (activeTool === 'hand') return;
    e.stopPropagation();
    if (track.locked) return;

    // Razor tool: instant split at clicked timestamp!
    if (activeTool === 'razor') {
      const rect = e.currentTarget.getBoundingClientRect();
      const offsetPx = e.clientX - rect.left;
      const splitT = clip.startTime + offsetPx / pixelsPerSecond;
      const count = splitClipAtTime(splitT, clip.id);
      if (count > 0) setToast('Split clip');
      return;
    }

    selectClip(clip.id, e.shiftKey || e.metaKey || e.ctrlKey);

    const startX = e.clientX;
    const startY = e.clientY;
    const origStart = clip.startTime;
    const origTrackIndex = allTracks.findIndex((t) => t.id === clip.trackId);
    let pushed = false;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!pushed && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
        pushHistory();
        pushed = true;
      }
      const nextRaw = origStart + dx / pixelsPerSecond;
      const snapped = snapTime(nextRaw, clip.id);

      // Vertical track switching for compatible tracks
      const trackDelta = Math.round(dy / 48);
      let nextTrackId = clip.trackId;
      if (trackDelta !== 0) {
        const candidateIdx = Math.max(0, Math.min(allTracks.length - 1, origTrackIndex + trackDelta));
        const candidate = allTracks[candidateIdx];
        if (candidate && !candidate.locked && candidate.type === clip.type) {
          nextTrackId = candidate.id;
        }
      }
      moveClip(clip.id, snapped, nextTrackId);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleTrimLeft = (e: React.MouseEvent, clip: Clip) => {
    e.stopPropagation();
    if (track.locked) return;
    pushHistory();
    const startX = e.clientX;
    const origStart = clip.startTime;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const nextStart = snapTime(origStart + dx / pixelsPerSecond, clip.id);
      trimClipLeft(clip.id, nextStart);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleTrimRight = (e: React.MouseEvent, clip: Clip) => {
    e.stopPropagation();
    if (track.locked) return;
    pushHistory();
    const startX = e.clientX;
    const origDur = clip.duration;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const nextEnd = snapTime(clip.startTime + origDur + dx / pixelsPerSecond, clip.id);
      trimClipRight(clip.id, Math.max(0.1, nextEnd - clip.startTime));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      style={{ height: `${track.height}px`, width: `${totalWidth}px` }}
      onDragOver={(e) => {
        if (!track.locked) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (track.locked) return;
        const assetId = e.dataTransfer.getData('application/x-cutpro-asset');
        if (!assetId) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const dropTime = Math.max(0, (e.clientX - rect.left) / pixelsPerSecond);
        addAssetToTimeline(assetId, dropTime, track.id);
      }}
      className={`relative border-b border-[#1d1d26] ${
        track.isMain ? 'bg-[#151720]' : 'bg-[#111116]'
      } ${track.locked ? 'opacity-65' : ''}`}
    >
      {visibleClips.map((clip) => {
        const left = clip.startTime * pixelsPerSecond;
        const width = Math.max(8, clip.duration * pixelsPerSecond);
        const selected = selectedClipIds.includes(clip.id);
        const colors = getClipColors(clip);
        const asset = clip.assetId ? assets.find((a) => a.id === clip.assetId) : undefined;
        const peaks = asset?.waveformPeaks;

        // Collect all keyframe times for diamond display
        const kfTimes = new Set<number>();
        for (const list of Object.values(clip.keyframes)) {
          if (list) {
            for (const k of list) kfTimes.add(Number(k.time.toFixed(2)));
          }
        }

        return (
          <div
            key={clip.id}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => handleClipMouseDown(e, clip)}
            style={{ left: `${left}px`, width: `${width}px` }}
            className={`group absolute top-1 bottom-1 rounded-md border overflow-hidden transition-shadow ${
              colors.bg
            } ${
              selected
                ? 'border-[#00e5ff] ring-1 ring-[#00e5ff] z-10 shadow-lg'
                : `${colors.border} hover:brightness-115`
            } ${
              activeTool === 'razor'
                ? 'cursor-crosshair'
                : activeTool === 'hand'
                  ? 'cursor-grab'
                  : 'cursor-grab active:cursor-grabbing'
            }`}
          >
            {/* Audio / Video Waveform Bars */}
            {peaks && (clip.type === 'audio' || clip.type === 'video') && width > 36 && (
              <div className="absolute inset-x-0 bottom-0 h-[55%] flex items-end gap-[1px] px-1 opacity-45 pointer-events-none">
                {peaks.slice(0, Math.min(peaks.length, Math.max(8, Math.floor(width / 4)))).map((p, idx) => (
                  <div
                    key={idx}
                    style={{
                      height: `${Math.max(12, Math.round(p * 100))}%`,
                      backgroundColor: colors.accent,
                    }}
                    className="flex-1 rounded-t-[1px]"
                  />
                ))}
              </div>
            )}

            {/* Clip Header Label & Badges */}
            <div className="relative z-10 px-1.5 pt-0.5 flex items-center justify-between gap-1 pointer-events-none">
              <span className="text-[10px] font-medium text-white truncate drop-shadow">
                {clip.textData ? clip.textData.text : clip.name}
              </span>
              <div className="flex items-center gap-0.5 shrink-0">
                {clip.frozen && (
                  <span className="px-1 rounded bg-[#38bdf8]/30 text-[#7dd3fc] text-[9px] font-bold">
                    FRZ
                  </span>
                )}
                {clip.reversed && (
                  <span className="px-1 rounded bg-[#f43f5e]/30 text-[#fda4af] text-[9px] font-bold">
                    REV
                  </span>
                )}
                {clip.speed !== 1 && (
                  <span className="px-1 rounded bg-black/50 text-[#fde047] text-[9px] font-mono">
                    {clip.speed.toFixed(1)}x
                  </span>
                )}
                {clip.effects.length > 0 && (
                  <span className="px-1 rounded bg-[#8b5cf6]/40 text-[#e9d5ff] text-[9px]">
                    FX:{clip.effects.length}
                  </span>
                )}
              </div>
            </div>

            {/* Transition In / Out Badges */}
            {clip.transitionIn.type !== 'none' && (
              <div
                title={`Transition In: ${clip.transitionIn.type}`}
                className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#00e5ff]/75 pointer-events-none"
              />
            )}
            {clip.transitionOut.type !== 'none' && (
              <div
                title={`Transition Out: ${clip.transitionOut.type}`}
                className="absolute right-0 top-0 bottom-0 w-1.5 bg-[#00e5ff]/75 pointer-events-none"
              />
            )}

            {/* Keyframe Diamonds */}
            {Array.from(kfTimes).map((t) => (
              <div
                key={t}
                style={{ left: `${t * pixelsPerSecond - 3}px` }}
                className="absolute bottom-1 w-1.5 h-1.5 rotate-45 bg-[#fde047] border border-black pointer-events-none z-20"
              />
            ))}

            {/* Left & Right Trim Handles */}
            <div
              onMouseDown={(e) => handleTrimLeft(e, clip)}
              className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize bg-white/0 hover:bg-[#00e5ff]/70 transition-colors z-20"
            />
            <div
              onMouseDown={(e) => handleTrimRight(e, clip)}
              className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize bg-white/0 hover:bg-[#00e5ff]/70 transition-colors z-20"
            />
          </div>
        );
      })}
    </div>
  );
}
