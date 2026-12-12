'use client';

import React from 'react';
import {
  Blend,
  Bookmark,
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
  badgeTone?: 'purple' | 'amber';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'media', label: 'Media', icon: Film },
  { id: 'library', label: 'Library', icon: Bookmark, badge: 'KIT', badgeTone: 'amber' },
  { id: 'audio', label: 'Audio', icon: Music },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'captions', label: 'Captions', icon: Captions },
  { id: 'effects', label: 'Effects', icon: Sparkles },
  { id: 'transitions', label: 'Trans', icon: Blend },
  { id: 'filters', label: 'Filters', icon: Wand2 },
  { id: 'stickers', label: 'Stickers', icon: Sticker },
  { id: 'adjustments', label: 'Adjust', icon: SlidersHorizontal },
  { id: 'stanley', label: 'Stanley', icon: Zap, badge: 'AI', badgeTone: 'purple' },
];

export function LeftNavRail() {
  const activeLeftTab = useEditorStore((s) => s.activeLeftTab);
  const setActiveLeftTab = useEditorStore((s) => s.setActiveLeftTab);

  return (
    <nav
      aria-label="Studio Tool Panels"
      className="w-[66px] shrink-0 bg-[#0d0d12] border-r border-white/[0.06] flex flex-col items-center py-2.5 gap-1 overflow-y-auto"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeLeftTab === item.id;
        const isAmber = item.badgeTone === 'amber';
        const isPurple = item.badgeTone === 'purple';

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveLeftTab(item.id)}
            className={`relative w-[54px] py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              active
                ? isAmber
                  ? 'bg-[#fbbf24]/15 text-[#fbbf24] shadow-[inset_0_1px_0_rgba(251,191,36,0.25)]'
                  : isPurple
                    ? 'bg-[#8b5cf6]/20 text-[#c4b5fd] shadow-[inset_0_1px_0_rgba(139,92,246,0.3)]'
                    : 'bg-[#00e5ff]/14 text-[#00e5ff] shadow-[inset_0_1px_0_rgba(0,229,255,0.25)]'
                : isAmber
                  ? 'text-[#e2c275] hover:text-[#fbbf24] hover:bg-[#fbbf24]/10'
                  : isPurple
                    ? 'text-[#b794f4] hover:text-[#ddd6fe] hover:bg-[#8b5cf6]/12'
                    : 'text-[#84849a] hover:text-[#f4f4f8] hover:bg-white/[0.05]'
            }`}
          >
            {active && (
              <span
                className={`absolute left-0 top-2.5 bottom-2.5 w-[2.5px] rounded-r-full ${
                  isAmber ? 'bg-[#fbbf24]' : isPurple ? 'bg-[#a78bfa]' : 'bg-[#00e5ff]'
                }`}
              />
            )}
            <Icon className="w-[17px] h-[17px]" />
            <span className="text-[10px] font-medium leading-none tracking-tight">{item.label}</span>
            {item.badge && (
              <span
                className={`absolute top-1 right-1 px-1 text-[7.5px] font-extrabold rounded leading-tight ${
                  isAmber ? 'bg-[#fbbf24] text-[#09090d]' : 'bg-[#8b5cf6] text-white'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
