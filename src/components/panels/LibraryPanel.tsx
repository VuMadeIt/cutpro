'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  FolderPlus,
  Image as ImageIcon,
  Music,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Star,
  Trash2,
  Type,
  Volume2,
  Zap,
} from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { CAPTION_STYLE_PRESETS, createClip } from '@/lib/defaults';
import { synthesizeAudioPresetWav } from '@/lib/audioSynth';
import { mediaPool } from '@/lib/mediaPool';
import {
  type LibraryItem,
  type LibraryItemKind,
  deleteLibraryItem,
  importFilesIntoLibrary,
  listLibraryItems,
  toggleLibraryFavorite,
} from '@/lib/userLibrary';
import type { MediaAsset } from '@/types/editor';

type FilterTab = 'all' | 'favorites' | 'audio-music' | 'audio-sfx' | 'caption-preset' | 'media-overlay';

export function LibraryPanel() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [kitPack, setKitPack] = useState<'vlog' | 'gaming' | 'tech' | 'docu'>('vlog');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [importKind, setImportKind] = useState<'audio-music' | 'audio-sfx' | 'media-overlay'>('audio-sfx');
  const [importTags, setImportTags] = useState('vlog, sfx');
  const [importing, setImporting] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const playhead = useEditorStore((s) => s.playhead);
  const tracks = useEditorStore((s) => s.tracks);
  const clips = useEditorStore((s) => s.clips);
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const addAsset = useEditorStore((s) => s.addAsset);
  const addClip = useEditorStore((s) => s.addClip);
  const updateClipText = useEditorStore((s) => s.updateClipText);
  const setKeyframe = useEditorStore((s) => s.setKeyframe);
  const setToast = useEditorStore((s) => s.setToast);

  const resolveTrackId = (preferredId: string, fallbackType: 'video' | 'audio' | 'text') => {
    return (
      tracks.find((t) => t.id === preferredId && !t.locked)?.id ??
      tracks.find((t) => t.type === fallbackType && !t.locked)?.id ??
      null
    );
  };

  const refreshLibrary = useCallback(async () => {
    const loaded = await listLibraryItems();
    setItems(loaded);
  }, []);

  useEffect(() => {
    void refreshLibrary();
  }, [refreshLibrary]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const stopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPlayingId(null);
  };

  const handlePreviewAudio = (item: LibraryItem) => {
    if (!item.blob) return;
    if (playingId === item.id) {
      stopPreview();
      return;
    }
    stopPreview();
    const url = URL.createObjectURL(item.blob);
    previewUrlRef.current = url;
    const audio = new Audio(url);
    previewAudioRef.current = audio;
    setPlayingId(item.id);
    audio.onended = () => {
      setPlayingId(null);
    };
    audio.play().catch(() => setPlayingId(null));
  };

  const handleImportFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setImporting(true);
    try {
      const created = await importFilesIntoLibrary(files, importKind, importTags);
      await refreshLibrary();
      setToast(
        created.length > 0
          ? `Saved ${created.length} item${created.length === 1 ? '' : 's'} to My Library (persisted locally)`
          : 'Could not save files to local library',
        created.length > 0 ? 'success' : 'error'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleInsertToTimeline = (item: LibraryItem) => {
    if (item.kind === 'caption-preset' && item.captionStyle) {
      const captionClips = clips.filter((c) => c.type === 'caption');
      if (captionClips.length === 0) {
        setToast('Add captions first to apply your saved style');
        return;
      }
      captionClips.forEach((c) => updateClipText(c.id, item.captionStyle!));
      setToast(`Applied "${item.name}" to ${captionClips.length} captions`, 'success');
      return;
    }

    if (!item.blob) return;
    const isOverlay = item.kind === 'media-overlay';
    const targetTrackId = resolveTrackId(
      isOverlay ? 'track_overlay_1' : 'track_audio_1',
      isOverlay ? 'video' : 'audio'
    );
    if (!targetTrackId) {
      setToast(`Add or unlock a ${isOverlay ? 'video' : 'audio'} track first`, 'error');
      return;
    }

    const objectUrl = URL.createObjectURL(item.blob);
    const dur = item.duration ?? (isOverlay ? 4 : 3);
    const asset: MediaAsset = {
      id: `asset-lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: item.name,
      type: isOverlay ? (item.mimeType?.startsWith('video/') ? 'video' : 'image') : 'audio',
      mimeType: item.mimeType || (isOverlay ? 'image/png' : 'audio/mpeg'),
      fileSize: item.fileSize ?? item.blob.size,
      width: item.width ?? 1920,
      height: item.height ?? 1080,
      fps: isOverlay ? 30 : 0,
      duration: dur,
      objectUrl,
      thumbnailUrl: isOverlay && item.mimeType?.startsWith('image/') ? objectUrl : undefined,
      waveformPeaks: item.waveformPeaks,
      createdAt: Date.now(),
    };
    mediaPool.registerFile(
      asset.id,
      new File([item.blob], item.name, { type: asset.mimeType }),
      objectUrl
    );
    addAsset(asset);
    addClip(
      createClip({
        trackId: targetTrackId,
        type: isOverlay ? 'video' : 'audio',
        name: item.name,
        assetId: asset.id,
        startTime: playhead,
        duration: dur,
        sourceDuration: dur,
      })
    );
    setToast(`Inserted "${item.name}" at ${playhead.toFixed(1)}s`, 'success');
  };

  // --- Creator Style Quick Moves (brand-free editing aesthetics) ---
  const handleDeadpanPunchIn = (withShake = false) => {
    const target =
      clips.find((c) => selectedClipIds.includes(c.id) && c.type === 'video') ??
      clips.find(
        (c) => c.type === 'video' && playhead >= c.startTime && playhead <= c.startTime + c.duration
      ) ??
      clips.find((c) => c.type === 'video');

    if (!target) {
      setToast('Add or select a video clip first');
      return;
    }
    const rel = Math.max(0.05, Math.min(target.duration - 0.35, playhead - target.startTime));
    const zoom = withShake ? 1.24 : 1.18;
    setKeyframe(target.id, 'scaleX', Math.max(0, rel - 0.05), 1, 'easeOut');
    setKeyframe(target.id, 'scaleY', Math.max(0, rel - 0.05), 1, 'easeOut');
    setKeyframe(target.id, 'scaleX', rel, zoom, 'easeOut');
    setKeyframe(target.id, 'scaleY', rel, zoom, 'easeOut');
    setKeyframe(target.id, 'scaleX', Math.min(target.duration, rel + 1.2), 1, 'easeInOut');
    setKeyframe(target.id, 'scaleY', Math.min(target.duration, rel + 1.2), 1, 'easeInOut');
    if (withShake) {
      setKeyframe(target.id, 'rotation', Math.max(0, rel - 0.05), 0, 'easeOut');
      setKeyframe(target.id, 'rotation', rel, -2.5, 'easeOut');
      setKeyframe(target.id, 'rotation', Math.min(target.duration, rel + 0.14), 2.5, 'easeOut');
      setKeyframe(target.id, 'rotation', Math.min(target.duration, rel + 0.3), 0, 'easeInOut');
    }

    const audioTrackId = resolveTrackId('track_audio_1', 'audio');
    if (audioTrackId) {
      const sfxId = withShake ? 'sfx-gaming-ping' : 'sfx-trahan-vineboom';
      const sfxName = withShake ? 'Voice Chat Ping' : 'Deadpan Boom';
      const { blob, waveform, duration } = synthesizeAudioPresetWav(sfxId);
      const objectUrl = URL.createObjectURL(blob);
      const asset: MediaAsset = {
        id: `asset-move-${Date.now()}`,
        name: sfxName,
        type: 'audio',
        mimeType: 'audio/wav',
        fileSize: blob.size,
        width: 0,
        height: 0,
        fps: 0,
        duration,
        objectUrl,
        waveformPeaks: waveform,
        createdAt: Date.now(),
      };
      addAsset(asset);
      addClip(
        createClip({
          trackId: audioTrackId,
          type: 'audio',
          name: sfxName,
          assetId: asset.id,
          startTime: target.startTime + rel,
          duration,
          sourceDuration: duration,
        })
      );
      setToast(
        withShake ? 'Added 1.24× Chaotic Shake Zoom + Ping SFX' : 'Added 1.18× Deadpan Punch-In + Boom SFX',
        'success'
      );
    } else {
      setToast(
        withShake
          ? 'Added 1.24× Chaotic Shake Zoom (no unlocked audio track for SFX)'
          : 'Added 1.18× Deadpan Punch-In (no unlocked audio track for SFX)'
      );
    }
  };

  const handleDropStamp = (
    label: string,
    text: string,
    styleKey: 'trahan-counter' | 'trahan-deadpan' | 'gaming-shout' | 'tech-spec' | 'docu-evidence',
    y: number
  ) => {
    const textTrackId = resolveTrackId('track_text_1', 'text');
    if (!textTrackId) {
      setToast('Add or unlock a Text track first', 'error');
      return;
    }
    const preset = CAPTION_STYLE_PRESETS[styleKey];
    const clip = createClip({
      trackId: textTrackId,
      type: 'text',
      name: label,
      startTime: playhead,
      duration: 3.5,
      sourceDuration: 3.5,
      textData: {
        text,
        fontFamily: preset.fontFamily ?? '"Plus Jakarta Sans", Inter, sans-serif',
        fontSize: preset.fontSize ?? 42,
        fontWeight: preset.fontWeight ?? 800,
        italic: false,
        underline: false,
        uppercase: preset.uppercase ?? false,
        color: preset.color ?? '#ffffff',
        highlightColor: preset.highlightColor ?? '#fde047',
        strokeColor: preset.strokeColor ?? '#000000',
        strokeWidth: preset.strokeWidth ?? 0,
        shadowColor: preset.shadowColor ?? 'rgba(0,0,0,0.6)',
        shadowBlur: preset.shadowBlur ?? 8,
        shadowX: 0,
        shadowY: 3,
        bgColor: preset.bgColor ?? '#111116',
        bgOpacity: preset.bgOpacity ?? 88,
        bgRadius: preset.bgRadius ?? 10,
        bgPadding: preset.bgPadding ?? 14,
        letterSpacing: 0.5,
        lineHeight: 1.15,
        align: 'center',
        animation: preset.animation ?? 'pop',
        captionStyle: styleKey,
      },
    });
    clip.transform.y = y;
    addClip(clip);
    setToast(`Dropped "${label}" on Text Track`, 'success');
  };

  const handleApplyCaptionStyle = (
    styleKey: 'trahan-vlog' | 'gaming-chaos' | 'tech-minimal' | 'docu-bold'
  ) => {
    const captionClips = clips.filter((c) => c.type === 'caption');
    if (captionClips.length === 0) {
      setToast('Generate captions first in the Captions tab');
      return;
    }
    const p = CAPTION_STYLE_PRESETS[styleKey];
    captionClips.forEach((c) =>
      updateClipText(c.id, {
        ...p,
        captionStyle: styleKey,
      })
    );
    setToast(`Styled ${captionClips.length} captions with ${p.label}`, 'success');
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (filter === 'favorites' && !it.favorite) return false;
      if (filter !== 'all' && filter !== 'favorites' && it.kind !== filter) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [items, filter, search]);

  const kindLabel = (k: LibraryItemKind) => {
    if (k === 'audio-music') return 'Song';
    if (k === 'audio-sfx') return 'SFX';
    if (k === 'caption-preset') return 'Caption';
    return 'Overlay';
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="px-3 py-2.5 border-b border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Bookmark className="w-3.5 h-3.5 text-[#fbbf24]" />
          <span className="text-xs font-semibold tracking-tight text-white">Creator Kits &amp; Library</span>
        </div>
        <span className="px-1.5 py-0.5 rounded-full bg-[#fbbf24]/15 text-[#fbbf24] text-[9px] font-bold uppercase tracking-wider">
          {items.length} Saved
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
        {/* Creator Style Kits (4 Editing Aesthetics) */}
        <section className="rounded-xl bg-gradient-to-b from-[#1a1822] to-[#14141b] border border-[#fbbf24]/25 p-2.5 space-y-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#fbbf24] flex items-center gap-1">
              <Zap className="w-3 h-3" /> Style Quick Moves
            </span>
            <span className="text-[9px] text-[#8c8c9e]">1-click</span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'vlog', label: 'Vlog' },
                { id: 'gaming', label: 'Gaming' },
                { id: 'tech', label: 'Tech' },
                { id: 'docu', label: 'Docu' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setKitPack(p.id)}
                className={`py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                  kitPack === p.id
                    ? 'bg-[#fbbf24] text-[#09090d]'
                    : 'bg-white/[0.04] text-[#9494a8] hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {kitPack === 'vlog' && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleDeadpanPunchIn(false)}
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#fbbf24]/15 border border-white/[0.07] hover:border-[#fbbf24]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Deadpan Zoom</p>
                <p className="text-[9px] text-[#9494a8]">1.18× punch + Boom</p>
              </button>
              <button
                type="button"
                onClick={() => handleApplyCaptionStyle('trahan-vlog')}
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#fbbf24]/15 border border-white/[0.07] hover:border-[#fbbf24]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Vlog Captions</p>
                <p className="text-[9px] text-[#9494a8]">Yellow word pop</p>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDropStamp('Day / City Stamp', 'DAY 01 • AUSTIN, TX', 'trahan-counter', -360)
                }
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#fbbf24]/15 border border-white/[0.07] hover:border-[#fbbf24]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Day Stamp</p>
                <p className="text-[9px] text-[#9494a8]">Top corner badge</p>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDropStamp('Budget Counter', '$0.01 → $100.00', 'trahan-deadpan', -240)
                }
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#fbbf24]/15 border border-white/[0.07] hover:border-[#fbbf24]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Budget Counter</p>
                <p className="text-[9px] text-[#9494a8]">Challenge tracker</p>
              </button>
            </div>
          )}

          {kitPack === 'gaming' && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleDeadpanPunchIn(true)}
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#ef4444]/15 border border-white/[0.07] hover:border-[#ef4444]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Chaotic Shake</p>
                <p className="text-[9px] text-[#9494a8]">1.24× tilt + Ping</p>
              </button>
              <button
                type="button"
                onClick={() => handleApplyCaptionStyle('gaming-chaos')}
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#ef4444]/15 border border-white/[0.07] hover:border-[#ef4444]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Chaos Captions</p>
                <p className="text-[9px] text-[#9494a8]">Bold red impact</p>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDropStamp('Arcade Shout', 'NO WAY!!', 'gaming-shout', -160)
                }
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#ef4444]/15 border border-white/[0.07] hover:border-[#ef4444]/45 text-left transition-all cursor-pointer col-span-2"
              >
                <p className="text-[11px] font-semibold text-white">Reaction Callout Pop</p>
                <p className="text-[9px] text-[#9494a8]">High-energy uppercase reaction badge</p>
              </button>
            </div>
          )}

          {kitPack === 'tech' && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleApplyCaptionStyle('tech-minimal')}
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#38bdf8]/15 border border-white/[0.07] hover:border-[#38bdf8]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Minimal Pill</p>
                <p className="text-[9px] text-[#9494a8]">Clean tech subtitles</p>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDropStamp('Spec Callout', '4K 60FPS • ZERO LATENCY', 'tech-spec', -320)
                }
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#38bdf8]/15 border border-white/[0.07] hover:border-[#38bdf8]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Spec Callout</p>
                <p className="text-[9px] text-[#9494a8]">Crisp mono badge</p>
              </button>
            </div>
          )}

          {kitPack === 'docu' && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleApplyCaptionStyle('docu-bold')}
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#f59e0b]/15 border border-white/[0.07] hover:border-[#f59e0b]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Docu Captions</p>
                <p className="text-[9px] text-[#9494a8]">White &amp; gold story</p>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDropStamp('Case Timestamp', 'CASE 04 • 02:14 AM', 'docu-evidence', -340)
                }
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-[#f59e0b]/15 border border-white/[0.07] hover:border-[#f59e0b]/45 text-left transition-all cursor-pointer"
              >
                <p className="text-[11px] font-semibold text-white">Case Stamp</p>
                <p className="text-[9px] text-[#9494a8]">Evidence timestamp</p>
              </button>
            </div>
          )}
        </section>

        {/* Import Your Own Assets into Persistent Library */}
        <section className="rounded-xl bg-[#16161e] border border-white/[0.07] p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#a1a1b5]">
              Build Your Library
            </span>
            <span className="text-[9px] text-[#4ade80]">Saved in Browser</span>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'audio-sfx', label: 'SFX' },
                { id: 'audio-music', label: 'Songs' },
                { id: 'media-overlay', label: 'Overlays' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setImportKind(opt.id)}
                className={`py-1 rounded-md text-[10px] font-medium transition-colors cursor-pointer ${
                  importKind === opt.id
                    ? 'bg-[#00e5ff]/15 text-[#00e5ff] border border-[#00e5ff]/40'
                    : 'bg-white/[0.03] text-[#8c8c9e] border border-transparent hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={importTags}
            onChange={(e) => setImportTags(e.target.value)}
            placeholder="Tags (e.g. trahan, pop, vlog)"
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0f0f15] border border-white/[0.08] text-[11px] text-white placeholder-[#5e5e72] focus:outline-none focus:border-[#00e5ff]/60"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (e.dataTransfer.files?.length) {
                void handleImportFiles(e.dataTransfer.files);
              }
            }}
            className={`rounded-lg border border-dashed p-3 text-center transition-all ${
              dragActive
                ? 'border-[#00e5ff] bg-[#00e5ff]/10'
                : 'border-white/[0.12] bg-white/[0.02] hover:border-white/[0.22]'
            }`}
          >
            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex flex-col items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <FolderPlus className="w-4 h-4 text-[#00e5ff]" />
              <span className="text-[11px] font-medium text-white">
                {importing ? 'Saving to Library...' : 'Import Own Songs / SFX / Overlays'}
              </span>
              <span className="text-[9px] text-[#7c7c92]">
                MP3, WAV, M4A, PNG, MP4 • Persists across sessions
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={importKind === 'media-overlay' ? 'image/*,video/*' : 'audio/*'}
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  void handleImportFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </section>

        {/* Search & Filter */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6c6c7c] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved songs, SFX, tags..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#14141c] border border-white/[0.07] text-[11px] text-white placeholder-[#5e5e72] focus:outline-none focus:border-[#00e5ff]/60"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'favorites', label: '★ Favs' },
                { id: 'audio-music', label: 'Songs' },
                { id: 'audio-sfx', label: 'SFX' },
                { id: 'caption-preset', label: 'Captions' },
                { id: 'media-overlay', label: 'Overlays' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
                  filter === f.id
                    ? 'bg-[#00e5ff] text-[#09090b] font-semibold'
                    : 'bg-white/[0.04] text-[#9494a8] hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Saved Items List */}
        <div className="space-y-1.5">
          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-center space-y-1">
              <Sparkles className="w-4 h-4 text-[#6c6c7c] mx-auto" />
              <p className="text-[11px] text-[#a1a1b5] font-medium">Your personal library is ready</p>
              <p className="text-[10px] text-[#6c6c7c]">
                Import your own MP3/WAV songs &amp; SFX above, or save custom caption styles from the Captions tab.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isAudio = item.kind === 'audio-music' || item.kind === 'audio-sfx';
              const isPlaying = playingId === item.id;
              return (
                <div
                  key={item.id}
                  className="p-2 rounded-lg bg-[#181822] hover:bg-[#1e1e2b] border border-white/[0.07] transition-colors space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    {isAudio ? (
                      <button
                        type="button"
                        onClick={() => handlePreviewAudio(item)}
                        className="w-7 h-7 rounded-full bg-[#00e5ff]/15 text-[#00e5ff] hover:bg-[#00e5ff] hover:text-[#09090b] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        title={isPlaying ? 'Stop preview' : 'Preview'}
                      >
                        {isPlaying ? (
                          <Square className="w-3 h-3 fill-current" />
                        ) : (
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        )}
                      </button>
                    ) : (
                      <div className="w-7 h-7 rounded-lg bg-[#fbbf24]/15 text-[#fbbf24] flex items-center justify-center shrink-0">
                        {item.kind === 'caption-preset' ? (
                          <Type className="w-3.5 h-3.5" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-white truncate">{item.name}</p>
                      <div className="flex items-center gap-1.5 text-[9px] text-[#7c7c92]">
                        <span className="inline-flex items-center gap-0.5">
                          {item.kind === 'audio-music' && <Music className="w-2.5 h-2.5" />}
                          {item.kind === 'audio-sfx' && <Volume2 className="w-2.5 h-2.5" />}
                          {kindLabel(item.kind)}
                        </span>
                        {item.duration != null && (
                          <span className="font-mono">{item.duration.toFixed(1)}s</span>
                        )}
                        {item.tags.slice(0, 2).map((t) => (
                          <span key={t} className="px-1 rounded bg-white/[0.05] text-[#a1a1b5]">
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        await toggleLibraryFavorite(item.id);
                        await refreshLibrary();
                      }}
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        item.favorite ? 'text-[#fbbf24]' : 'text-[#5c5c70] hover:text-[#fbbf24]'
                      }`}
                      title="Toggle favorite"
                    >
                      <Star className={`w-3.5 h-3.5 ${item.favorite ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleInsertToTimeline(item)}
                      className="px-1.5 py-1 rounded bg-[#00e5ff]/15 hover:bg-[#00e5ff] text-[#00e5ff] hover:text-[#09090b] text-[10px] font-semibold flex items-center gap-0.5 transition-colors cursor-pointer"
                      title={item.kind === 'caption-preset' ? 'Apply to all captions' : 'Insert at playhead'}
                    >
                      <Plus className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        if (playingId === item.id) stopPreview();
                        await deleteLibraryItem(item.id);
                        await refreshLibrary();
                        setToast(`Removed "${item.name}" from My Library`);
                      }}
                      className="p-1 rounded text-[#5c5c70] hover:text-[#f43f5e] transition-colors cursor-pointer"
                      title="Delete from library"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Mini waveform bar for audio items */}
                  {isAudio && item.waveformPeaks && item.waveformPeaks.length > 0 && (
                    <div className="h-4 flex items-end gap-[1.5px] px-1 opacity-75">
                      {item.waveformPeaks.slice(0, 48).map((amp, idx) => (
                        <span
                          key={idx}
                          className="flex-1 rounded-full bg-[#00e5ff]/60"
                          style={{ height: `${Math.max(18, Math.round(amp * 100))}%` }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Style chip preview for saved caption presets */}
                  {item.kind === 'caption-preset' && item.captionStyle && (
                    <div
                      className="px-2 py-1 rounded text-center text-[11px] font-bold truncate"
                      style={{
                        color: item.captionStyle.highlightColor,
                        backgroundColor:
                          item.captionStyle.bgOpacity > 0 ? item.captionStyle.bgColor : '#0e0e14',
                      }}
                    >
                      {item.captionStyle.uppercase ? 'CUSTOM CAPTION POP' : 'Custom Caption Pop'}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
