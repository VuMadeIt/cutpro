'use client';

import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';

const SHORTCUTS = [
  { key: 'Space', desc: 'Play / Pause' },
  { key: 'J / K / L', desc: 'Rewind / Pause / Fast-Forward (up to 8x)' },
  { key: 'Left / Right', desc: 'Step 1 frame (Shift = 1 second)' },
  { key: 'B or Ctrl+B', desc: 'Split clip at playhead' },
  { key: 'V / C / H', desc: 'Select / Razor / Hand tool' },
  { key: 'Delete / Backspace', desc: 'Delete selected clip (Shift = Ripple delete)' },
  { key: 'Ctrl+D', desc: 'Duplicate selected clip' },
  { key: 'Ctrl+Z / Ctrl+Shift+Z', desc: 'Undo / Redo (100 levels)' },
  { key: 'M', desc: 'Add timeline marker at playhead' },
  { key: 'I / O', desc: 'Set In / Out export range points' },
  { key: 'N', desc: 'Toggle magnetic snapping' },
  { key: '+ / -', desc: 'Zoom timeline in / out (frame to 10hr+)' },
  { key: 'Ctrl+E', desc: 'Open Export dialog' },
  { key: '?', desc: 'Toggle this shortcuts sheet' },
];

export function ShortcutsModal() {
  const open = useEditorStore((s) => s.shortcutsModalOpen);
  const setOpen = useEditorStore((s) => s.setShortcutsModalOpen);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md bg-[#18181f] border border-[#2d2d3b] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#262632]">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Keyboard className="w-4 h-4 text-[#00e5ff]" />
            <span>Keyboard Shortcuts</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-[#262632] text-[#a1a1b0] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-2 max-h-[70vh] overflow-y-auto">
          {SHORTCUTS.map((s) => (
            <div key={s.key} className="flex items-center justify-between text-xs py-1">
              <span className="text-[#c8c8d4]">{s.desc}</span>
              <kbd className="px-2 py-0.5 rounded bg-[#24242f] border border-[#343445] text-[#00e5ff] font-mono text-[11px]">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
