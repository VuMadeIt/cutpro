'use client';

import React, { useRef, useState } from 'react';
import {
  Clock,
  Film,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Music,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import {
  ingestMediaFile,
  mediaPool,
  pickFilesWithStreamingAccess,
} from '@/lib/mediaPool';
import { addTenHourStressTestClip, loadDemoStudioProject } from '@/lib/demoProject';
import { formatFileSize, formatShortTime } from '@/lib/timecode';
import type { MediaType } from '@/types/editor';

export function MediaPanel() {
  const assets = useEditorStore((s) => s.assets);
  const addAsset = useEditorStore((s) => s.addAsset);
  const removeAsset = useEditorStore((s) => s.removeAsset);
  const addAssetToTimeline = useEditorStore((s) => s.addAssetToTimeline);
  const setToast = useEditorStore((s) => s.setToast);

  const [filter, setFilter] = useState<'all' | MediaType>('all');
  const [search, setSearch] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: File[], hasHandle = false) => {
    if (files.length === 0) return;
    setImporting(true);
    try {
      for (const file of files) {
        const asset = await ingestMediaFile(file, hasHandle);
        addAsset(asset);
      }
      setToast(
        `Imported ${files.length} file${files.length > 1 ? 's' : ''} (zero-copy stream)`,
        'success'
      );
    } catch {
      setToast('Failed to import one or more media files', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleImportClick = async () => {
    const win = window as unknown as { showOpenFilePicker?: unknown };
    if (typeof win.showOpenFilePicker === 'function') {
      const { files, hasHandle } = await pickFilesWithStreamingAccess();
      if (files.length > 0) {
        await handleFiles(files, hasHandle);
        return;
      }
    }
    fileInputRef.current?.click();
  };

  const filtered = assets.filter((a) => {
    if (filter !== 'all' && a.type !== filter) return false;
    if (search.trim() && !a.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div
      className="flex-1 flex flex-col min-h-0"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const dropped = Array.from(e.dataTransfer.files);
        void handleFiles(dropped, false);
      }}
    >
      {/* Header & Import Controls */}
      <div className="p-3 border-b border-[#24242d] space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-white tracking-wide">Local Media</h2>
          <span className="text-[10px] text-[#4ade80] flex items-center gap-1">
            <HardDrive className="w-3 h-3" />
            10hr+ Ready
          </span>
        </div>

        <button
          type="button"
          onClick={handleImportClick}
          disabled={importing}
          className="w-full py-2 px-3 rounded-lg bg-[#00e5ff]/15 hover:bg-[#00e5ff]/25 border border-[#00e5ff]/40 text-[#00e5ff] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{importing ? 'Probing streams...' : '+ Import Video / Audio / Image'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="video/*,audio/*,image/*"
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            void handleFiles(files, false);
            e.target.value = '';
          }}
        />

        {/* Quick Demo & 10hr Stress Test */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => loadDemoStudioProject()}
            className="py-1.5 px-2 rounded bg-[#1d1d26] hover:bg-[#272734] border border-[#2d2d3c] text-[11px] text-[#d4d4e2] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-[#00e5ff]" />
            <span>Demo Project</span>
          </button>
          <button
            type="button"
            onClick={() => addTenHourStressTestClip()}
            className="py-1.5 px-2 rounded bg-[#1d1d26] hover:bg-[#272734] border border-[#2d2d3c] text-[11px] text-[#d4d4e2] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Clock className="w-3 h-3 text-[#a855f7]" />
            <span>+ 10hr Test Clip</span>
          </button>
        </div>

        {/* Search & Filter */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6c6c7c] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search media..."
            className="w-full bg-[#1a1a22] border border-[#2a2a36] rounded-md pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-[#6c6c7c] focus:outline-none focus:border-[#00e5ff]"
          />
        </div>

        <div className="flex items-center gap-1">
          {(['all', 'video', 'audio', 'image'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`px-2 py-1 rounded text-[11px] capitalize transition-colors cursor-pointer ${
                filter === t
                  ? 'bg-[#2a2a38] text-white font-medium'
                  : 'text-[#8c8c9e] hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Asset Grid / Dropzone */}
      <div
        className={`flex-1 overflow-y-auto p-3 transition-colors ${
          isDragging ? 'bg-[#00e5ff]/10 ring-2 ring-inset ring-[#00e5ff]' : ''
        }`}
      >
        {filtered.length === 0 ? (
          <div className="h-full min-h-[180px] border border-dashed border-[#2d2d3c] rounded-xl flex flex-col items-center justify-center p-4 text-center gap-2">
            <FolderPlus className="w-7 h-7 text-[#4c4c5e]" />
            <p className="text-xs font-medium text-[#b4b4c4]">
              Drop 4K or 10-hour footage here
            </p>
            <p className="text-[11px] text-[#6c6c7c] leading-relaxed">
              Streams directly from disk via File System Access API without loading files into RAM.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map((asset) => (
              <div
                key={asset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-cutpro-asset', asset.id);
                }}
                className="group relative rounded-lg bg-[#1b1b22] border border-[#282834] hover:border-[#00e5ff]/60 overflow-hidden transition-all"
              >
                {/* Thumbnail Preview */}
                <div className="aspect-video bg-[#111116] relative flex items-center justify-center overflow-hidden">
                  {asset.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={asset.thumbnailUrl}
                      alt={asset.name}
                      className="w-full h-full object-cover"
                    />
                  ) : asset.proceduralKind ? (
                    <div
                      className={`w-full h-full flex items-center justify-center ${
                        asset.proceduralKind === 'neon-city'
                          ? 'bg-gradient-to-br from-[#0f172a] via-[#4c1d95] to-[#06b6d4]'
                          : asset.proceduralKind === 'broll-ocean'
                            ? 'bg-gradient-to-br from-[#0c4a6e] via-[#0284c7] to-[#f59e0b]'
                            : asset.type === 'audio'
                              ? 'bg-gradient-to-br from-[#064e3b] to-[#0f172a]'
                              : 'bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#0f172a]'
                      }`}
                    >
                      {asset.type === 'audio' ? (
                        <Music className="w-6 h-6 text-[#34d399]" />
                      ) : (
                        <Film className="w-6 h-6 text-white/80" />
                      )}
                    </div>
                  ) : asset.type === 'audio' ? (
                    <Music className="w-6 h-6 text-[#34d399]" />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-[#8c8c9e]" />
                  )}

                  {/* Duration badge */}
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono text-white">
                    {formatShortTime(asset.duration)}
                  </span>

                  {/* Hover actions */}
                  <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        addAssetToTimeline(asset.id);
                        setToast(`Added "${asset.name}" to timeline`);
                      }}
                      title="Add to timeline"
                      className="w-7 h-7 rounded-full bg-[#00e5ff] text-[#09090b] flex items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const inUse = useEditorStore
                          .getState()
                          .clips.some((c) => c.assetId === asset.id);
                        if (inUse) {
                          setToast('Remove timeline clips using this asset first', 'error');
                          return;
                        }
                        mediaPool.revoke(asset.id);
                        removeAsset(asset.id);
                      }}
                      title="Remove from library"
                      className="w-7 h-7 rounded-full bg-[#24242f]/90 text-[#f43f5e] flex items-center justify-center hover:bg-[#341c24] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Metadata footer */}
                <div className="p-1.5">
                  <p className="text-[11px] font-medium text-[#e4e4ec] truncate" title={asset.name}>
                    {asset.name}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-[#7c7c8e] mt-0.5">
                    <span>{asset.width ? `${asset.width}x${asset.height}` : asset.type.toUpperCase()}</span>
                    <span>{formatFileSize(asset.fileSize)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
