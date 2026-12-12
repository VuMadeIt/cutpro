'use client';

import React, { useEffect, useRef, useState } from 'react';
import { TopHeader } from '@/components/layout/TopHeader';
import { LeftNavRail } from '@/components/layout/LeftNavRail';
import { ShortcutsModal } from '@/components/modals/ShortcutsModal';
import { useEditorStore } from '@/store/editorStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { loadProjectFromIndexedDB, saveProjectToIndexedDB } from '@/lib/storage';

interface StudioShellProps {
  leftDrawer?: React.ReactNode;
  player?: React.ReactNode;
  inspector?: React.ReactNode;
  timeline?: React.ReactNode;
  modals?: React.ReactNode;
  onLoadDemo?: () => void;
}

export function StudioShell({
  leftDrawer,
  player,
  inspector,
  timeline,
  modals,
  onLoadDemo,
}: StudioShellProps) {
  useKeyboardShortcuts();

  const toast = useEditorStore((s) => s.toast);
  const clearToast = useEditorStore((s) => s.clearToast);
  const loadSnapshot = useEditorStore((s) => s.loadSnapshot);
  const getSnapshot = useEditorStore((s) => s.getSnapshot);

  const [timelineHeight, setTimelineHeight] = useState(290);
  const [draggingDivider, setDraggingDivider] = useState(false);
  const lastSavedJsonRef = useRef<string>('');

  // Restore saved project from IndexedDB on first mount
  useEffect(() => {
    let cancelled = false;
    loadProjectFromIndexedDB().then((snap) => {
      if (!cancelled && snap && snap.settings && Array.isArray(snap.tracks)) {
        loadSnapshot(snap);
        lastSavedJsonRef.current = JSON.stringify(snap);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadSnapshot]);

  // Auto-save every 8 seconds only when tab is active and snapshot changed
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const snap = getSnapshot();
      const serialized = JSON.stringify(snap);
      if (serialized === lastSavedJsonRef.current) return;
      lastSavedJsonRef.current = serialized;
      void saveProjectToIndexedDB(snap);
    }, 8000);
    return () => clearInterval(timer);
  }, [getSnapshot]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clearToast, 2800);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  // Resizable horizontal divider between workspace and timeline
  useEffect(() => {
    if (!draggingDivider) return;
    const onMove = (e: MouseEvent) => {
      const h = window.innerHeight - e.clientY;
      setTimelineHeight(Math.max(180, Math.min(window.innerHeight - 240, h)));
    };
    const onUp = () => setDraggingDivider(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingDivider]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#09090d] text-[#f4f4f8] overflow-hidden select-none">
      <TopHeader onLoadDemo={onLoadDemo} />

      {/* Top 3-pane workspace: Left Rail + Drawer | Center Player | Right Inspector */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <LeftNavRail />

        {/* Left Asset / Tool Drawer */}
        <aside className="w-[304px] shrink-0 bg-[#111117] border-r border-white/[0.06] flex flex-col min-h-0 overflow-hidden">
          {leftDrawer ?? (
            <div className="p-4 text-xs text-[#8c8c9e]">Studio panel loading...</div>
          )}
        </aside>

        {/* Center Video Preview Player */}
        <main className="flex-1 min-w-0 bg-[#09090d] flex flex-col min-h-0 overflow-hidden">
          {player ?? (
            <div className="flex-1 flex items-center justify-center text-xs text-[#6c6c7c]">
              Preview canvas ready
            </div>
          )}
        </main>

        {/* Right Property Inspector */}
        <aside className="w-[316px] shrink-0 bg-[#111117] border-l border-white/[0.06] flex flex-col min-h-0 overflow-hidden">
          {inspector ?? (
            <div className="p-4 text-xs text-[#8c8c9e]">Inspector ready</div>
          )}
        </aside>
      </div>

      {/* Horizontal Resize Handle */}
      <div
        role="separator"
        aria-orientation="horizontal"
        onMouseDown={() => setDraggingDivider(true)}
        className={`h-1.5 shrink-0 cursor-row-resize flex items-center justify-center transition-colors ${
          draggingDivider ? 'bg-[#00e5ff]/70' : 'bg-[#13131b] hover:bg-[#00e5ff]/35'
        }`}
      >
        <div className="w-10 h-[2px] rounded-full bg-white/[0.14]" />
      </div>

      {/* Bottom Multi-Track Timeline */}
      <section
        style={{ height: `${timelineHeight}px` }}
        className="shrink-0 bg-[#0e0e14] flex flex-col min-h-0 overflow-hidden"
      >
        {timeline ?? (
          <div className="p-4 text-xs text-[#6c6c7c]">Timeline ready</div>
        )}
      </section>

      {/* Modals & Toast */}
      <ShortcutsModal />
      {modals}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 px-3.5 py-2.5 rounded-xl text-xs font-medium shadow-2xl border backdrop-blur-xl ${
            toast.kind === 'error'
              ? 'bg-[#2a1016]/95 border-[#f43f5e]/45 text-[#fda4af]'
              : toast.kind === 'success'
                ? 'bg-[#0d2419]/95 border-[#22c55e]/45 text-[#86efac]'
                : 'bg-[#171722]/95 border-[#00e5ff]/35 text-[#f4f4f8]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
