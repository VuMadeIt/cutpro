'use client';

import React, { useRef } from 'react';
import {
  Download,
  FolderOpen,
  HardDrive,
  HelpCircle,
  Redo2,
  Save,
  Scissors,
  Settings,
  Smartphone,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { ASPECT_RATIO_DIMENSIONS } from '@/lib/defaults';
import { saveProjectToIndexedDB } from '@/lib/storage';
import type { AspectRatioPreset, ProjectSnapshot, SafeZonePreset } from '@/types/editor';

interface TopHeaderProps {
  onLoadDemo?: () => void;
}

export function TopHeader({ onLoadDemo }: TopHeaderProps) {
  const settings = useEditorStore((s) => s.settings);
  const pastCount = useEditorStore((s) => s.past.length);
  const futureCount = useEditorStore((s) => s.future.length);
  const updateProjectSettings = useEditorStore((s) => s.updateProjectSettings);
  const setAspectRatio = useEditorStore((s) => s.setAspectRatio);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const setExportModalOpen = useEditorStore((s) => s.setExportModalOpen);
  const setSettingsModalOpen = useEditorStore((s) => s.setSettingsModalOpen);
  const setShortcutsModalOpen = useEditorStore((s) => s.setShortcutsModalOpen);
  const getSnapshot = useEditorStore((s) => s.getSnapshot);
  const loadSnapshot = useEditorStore((s) => s.loadSnapshot);
  const setToast = useEditorStore((s) => s.setToast);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleManualSave = async () => {
    const ok = await saveProjectToIndexedDB(getSnapshot());
    setToast(ok ? 'Project saved locally' : 'Could not save to IndexedDB', ok ? 'success' : 'error');
  };

  const handleExportProjectFile = () => {
    const snap = getSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${settings.name.replace(/[^a-z0-9-_]+/gi, '_') || 'project'}.cutpro.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('Exported .cutpro.json project file', 'success');
  };

  const handleImportProjectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ProjectSnapshot>;
      const validSettings =
        parsed.settings &&
        typeof parsed.settings.name === 'string' &&
        typeof parsed.settings.width === 'number' &&
        typeof parsed.settings.height === 'number' &&
        typeof parsed.settings.fps === 'number';
      const validTracks =
        Array.isArray(parsed.tracks) &&
        parsed.tracks.every(
          (t) => t && typeof t.id === 'string' && typeof t.type === 'string'
        );
      const validClips =
        Array.isArray(parsed.clips) &&
        parsed.clips.every(
          (c) =>
            c &&
            typeof c.id === 'string' &&
            typeof c.trackId === 'string' &&
            typeof c.startTime === 'number' &&
            typeof c.duration === 'number' &&
            c.transform &&
            c.colorGrade &&
            c.audio
        );
      if (!validSettings || !validTracks || !validClips) {
        throw new Error('Invalid project file');
      }
      loadSnapshot(parsed as ProjectSnapshot);
      setToast(`Loaded "${parsed.settings!.name}"`, 'success');
    } catch {
      setToast('Invalid .cutpro.json project file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <header className="h-12 shrink-0 bg-[#101016]/95 backdrop-blur-md border-b border-white/[0.06] px-3.5 flex items-center justify-between gap-2 text-xs">
      {/* Left: Brand + Project Name + File IO */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#00e5ff] via-[#38bdf8] to-[#6366f1] flex items-center justify-center text-[#09090d] font-black shadow-[0_2px_12px_rgba(0,229,255,0.28)]">
            <Scissors className="w-3.5 h-3.5 stroke-[2.6]" />
          </div>
          <span className="hidden sm:inline font-bold tracking-tight text-sm text-white">CutPro</span>
          <span className="hidden sm:inline-flex px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider rounded-md bg-[#00e5ff]/12 text-[#00e5ff] border border-[#00e5ff]/25">
            Studio
          </span>
        </div>

        <div className="h-4 w-px bg-white/[0.08] shrink-0" />

        <div className="flex items-center gap-1.5 min-w-[88px] flex-1 overflow-x-auto">
        <input
          aria-label="Project Name"
          type="text"
          value={settings.name}
          onChange={(e) => updateProjectSettings({ name: e.target.value })}
          className="bg-transparent hover:bg-[#1f1f27] focus:bg-[#1f1f27] focus:outline-none focus:ring-1 focus:ring-[#00e5ff]/60 rounded px-2 py-1 text-xs font-medium text-[#e4e4ec] w-24 sm:w-36 shrink-0 truncate"
        />

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleManualSave}
            title="Save project locally (IndexedDB)"
            className="px-2 py-1 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white flex items-center gap-1 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Save</span>
          </button>
          <button
            type="button"
            onClick={handleExportProjectFile}
            title="Download .cutpro.json backup"
            className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Open .cutpro.json backup"
            className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.cutpro.json"
            className="hidden"
            onChange={handleImportProjectFile}
          />
        </div>

        {onLoadDemo && (
          <button
            type="button"
            onClick={onLoadDemo}
            className="px-2.5 py-1 rounded bg-[#1f1f2a] hover:bg-[#282838] border border-[#323244] text-[#d4d4e2] hover:text-white flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Sparkles className="w-3 h-3 text-[#00e5ff]" />
            <span>Load Demo</span>
          </button>
        )}
        </div>
      </div>

      {/* Center: Canvas Ratio, Safe Zones, 10hr Streaming Badge */}
      <div className="hidden md:flex items-center gap-2">
        <select
          aria-label="Aspect Ratio"
          value={settings.aspectRatio}
          onChange={(e) => setAspectRatio(e.target.value as AspectRatioPreset)}
          className="bg-[#1c1c24] border border-[#2c2c38] rounded px-2 py-1 text-xs text-[#e4e4ec] focus:outline-none focus:border-[#00e5ff]"
        >
          {(Object.keys(ASPECT_RATIO_DIMENSIONS) as AspectRatioPreset[]).map((ratio) => (
            <option key={ratio} value={ratio}>
              {ASPECT_RATIO_DIMENSIONS[ratio].label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 bg-[#1c1c24] border border-[#2c2c38] rounded px-2 py-1">
          <Smartphone className="w-3 h-3 text-[#8c8c9e]" />
          <select
            aria-label="Safe Zone Overlay"
            value={settings.safeZoneOverlay}
            onChange={(e) =>
              updateProjectSettings({ safeZoneOverlay: e.target.value as SafeZonePreset })
            }
            className="bg-transparent text-xs text-[#d4d4e2] focus:outline-none"
          >
            <option value="none">No Safe Zone</option>
            <option value="tiktok">TikTok Safe Zone</option>
            <option value="reels">IG Reels Safe Zone</option>
            <option value="shorts">YT Shorts Safe Zone</option>
            <option value="youtube">YouTube 16:9 Safe</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() =>
            updateProjectSettings({ autoReframeEnabled: !settings.autoReframeEnabled })
          }
          title="Auto Reframe keeps the subject centered when switching aspect ratios"
          className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
            settings.autoReframeEnabled
              ? 'bg-[#00e5ff]/15 border-[#00e5ff]/50 text-[#00e5ff]'
              : 'bg-[#1c1c24] border-[#2c2c38] text-[#9b9bac] hover:text-white'
          }`}
        >
          Auto Reframe
        </button>

        <div
          title="Streaming engine active: zero-copy File handles + virtualized timeline for 10hr+ footage"
          className="hidden xl:flex items-center gap-1 px-2 py-1 rounded bg-[#18221e] border border-[#22c55e]/30 text-[#4ade80] text-[11px]"
        >
          <HardDrive className="w-3 h-3" />
          <span>10hr+ Stream</span>
        </div>
      </div>

      {/* Right: Undo/Redo, Shortcuts, Settings, Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={undo}
          disabled={pastCount === 0}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded hover:bg-[#22222c] disabled:opacity-35 text-[#c8c8d4] transition-colors"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={futureCount === 0}
          title="Redo (Ctrl+Shift+Z)"
          className="p-1.5 rounded hover:bg-[#22222c] disabled:opacity-35 text-[#c8c8d4] transition-colors"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-[#262632] mx-0.5" />

        <button
          type="button"
          onClick={() => setShortcutsModalOpen(true)}
          title="Keyboard Shortcuts (?)"
          className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white transition-colors"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setSettingsModalOpen(true)}
          title="Settings & ElevenLabs BYOK"
          className="p-1.5 rounded hover:bg-[#22222c] text-[#a1a1b0] hover:text-white transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setExportModalOpen(true)}
          className="ml-1 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#00e5ff] to-[#38bdf8] hover:from-[#38ecff] hover:to-[#60a5fa] text-[#09090d] font-bold text-xs flex items-center gap-1.5 shadow-[0_0_20px_rgba(0,229,255,0.28)] transition-all cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
