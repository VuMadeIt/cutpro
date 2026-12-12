'use client';

import React from 'react';
import {
  Blend,
  Captions,
  Film,
  Music,
  SlidersHorizontal,
  Sparkles,
  Sticker,
  Type,
  Wand2,
  Zap,
} from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import type { StudioPanelTab } from '@/types/editor';

interface NavItem {
  id: StudioPanelTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'media', label: 'Media', icon: Film },
  { id: 'audio', label: 'Audio', icon: Music },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'captions', label: 'Captions', icon: Captions },
  { id: 'effects', label: 'Effects', icon: Sparkles },
  { id: 'transitions', label: 'Transitions', icon: Blend },
  { id: 'filters', label: 'Filters', icon: Wand2 },
  { id: 'stickers', label: 'Stickers', icon: Sticker },
  { id: 'adjustments', label: 'Adjust', icon: SlidersHorizontal },
  { id: 'stanley', label: 'Stanley', icon: Zap, badge: 'AI' },
];

export function LeftNavRail() {
  const activeLeftTab = useEditorStore((s) => s.activeLeftTab);
  const setActiveLeftTab = useEditorStore((s) => s.setActiveLeftTab);

  return (
    <nav
      aria-label="Studio Tool Panels"
      className="w-[62px] shrink-0 bg-[#121216] border-r border-[#24242d] flex flex-col items-center py-2 gap-1 overflow-y-auto"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeLeftTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveLeftTab(item.id)}
            className={`relative w-[52px] py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              active
                ? 'bg-[#00e5ff]/12 text-[#00e5ff]'
                : item.id === 'stanley'
                  ? 'text-[#c084fc] hover:bg-[#8b5cf6]/15'
                  : 'text-[#8c8c9e] hover:text-white hover:bg-[#1e1e26]'
            }`}
          >
            {active && (
              <span className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r bg-[#00e5ff]" />
            )}
            <Icon className="w-4 h-4" />
            <span className="text-[10px] font-medium leading-none">{item.label}</span>
            {item.badge && (
              <span className="absolute top-1 right-1 px-1 text-[8px] font-bold rounded bg-[#8b5cf6] text-white leading-tight">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
