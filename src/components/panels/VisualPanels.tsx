'use client';

import React, { useState } from 'react';
import { Sparkles, Plus } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import {
  LUT_PRESETS,
  STICKER_PRESETS,
  TRANSITIONS_CATALOG,
  VIDEO_EFFECTS_CATALOG,
} from '@/lib/visualPresets';
import { createClip } from '@/lib/defaults';

function useTargetVideoClip() {
  const clips = useEditorStore((s) => s.clips);
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const playhead = useEditorStore((s) => s.playhead);

  const selected = clips.find((c) => c.id === selectedClipIds[0] && c.type === 'video');
  if (selected) return selected;

  return clips.find(
    (c) => c.type === 'video' && playhead >= c.startTime && playhead < c.startTime + c.duration
  );
}

export function EffectsPanel() {
  const [cat, setCat] = useState<string>('All');
  const targetClip = useTargetVideoClip();
  const addClipEffect = useEditorStore((s) => s.addClipEffect);
  const setToast = useEditorStore((s) => s.setToast);

  const categories = ['All', 'Trending', 'Retro', 'Lens', 'Distort', 'Color'];
  const filtered = VIDEO_EFFECTS_CATALOG.filter((fx) => cat === 'All' || fx.category === cat);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-2.5 border-b border-[#24242d] flex gap-1 overflow-x-auto">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-2 py-1 rounded text-[10px] font-medium whitespace-nowrap cursor-pointer ${
              cat === c ? 'bg-[#00e5ff]/15 text-[#00e5ff]' : 'text-[#8c8c9e] hover:text-white'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-2.5">
        <div className="grid grid-cols-2 gap-2">
        {filtered.map((fx) => (
          <button
            key={fx.type}
            type="button"
            onClick={() => {
              if (!targetClip) {
                setToast('Select a video clip on the timeline first');
                return;
              }
              addClipEffect(targetClip.id, fx.type);
              setToast(`Applied ${fx.name} effect to ${targetClip.name}`);
            }}
            className="group rounded-lg bg-[#1b1b24] hover:bg-[#232332] border border-[#2a2a38] hover:border-[#00e5ff] overflow-hidden text-left transition-colors cursor-pointer"
          >
            <div
              className="h-14 flex items-center justify-center relative"
              style={{
                background: `radial-gradient(circle at 30% 30%, ${fx.accent}55, #101018 75%)`,
              }}
            >
              <Sparkles className="w-5 h-5 text-white/80 group-hover:scale-110 transition-transform" />
              <span className="absolute top-1 right-1 px-1 py-0.5 rounded bg-black/60 text-[8px] uppercase text-[#a1a1b0]">
                {fx.category}
              </span>
            </div>
            <div className="p-1.5">
              <p className="text-[11px] font-medium text-white truncate">{fx.name}</p>
            </div>
          </button>
        ))}
        </div>
      </div>
    </div>
  );
}

export function TransitionsPanel() {
  const [slot, setSlot] = useState<'in' | 'out'>('in');
  const [duration, setDuration] = useState(0.6);
  const targetClip = useTargetVideoClip();
  const setClipTransition = useEditorStore((s) => s.setClipTransition);
  const setToast = useEditorStore((s) => s.setToast);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-2.5 border-b border-[#24242d] space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setSlot('in')}
            className={`py-1 rounded text-[11px] font-medium cursor-pointer ${
              slot === 'in'
                ? 'bg-[#00e5ff] text-[#09090b]'
                : 'bg-[#1c1c24] text-[#9e9eb0] hover:text-white'
            }`}
          >
            Transition In
          </button>
          <button
            type="button"
            onClick={() => setSlot('out')}
            className={`py-1 rounded text-[11px] font-medium cursor-pointer ${
              slot === 'out'
                ? 'bg-[#00e5ff] text-[#09090b]'
                : 'bg-[#1c1c24] text-[#9e9eb0] hover:text-white'
            }`}
          >
            Transition Out
          </button>
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#a1a1b0]">
          <span>Duration</span>
          <span className="font-mono text-white">{duration.toFixed(1)}s</span>
        </div>
        <input
          type="range"
          min={0.2}
          max={2.5}
          step={0.1}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="w-full"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-2.5">
        <div className="grid grid-cols-2 gap-2">
        {TRANSITIONS_CATALOG.map((tr) => (
          <button
            key={tr.type}
            type="button"
            onClick={() => {
              if (!targetClip) {
                setToast('Select a video clip on the timeline first');
                return;
              }
              setClipTransition(targetClip.id, slot, { type: tr.type, duration });
              setToast(`Applied ${tr.name} (${slot.toUpperCase()}) to ${targetClip.name}`);
            }}
            className="rounded-lg bg-[#1b1b24] hover:bg-[#232332] border border-[#2a2a38] hover:border-[#00e5ff] p-2.5 text-left transition-colors cursor-pointer"
          >
            <div className="h-9 rounded bg-gradient-to-r from-[#00e5ff]/25 via-[#0b0b0f] to-[#a855f7]/25 mb-1.5 border border-[#2e2e3d]" />
            <p className="text-[11px] font-medium text-white truncate">{tr.name}</p>
            <p className="text-[9px] text-[#7c7c8e]">{tr.category}</p>
          </button>
        ))}
        </div>
      </div>
    </div>
  );
}

export function FiltersPanel() {
  const targetClip = useTargetVideoClip();
  const updateClipColorGrade = useEditorStore((s) => s.updateClipColorGrade);
  const setToast = useEditorStore((s) => s.setToast);

  return (
    <div className="flex-1 overflow-y-auto p-2.5">
      <div className="grid grid-cols-2 gap-2">
      {LUT_PRESETS.map((lut) => (
        <button
          key={lut.id}
          type="button"
          onClick={() => {
            if (!targetClip) {
              setToast('Select a video clip on the timeline first');
              return;
            }
            updateClipColorGrade(targetClip.id, { lutId: lut.id, lutIntensity: 85 });
            setToast(`Applied ${lut.name} LUT to ${targetClip.name}`);
          }}
          className={`rounded-lg bg-[#1b1b24] hover:bg-[#232332] border overflow-hidden text-left transition-colors cursor-pointer ${
            targetClip?.colorGrade.lutId === lut.id
              ? 'border-[#00e5ff]'
              : 'border-[#2a2a38] hover:border-[#00e5ff]'
          }`}
        >
          <div className="h-12 w-full" style={{ background: lut.swatch }} />
          <div className="p-1.5">
            <p className="text-[11px] font-medium text-white truncate">{lut.name}</p>
            <p className="text-[9px] text-[#7c7c8e]">{lut.category}</p>
          </div>
        </button>
      ))}
      </div>
    </div>
  );
}

export function StickersPanel() {
  const playhead = useEditorStore((s) => s.playhead);
  const tracks = useEditorStore((s) => s.tracks);
  const addClip = useEditorStore((s) => s.addClip);
  const setToast = useEditorStore((s) => s.setToast);

  const overlayTrackId =
    tracks.find((t) => t.id === 'track_overlay_1' && !t.locked)?.id ??
    tracks.find((t) => t.type === 'video' && !t.isMain && !t.locked)?.id ??
    tracks.find((t) => t.type === 'video' && !t.locked)?.id ??
    null;

  return (
    <div className="flex-1 overflow-y-auto p-2.5">
      <div className="grid grid-cols-2 gap-2">
      {STICKER_PRESETS.map((st) => (
        <button
          key={st.stickerId}
          type="button"
          onClick={() => {
            if (!overlayTrackId) {
              setToast('Unlock a video track to add stickers');
              return;
            }
            const stickerClip = createClip({
              trackId: overlayTrackId,
              type: 'sticker',
              name: st.label,
              startTime: playhead,
              duration: 3.5,
              sourceDuration: 3.5,
              stickerData: { ...st },
            });
            stickerClip.transform.y = -140;
            addClip(stickerClip);
            setToast(`Added sticker "${st.label}" at playhead`);
          }}
          className="rounded-lg bg-[#1b1b24] hover:bg-[#232332] border border-[#2a2a38] hover:border-[#00e5ff] p-2.5 flex flex-col items-center gap-1.5 cursor-pointer transition-colors"
        >
          <div
            className="w-full h-10 rounded flex items-center justify-center text-[11px] font-black tracking-wide"
            style={{
              backgroundColor: st.primaryColor,
              color: st.secondaryColor,
            }}
          >
            {st.text ?? st.kind.toUpperCase()}
          </div>
          <span className="text-[11px] font-medium text-white truncate max-w-full">
            {st.label}
          </span>
          <span className="text-[9px] text-[#7c7c8e] uppercase">{st.kind}</span>
        </button>
      ))}
      </div>
    </div>
  );
}

export function AdjustmentsPanel() {
  const targetClip = useTargetVideoClip();
  const updateClipColorGrade = useEditorStore((s) => s.updateClipColorGrade);
  const setToast = useEditorStore((s) => s.setToast);

  const recipes = [
    {
      name: 'Podcast Studio Pop',
      desc: 'Crisp skin tones, slight contrast & vignette',
      grade: { exposure: 8, contrast: 18, saturation: 12, temperature: 6, vignette: 24 },
    },
    {
      name: 'Blockbuster Teal/Orange',
      desc: 'Cinematic shadows with warm highlights',
      grade: { lutId: 'teal-orange', lutIntensity: 85, contrast: 22, vignette: 30 },
    },
    {
      name: 'Moody Netflix Doc',
      desc: 'Desaturated shadows & soft matte fade',
      grade: { exposure: -8, contrast: 15, saturation: -22, fade: 18, vignette: 35 },
    },
    {
      name: 'Crisp Viral Shorts',
      desc: 'High clarity punchy colors for Reels/TikTok',
      grade: { exposure: 10, brightness: 6, contrast: 24, saturation: 25, vignette: 10 },
    },
    {
      name: 'Vintage 35mm Film',
      desc: 'Warm Kodak tones & subtle fade',
      grade: { lutId: 'kodak-2383', lutIntensity: 80, temperature: 16, fade: 22, vignette: 28 },
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
      <p className="text-[11px] text-[#8c8c9e]">
        One-click CapCut Pro color recipes. Fine-tune every slider in the right-hand Adjust tab.
      </p>
      {recipes.map((r) => (
        <button
          key={r.name}
          type="button"
          onClick={() => {
            if (!targetClip) {
              setToast('Select a video clip on the timeline first');
              return;
            }
            updateClipColorGrade(targetClip.id, r.grade);
            setToast(`Applied "${r.name}" grade to ${targetClip.name}`);
          }}
          className="w-full p-2.5 rounded-lg bg-[#1b1b24] hover:bg-[#232332] border border-[#2a2a38] hover:border-[#00e5ff] text-left flex items-center justify-between gap-2 cursor-pointer"
        >
          <div>
            <p className="text-xs font-semibold text-white">{r.name}</p>
            <p className="text-[10px] text-[#7c7c8e]">{r.desc}</p>
          </div>
          <Plus className="w-4 h-4 text-[#00e5ff] shrink-0" />
        </button>
      ))}
    </div>
  );
}
