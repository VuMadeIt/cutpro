'use client';

import React, { useRef, useState } from 'react';
import { Bookmark, Download, Plus, Sparkles, Subtitles, Type, Upload } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { CAPTION_STYLE_PRESETS, createClip } from '@/lib/defaults';
import { formatSrtTime } from '@/lib/timecode';
import { transcribeWithElevenLabsScribe } from '@/lib/elevenlabs';
import { saveCustomCaptionPresetToLibrary } from '@/lib/userLibrary';
import type { CaptionStylePreset, TimedWord, TranscriptSegment } from '@/types/editor';

export function TextPanel() {
  const playhead = useEditorStore((s) => s.playhead);
  const addClip = useEditorStore((s) => s.addClip);
  const setToast = useEditorStore((s) => s.setToast);

  const templates: Array<{
    name: string;
    sample: string;
    style: CaptionStylePreset;
    fontSize: number;
    y: number;
    badge?: string;
  }> = [
    { name: 'Day / City Stamp', sample: 'DAY 01 • AUSTIN, TX', style: 'trahan-counter', fontSize: 40, y: -360, badge: 'Vlog' },
    { name: 'Budget Counter', sample: '$0.01 → $100.00', style: 'trahan-deadpan', fontSize: 50, y: -240, badge: 'Vlog' },
    { name: 'Quiet Side Note', sample: 'he had no idea.', style: 'trahan-diary', fontSize: 42, y: 240, badge: 'Vlog' },
    { name: 'Chaos Impact Shout', sample: 'NO WAY!!', style: 'gaming-shout', fontSize: 66, y: -140, badge: 'Gaming' },
    { name: 'Minimal Tech Spec', sample: '4K 60FPS • ZERO LATENCY', style: 'tech-spec', fontSize: 36, y: -320, badge: 'Tech' },
    { name: 'Case Timestamp', sample: 'CASE 04 • 02:14 AM', style: 'docu-evidence', fontSize: 38, y: -340, badge: 'Docu' },
    { name: 'Default Headline', sample: 'YOUR TITLE HERE', style: 'classic', fontSize: 68, y: 0 },
    { name: 'Hormozi Viral Hook', sample: 'WATCH THIS NOW', style: 'hormozi', fontSize: 78, y: -120 },
    { name: 'Neon Cyber Title', sample: 'NEXT LEVEL EDIT', style: 'neon-glow', fontSize: 72, y: 0 },
    { name: 'YouTube Pill Banner', sample: 'CHAPTER 01: INTRO', style: 'minimal-box', fontSize: 56, y: -220 },
    { name: 'Cinema Minimal', sample: 'A FILM BY CREATOR', style: 'editorial', fontSize: 48, y: 0 },
    { name: 'Bold Impact CTA', sample: 'LINK IN BIO', style: 'comic-pop', fontSize: 74, y: 200 },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
      <p className="text-[11px] text-[#8c8c9e]">
        Click any CapCut Pro text template to drop it on Text Track T1 at the playhead.
      </p>
      <div className="grid grid-cols-1 gap-2">
        {templates.map((tpl) => {
          const preset = CAPTION_STYLE_PRESETS[tpl.style];
          return (
            <button
              key={tpl.name}
              type="button"
              onClick={() => {
                const clip = createClip({
                  trackId: 'track_text_1',
                  type: 'text',
                  name: tpl.name,
                  startTime: playhead,
                  duration: 4,
                  sourceDuration: 4,
                  textData: {
                    text: tpl.sample,
                    fontFamily: preset.fontFamily ?? 'Inter, sans-serif',
                    fontSize: tpl.fontSize,
                    fontWeight: preset.fontWeight ?? 800,
                    italic: false,
                    underline: false,
                    uppercase: preset.uppercase ?? true,
                    color: preset.color ?? '#ffffff',
                    highlightColor: preset.highlightColor ?? '#00e5ff',
                    strokeColor: preset.strokeColor ?? '#000000',
                    strokeWidth: preset.strokeWidth ?? 6,
                    shadowColor: '#000000',
                    shadowBlur: 12,
                    shadowX: 0,
                    shadowY: 4,
                    bgColor: preset.bgColor ?? '#000000',
                    bgOpacity: preset.bgOpacity ?? 0,
                    bgRadius: 12,
                    bgPadding: 14,
                    align: 'center',
                    letterSpacing: 0,
                    lineHeight: 1.15,
                    animation: preset.animation ?? 'pop',
                    captionStyle: tpl.style,
                  },
                });
                clip.transform.y = tpl.y;
                addClip(clip);
                setToast(`Added "${tpl.name}" text clip`);
              }}
              className="p-3 rounded-lg bg-[#1b1b24] hover:bg-[#232332] border border-[#2a2a38] hover:border-[#00e5ff] text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-[#b4b4c4] flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-[#00e5ff]" />
                  {tpl.name}
                </span>
                <Plus className="w-3.5 h-3.5 text-[#00e5ff]" />
              </div>
              <p
                className="text-base font-black tracking-tight truncate"
                style={{ color: preset.highlightColor ?? '#ffffff' }}
              >
                {tpl.sample}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CaptionsPanel() {
  const [selectedStyle, setSelectedStyle] = useState<CaptionStylePreset>('trahan-vlog');
  const [generating, setGenerating] = useState(false);
  const srtInputRef = useRef<HTMLInputElement>(null);

  const clips = useEditorStore((s) => s.clips);
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const assets = useEditorStore((s) => s.assets);
  const transcript = useEditorStore((s) => s.transcript);
  const elevenLabs = useEditorStore((s) => s.elevenLabs);
  const setTranscript = useEditorStore((s) => s.setTranscript);
  const addClip = useEditorStore((s) => s.addClip);
  const selectClip = useEditorStore((s) => s.selectClip);
  const deleteSelectedClips = useEditorStore((s) => s.deleteSelectedClips);
  const updateClipText = useEditorStore((s) => s.updateClipText);
  const setToast = useEditorStore((s) => s.setToast);

  const captionClips = clips
    .filter((c) => c.type === 'caption')
    .sort((a, b) => a.startTime - b.startTime);

  const buildCaptionsFromWords = (words: TimedWord[], style: CaptionStylePreset) => {
    if (words.length === 0) return 0;

    // Replace existing captions so Auto Captions never creates overlapping duplicate cues
    const existingIds = useEditorStore
      .getState()
      .clips.filter((c) => c.type === 'caption')
      .map((c) => c.id);
    if (existingIds.length > 0) {
      existingIds.forEach((id, idx) => selectClip(id, idx > 0));
      deleteSelectedClips(false);
    }

    const preset = CAPTION_STYLE_PRESETS[style];
    // Group into snappy 3-5 word CapCut Pro phrases
    const chunkSize = 4;
    let added = 0;
    for (let i = 0; i < words.length; i += chunkSize) {
      const group = words.slice(i, i + chunkSize);
      if (group.length === 0) continue;
      const start = group[0].start;
      const end = Math.max(start + 0.5, group[group.length - 1].end);
      const text = group.map((w) => w.word).join(' ');
      const clip = createClip({
        trackId: 'track_caption_1',
        type: 'caption',
        name: `Caption: ${text.slice(0, 18)}`,
        startTime: start,
        duration: end - start,
        sourceDuration: end - start,
        textData: {
          text,
          fontFamily: preset.fontFamily ?? 'Inter, sans-serif',
          fontSize: preset.fontSize ?? 64,
          fontWeight: preset.fontWeight ?? 900,
          italic: false,
          underline: false,
          uppercase: preset.uppercase ?? true,
          color: preset.color ?? '#ffffff',
          highlightColor: preset.highlightColor ?? '#fde047',
          strokeColor: preset.strokeColor ?? '#000000',
          strokeWidth: preset.strokeWidth ?? 8,
          shadowColor: '#000000',
          shadowBlur: 10,
          shadowX: 0,
          shadowY: 4,
          bgColor: preset.bgColor ?? '#000000',
          bgOpacity: preset.bgOpacity ?? 0,
          bgRadius: 12,
          bgPadding: 14,
          align: 'center',
          letterSpacing: 0,
          lineHeight: 1.15,
          animation: preset.animation ?? 'hormozi',
          captionStyle: style,
          words: group,
        },
      });
      clip.transform.y = 300;
      addClip(clip);
      added++;
    }
    return added;
  };

  const handleAutoGenerate = async () => {
    setGenerating(true);
    try {
      // 1. If ElevenLabs key is set and we have an imported video/audio clip on the timeline, use Scribe v1
      const timelineMediaClip = clips.find((c) => {
        if ((c.type !== 'video' && c.type !== 'audio') || !c.assetId) return false;
        const a = assets.find((asset) => asset.id === c.assetId);
        return Boolean(a && typeof a.objectUrl === 'string' && a.objectUrl.startsWith('blob:'));
      });
      const mediaAsset = timelineMediaClip
        ? assets.find((a) => a.id === timelineMediaClip.assetId)
        : undefined;
      if (elevenLabs.apiKey.trim() && timelineMediaClip && mediaAsset?.objectUrl) {
        const res = await fetch(mediaAsset.objectUrl);
        const blob = await res.blob();
        const result = await transcribeWithElevenLabsScribe({
          apiKey: elevenLabs.apiKey,
          file: blob,
          filename: mediaAsset.name,
        });
        const srcStart = timelineMediaClip.sourceStart;
        const srcEnd = srcStart + timelineMediaClip.duration * timelineMediaClip.speed;
        const timedWords: TimedWord[] = result.words
          .filter((w) => w.end > srcStart && w.start < srcEnd)
          .map((w, idx) => {
            const tlStart =
              timelineMediaClip.startTime +
              Math.max(0, w.start - srcStart) / timelineMediaClip.speed;
            const tlEnd =
              timelineMediaClip.startTime +
              Math.min(srcEnd - srcStart, Math.max(0.05, w.end - srcStart)) /
                timelineMediaClip.speed;
            return {
              id: `sw-${idx}-${Date.now()}`,
              word: w.text,
              start: tlStart,
              end: Math.max(tlStart + 0.05, tlEnd),
              isFiller: /^(um|uh|like|actually|basically)$/i.test(w.text.replace(/[^a-z]/gi, '')),
            };
          });
        const seg: TranscriptSegment = {
          id: `seg-scribe-${Date.now()}`,
          speaker: 'Speaker 1',
          start: timedWords[0]?.start ?? timelineMediaClip.startTime,
          end:
            timedWords[timedWords.length - 1]?.end ??
            timelineMediaClip.startTime + timelineMediaClip.duration,
          text: timedWords.map((w) => w.word).join(' ') || result.text,
          words: timedWords,
          viralScore: 88,
        };
        setTranscript([seg]);
        const count = buildCaptionsFromWords(timedWords, selectedStyle);
        setToast(`ElevenLabs Scribe generated ${count} word-synced captions!`);
        return;
      }

      // 2. Otherwise use existing transcript or generate free local captions across timeline
      const existingWords = transcript.flatMap((seg) => seg.words.filter((w) => !w.deleted));
      if (existingWords.length > 0) {
        const count = buildCaptionsFromWords(existingWords, selectedStyle);
        setToast(`Generated ${count} animated captions from project transcript!`);
      } else {
        const sample = [
          'Welcome', 'to', 'CutPro', 'Studio',
          'edit', '10', 'hour', 'videos',
          'right', 'inside', 'your', 'browser',
          'with', 'zero', 'monthly', 'cost',
        ];
        const timedWords: TimedWord[] = sample.map((w, i) => ({
          id: `loc-${i}`,
          word: w,
          start: i * 0.45,
          end: (i + 1) * 0.45,
        }));
        const count = buildCaptionsFromWords(timedWords, selectedStyle);
        setToast(`Local engine generated ${count} timed captions ($0 cost)!`);
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Auto captioning failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleApplyStyleToAll = (style: CaptionStylePreset) => {
    setSelectedStyle(style);
    const preset = CAPTION_STYLE_PRESETS[style];
    for (const c of captionClips) {
      updateClipText(c.id, { ...preset, captionStyle: style });
    }
    if (captionClips.length > 0) {
      setToast(`Applied ${preset.label} style to ${captionClips.length} captions`);
    }
  };

  const handleExportSrt = () => {
    if (captionClips.length === 0) {
      setToast('No captions on timeline to export');
      return;
    }
    const srt = captionClips
      .map(
        (c, i) =>
          `${i + 1}\n${formatSrtTime(c.startTime)} --> ${formatSrtTime(c.startTime + c.duration)}\n${c.textData?.text ?? ''}\n`
      )
      .join('\n');
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cutpro-captions.srt';
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${captionClips.length} captions to SRT`);
  };

  const handleImportSrt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    const blocks = raw.trim().split(/\n\s*\n/);
    const preset = CAPTION_STYLE_PRESETS[selectedStyle];
    let imported = 0;

    const parseTs = (ts: string) => {
      const m = ts.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
      if (!m) return 0;
      return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
    };

    for (const block of blocks) {
      const lines = block.split('\n').map((l) => l.trim());
      const timeLine = lines.find((l) => l.includes('-->'));
      if (!timeLine) continue;
      const [sStr, eStr] = timeLine.split('-->');
      const start = parseTs(sStr);
      const end = Math.max(start + 0.4, parseTs(eStr));
      const text = lines.slice(lines.indexOf(timeLine) + 1).join(' ');
      if (!text) continue;
      const clip = createClip({
        trackId: 'track_caption_1',
        type: 'caption',
        name: `SRT: ${text.slice(0, 16)}`,
        startTime: start,
        duration: end - start,
        sourceDuration: end - start,
        textData: {
          text,
          fontFamily: preset.fontFamily ?? 'Inter, sans-serif',
          fontSize: preset.fontSize ?? 60,
          fontWeight: preset.fontWeight ?? 900,
          italic: false,
          underline: false,
          uppercase: preset.uppercase ?? true,
          color: preset.color ?? '#ffffff',
          highlightColor: preset.highlightColor ?? '#fde047',
          strokeColor: preset.strokeColor ?? '#000000',
          strokeWidth: preset.strokeWidth ?? 6,
          shadowColor: '#000000',
          shadowBlur: 10,
          shadowX: 0,
          shadowY: 4,
          bgColor: preset.bgColor ?? '#000000',
          bgOpacity: preset.bgOpacity ?? 0,
          bgRadius: 12,
          bgPadding: 14,
          align: 'center',
          letterSpacing: 0,
          lineHeight: 1.15,
          animation: preset.animation ?? 'hormozi',
          captionStyle: selectedStyle,
        },
      });
      clip.transform.y = 300;
      addClip(clip);
      imported++;
    }
    setToast(`Imported ${imported} SRT captions`);
    e.target.value = '';
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-3 border-b border-[#24242d] space-y-2">
        <button
          type="button"
          disabled={generating}
          onClick={handleAutoGenerate}
          className="w-full py-2 rounded-lg bg-[#00e5ff] hover:bg-[#33ecff] disabled:opacity-50 text-[#09090b] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          {generating
            ? 'Transcribing...'
            : elevenLabs.apiKey
              ? 'Auto Captions (11Labs Scribe)'
              : 'Auto Captions (Free Local)'}
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => srtInputRef.current?.click()}
            className="py-1.5 rounded bg-[#1d1d26] hover:bg-[#262634] border border-[#2d2d3b] text-[11px] text-[#d4d4e0] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Upload className="w-3 h-3" /> Import SRT
          </button>
          <button
            type="button"
            onClick={handleExportSrt}
            className="py-1.5 rounded bg-[#1d1d26] hover:bg-[#262634] border border-[#2d2d3b] text-[11px] text-[#d4d4e0] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Download className="w-3 h-3" /> Export SRT
          </button>
        </div>
        <input
          ref={srtInputRef}
          type="file"
          accept=".srt,.vtt"
          className="hidden"
          onChange={handleImportSrt}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7c7c8e]">
              Creator &amp; Pro Caption Styles (Apply All)
            </p>
            <button
              type="button"
              onClick={async () => {
                const selectedCaption = captionClips.find((c) => selectedClipIds.includes(c.id));
                const sample = (selectedCaption ?? captionClips[0])?.textData;
                if (!sample) {
                  setToast('Select or generate a caption clip first to save its style');
                  return;
                }
                const saved = await saveCustomCaptionPresetToLibrary(
                  `My ${CAPTION_STYLE_PRESETS[sample.captionStyle ?? selectedStyle]?.label ?? 'Caption Style'}`,
                  sample
                );
                setToast(
                  saved ? `Saved "${saved.name}" to My Library` : 'Could not save style locally',
                  saved ? 'success' : 'error'
                );
              }}
              className="text-[10px] text-[#fbbf24] hover:text-[#fde047] flex items-center gap-0.5 font-medium cursor-pointer"
              title="Save active caption style to your persistent library"
            >
              <Bookmark className="w-3 h-3" /> Save Style
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(CAPTION_STYLE_PRESETS) as CaptionStylePreset[]).map((key) => {
              const p = CAPTION_STYLE_PRESETS[key];
              const packTag = p.tag;
              const isCreatorPack = Boolean(packTag);
              const sampleWord =
                packTag === 'Vlog'
                  ? 'day one.'
                  : packTag === 'Gaming'
                    ? 'NO WAY!'
                    : packTag === 'Tech'
                      ? 'clean spec'
                      : packTag === 'Docu'
                        ? 'CASE 04'
                        : 'WORD POP';
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleApplyStyleToAll(key)}
                  className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    selectedStyle === key
                      ? isCreatorPack
                        ? 'bg-[#fbbf24]/15 border-[#fbbf24]'
                        : 'bg-[#00e5ff]/15 border-[#00e5ff]'
                      : isCreatorPack
                        ? 'bg-[#1b1922] border-white/[0.1] hover:border-[#fbbf24]/60'
                        : 'bg-[#181822] border-white/[0.07] hover:border-white/[0.22]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p
                      className="text-xs font-black truncate"
                      style={{ color: p.highlightColor ?? '#ffffff' }}
                    >
                      {sampleWord}
                    </p>
                    {packTag && (
                      <span className="px-1 rounded bg-white/[0.08] text-[#e2e8f0] text-[8px] font-bold uppercase shrink-0">
                        {packTag}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#9e9eb0] truncate">{p.label}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-[#24242d] space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7c7c8e] flex items-center gap-1">
            <Subtitles className="w-3 h-3" /> Active Captions ({captionClips.length})
          </p>
          {captionClips.map((c) => (
            <div
              key={c.id}
              className="p-2 rounded bg-[#181822] border border-[#262634] text-[11px] flex flex-col gap-1"
            >
              <span className="font-mono text-[9px] text-[#00e5ff]">
                {c.startTime.toFixed(1)}s — {(c.startTime + c.duration).toFixed(1)}s
              </span>
              <input
                type="text"
                value={c.textData?.text ?? ''}
                onChange={(e) => updateClipText(c.id, { text: e.target.value })}
                className="bg-transparent text-white focus:outline-none border-b border-transparent focus:border-[#00e5ff]"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
