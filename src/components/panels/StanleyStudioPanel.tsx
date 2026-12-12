'use client';

import React, { useMemo, useState } from 'react';
import { Flame, Scissors, Sparkles, VolumeX, Zap } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { formatTimecode } from '@/lib/timecode';

export function StanleyStudioPanel() {
  const [silenceThreshold, setSilenceThreshold] = useState(0.6);

  const transcript = useEditorStore((s) => s.transcript);
  const playhead = useEditorStore((s) => s.playhead);
  const toggleWordDeleted = useEditorStore((s) => s.toggleTranscriptWordDeleted);
  const applyTranscriptDeletions = useEditorStore((s) => s.applyTranscriptDeletionsToTimeline);
  const rippleDeleteRanges = useEditorStore((s) => s.rippleCutTimeRanges);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const setAspectRatio = useEditorStore((s) => s.setAspectRatio);
  const addMarker = useEditorStore((s) => s.addMarker);
  const setToast = useEditorStore((s) => s.setToast);

  const stats = useMemo(() => {
    let totalWords = 0;
    let fillerWords = 0;
    let deletedWords = 0;
    let deletedSeconds = 0;
    const fillerIds: Array<{ segId: string; wordId: string }> = [];
    const silences: Array<{ start: number; end: number }> = [];

    let prevEnd = 0;
    for (const seg of transcript) {
      for (const w of seg.words) {
        totalWords++;
        if (w.isFiller && !w.deleted) {
          fillerWords++;
          fillerIds.push({ segId: seg.id, wordId: w.id });
        }
        if (w.deleted) {
          deletedWords++;
          deletedSeconds += Math.max(0, w.end - w.start);
        }
        if (prevEnd > 0 && w.start - prevEnd >= silenceThreshold) {
          silences.push({ start: prevEnd + 0.08, end: w.start - 0.08 });
        }
        prevEnd = Math.max(prevEnd, w.end);
      }
    }
    return { totalWords, fillerWords, deletedWords, deletedSeconds, fillerIds, silences };
  }, [transcript, silenceThreshold]);

  const highlights = useMemo(
    () =>
      [...transcript]
        .filter((s) => (s.viralScore ?? 0) >= 75)
        .sort((a, b) => (b.viralScore ?? 0) - (a.viralScore ?? 0)),
    [transcript]
  );

  const handleMarkFillers = () => {
    if (stats.fillerIds.length === 0) {
      setToast('No remaining filler words detected');
      return;
    }
    for (const f of stats.fillerIds) {
      toggleWordDeleted(f.segId, f.wordId);
    }
    setToast(`Marked ${stats.fillerIds.length} filler words — click "Ripple Cut" to remove`);
  };

  const handleCutSilences = () => {
    if (stats.silences.length === 0) {
      setToast(`No pauses longer than ${silenceThreshold.toFixed(1)}s found`);
      return;
    }
    rippleDeleteRanges(stats.silences);
    const saved = stats.silences.reduce((acc, r) => acc + (r.end - r.start), 0);
    setToast(`Removed ${stats.silences.length} silent gaps (${saved.toFixed(1)}s tightened)`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Stanley Quick AI Actions */}
      <div className="p-2.5 border-b border-[#24242d] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#00e5ff]" />
            Stanley Studio AI
          </span>
          <span className="text-[10px] font-mono text-[#00e5ff]">
            {stats.totalWords} words
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleMarkFillers}
            className="py-1.5 px-2 rounded-lg bg-[#1d1d28] hover:bg-[#272738] border border-[#2d2d40] text-[10px] font-medium text-[#fde047] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Zap className="w-3 h-3" />
            Fillers ({stats.fillerWords})
          </button>
          <button
            type="button"
            onClick={handleCutSilences}
            className="py-1.5 px-2 rounded-lg bg-[#1d1d28] hover:bg-[#272738] border border-[#2d2d40] text-[10px] font-medium text-[#38bdf8] flex items-center justify-center gap-1 cursor-pointer"
          >
            <VolumeX className="w-3 h-3" />
            Silences ({stats.silences.length})
          </button>
        </div>

        <div className="flex items-center justify-between text-[10px] text-[#8c8c9e]">
          <span>Silence Threshold</span>
          <span className="font-mono text-white">{silenceThreshold.toFixed(1)}s</span>
        </div>
        <input
          type="range"
          min={0.2}
          max={2.0}
          step={0.1}
          value={silenceThreshold}
          onChange={(e) => setSilenceThreshold(Number(e.target.value))}
          className="w-full"
        />

        {stats.deletedWords > 0 && (
          <button
            type="button"
            onClick={() => {
              applyTranscriptDeletions();
              setToast(
                `Ripple-cut ${stats.deletedWords} words (${stats.deletedSeconds.toFixed(1)}s saved)`
              );
            }}
            className="w-full py-2 rounded-lg bg-[#f43f5e] hover:bg-[#fb7185] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5" />
            Ripple Cut {stats.deletedWords} Words (-{stats.deletedSeconds.toFixed(1)}s)
          </button>
        )}
      </div>

      {/* Scrollable Transcript & Viral Highlights */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
        {highlights.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#f97316] flex items-center gap-1">
              <Flame className="w-3 h-3" /> Viral Highlights ({highlights.length})
            </p>
            {highlights.slice(0, 3).map((seg) => (
              <div
                key={`hl-${seg.id}`}
                className="p-2 rounded-lg bg-[#1b1b24] border border-[#2a2a38] space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-[#00e5ff]">
                    {formatTimecode(seg.start, 30)} — {formatTimecode(seg.end, 30)}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#f97316]/20 text-[#fb923c] text-[9px] font-bold">
                    {seg.viralScore}/100 HOOK
                  </span>
                </div>
                <p className="text-[11px] text-[#d4d4e0] line-clamp-2">
                  {seg.words.map((w) => w.word).join(' ')}
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPlayhead(seg.start)}
                    className="flex-1 py-1 rounded bg-[#252534] hover:bg-[#303044] text-[10px] text-white cursor-pointer"
                  >
                    Jump
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAspectRatio('9:16');
                      setPlayhead(seg.start);
                      addMarker({
                        time: seg.start,
                        label: `Viral Hook (${seg.viralScore})`,
                        color: '#f97316',
                        kind: 'highlight',
                      });
                      setToast('Switched to 9:16 Shorts & marked Viral Hook!');
                    }}
                    className="flex-1 py-1 rounded bg-[#00e5ff]/15 hover:bg-[#00e5ff]/25 text-[10px] text-[#00e5ff] font-semibold cursor-pointer"
                  >
                    9:16 Short
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Interactive Word-Level Transcript Editor */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7c7c8e]">
            Transcript Editor (Click word to cut)
          </p>
          {transcript.length === 0 ? (
            <p className="text-[11px] text-[#6c6c7c]">
              Load the Demo Project or generate Auto Captions to edit your video by editing text.
            </p>
          ) : (
            transcript.map((seg) => (
              <div
                key={seg.id}
                className="p-2.5 rounded-lg bg-[#16161f] border border-[#242430] space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-[#00e5ff]">{seg.speaker}</span>
                  <button
                    type="button"
                    onClick={() => setPlayhead(seg.start)}
                    className="font-mono text-[#7c7c8e] hover:text-white cursor-pointer"
                  >
                    {formatTimecode(seg.start, 30)}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1 leading-relaxed">
                  {seg.words.map((w) => {
                    const isActive = playhead >= w.start && playhead <= w.end;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => toggleWordDeleted(seg.id, w.id)}
                        onDoubleClick={() => setPlayhead(w.start)}
                        title={
                          w.isFiller
                            ? 'Filler word — click to cut'
                            : 'Click to mark for ripple cut (double-click to seek)'
                        }
                        className={`px-1 py-0.5 rounded text-[11px] transition-colors cursor-pointer ${
                          w.deleted
                            ? 'bg-[#f43f5e]/20 text-[#fda4af] line-through opacity-60'
                            : isActive
                              ? 'bg-[#00e5ff] text-[#09090b] font-semibold'
                              : w.isFiller
                                ? 'bg-[#fde047]/15 text-[#fde047] border border-[#fde047]/30'
                                : 'text-[#e4e4ec] hover:bg-[#262634]'
                        }`}
                      >
                        {w.word}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
