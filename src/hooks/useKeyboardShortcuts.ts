'use client';

import { useEffect } from 'react';
import { useEditorStore } from '@/store/editorStore';

export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditingInput) return;

      const state = useEditorStore.getState();
      const mod = e.metaKey || e.ctrlKey;

      // Undo / Redo
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        state.undo();
        state.setToast('Undo');
        return;
      }
      if ((mod && e.key.toLowerCase() === 'z' && e.shiftKey) || (mod && e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        state.redo();
        state.setToast('Redo');
        return;
      }

      // Split at playhead (Ctrl+B or B)
      if ((mod && e.key.toLowerCase() === 'b') || (!mod && e.key.toLowerCase() === 'b')) {
        e.preventDefault();
        const count = state.splitClipAtTime();
        if (count > 0) state.setToast(`Split ${count} clip${count > 1 ? 's' : ''}`);
        return;
      }

      // Duplicate (Ctrl+D)
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        state.duplicateSelectedClips();
        return;
      }

      // Export (Ctrl+E)
      if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        state.setExportModalOpen(true);
        return;
      }

      // Play / Pause (Space)
      if (e.code === 'Space') {
        e.preventDefault();
        state.togglePlay();
        return;
      }

      // J / K / L shuttle (NLE standard)
      if (!mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        state.setIsPlaying(false);
        state.setPlaybackRate(1);
        return;
      }
      if (!mod && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        if (!state.isPlaying) {
          state.setPlaybackRate(1);
          state.setIsPlaying(true);
        } else {
          state.setPlaybackRate(Math.min(8, state.playbackRate * 2));
        }
        return;
      }
      if (!mod && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        state.setPlayhead(Math.max(0, state.playhead - 2));
        return;
      }

      // Frame step Left / Right
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const step = e.shiftKey ? 1 : 1 / state.settings.fps;
        state.setPlayhead(Math.max(0, state.playhead - step));
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const step = e.shiftKey ? 1 : 1 / state.settings.fps;
        state.setPlayhead(state.playhead + step);
        return;
      }

      // Delete selected clips
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedClipIds.length > 0) {
          e.preventDefault();
          state.deleteSelectedClips(e.shiftKey ? true : undefined);
          state.setToast('Deleted clip');
        }
        return;
      }

      // Tools: V select, C razor, H hand
      if (!mod && e.key.toLowerCase() === 'v') {
        state.setActiveTool('select');
        return;
      }
      if (!mod && e.key.toLowerCase() === 'c') {
        state.setActiveTool('razor');
        return;
      }
      if (!mod && e.key.toLowerCase() === 'h') {
        state.setActiveTool('hand');
        return;
      }

      // Marker (M)
      if (!mod && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        state.addMarker({
          time: state.playhead,
          label: `Marker`,
          color: '#00e5ff',
          kind: 'manual',
        });
        state.setToast('Added marker');
        return;
      }

      // In / Out points (I / O)
      if (!mod && e.key.toLowerCase() === 'i') {
        state.setInOutPoints(state.playhead, state.outPoint);
        state.setToast('Set In point');
        return;
      }
      if (!mod && e.key.toLowerCase() === 'o') {
        state.setInOutPoints(state.inPoint, state.playhead);
        state.setToast('Set Out point');
        return;
      }

      // Snap toggle (N)
      if (!mod && e.key.toLowerCase() === 'n') {
        state.toggleSnap();
        return;
      }

      // Zoom In / Out (= / -)
      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        state.setPixelsPerSecond(state.pixelsPerSecond * 1.35);
        return;
      }
      if (e.key === '-') {
        e.preventDefault();
        state.setPixelsPerSecond(state.pixelsPerSecond / 1.35);
        return;
      }

      // Shortcuts modal (?)
      if (e.key === '?') {
        state.setShortcutsModalOpen(!state.shortcutsModalOpen);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
