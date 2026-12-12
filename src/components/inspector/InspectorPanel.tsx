'use client';

import React from 'react';
import {
  Diamond,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import {
  CAPTION_STYLE_PRESETS,
  SPEED_CURVE_PRESETS,
  createDefaultColorGrade,
  createDefaultTransform,
} from '@/lib/defaults';
import { LUT_PRESETS } from '@/lib/visualPresets';
import type {
  BlendMode,
  CaptionStylePreset,
  InspectorTab,
  KeyframeProperty,
  MaskType,
  SpeedCurvePreset,
  TextAnimationType,
  VoiceEffectType,
} from '@/types/editor';

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
  onKeyframe?: () => void;
  hasKeyframe?: boolean;
}

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  onKeyframe,
  hasKeyframe,
}: SliderRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#a1a1b0]">{label}</span>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[#e4e4ec] text-[10px]">
            {Number.isInteger(step) ? Math.round(value) : value.toFixed(2)}
            {unit}
          </span>
          {onKeyframe && (
            <button
              type="button"
              onClick={onKeyframe}
              title="Add/Update Keyframe at Playhead"
              className={`p-0.5 rounded hover:bg-[#262634] cursor-pointer ${
                hasKeyframe ? 'text-[#fde047]' : 'text-[#5c5c6e] hover:text-white'
              }`}
            >
              <Diamond className="w-3 h-3 fill-current" />
            </button>
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );
}

const INSPECTOR_TABS: Array<{ id: InspectorTab; label: string }> = [
  { id: 'video', label: 'Video' },
  { id: 'cutout', label: 'Cutout' },
  { id: 'mask', label: 'Mask' },
  { id: 'adjust', label: 'Adjust' },
  { id: 'speed', label: 'Speed' },
  { id: 'audio', label: 'Audio' },
  { id: 'text', label: 'Text' },
];

export function InspectorPanel() {
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const clips = useEditorStore((s) => s.clips);
  const playhead = useEditorStore((s) => s.playhead);
  const activeTab = useEditorStore((s) => s.activeInspectorTab);
  const setActiveTab = useEditorStore((s) => s.setActiveInspectorTab);

  const updateClipTransform = useEditorStore((s) => s.updateClipTransform);
  const updateClipCrop = useEditorStore((s) => s.updateClipCrop);
  const updateClipMask = useEditorStore((s) => s.updateClipMask);
  const updateClipChromaKey = useEditorStore((s) => s.updateClipChromaKey);
  const updateClipAutoCutout = useEditorStore((s) => s.updateClipAutoCutout);
  const updateClipColorGrade = useEditorStore((s) => s.updateClipColorGrade);
  const updateClipAudio = useEditorStore((s) => s.updateClipAudio);
  const updateClipText = useEditorStore((s) => s.updateClipText);
  const setClipSpeed = useEditorStore((s) => s.setClipSpeed);
  const setClipSpeedCurve = useEditorStore((s) => s.setClipSpeedCurve);
  const removeClipEffect = useEditorStore((s) => s.removeClipEffect);
  const updateClipEffect = useEditorStore((s) => s.updateClipEffect);
  const setKeyframe = useEditorStore((s) => s.setKeyframe);
  const reverseSelectedClip = useEditorStore((s) => s.reverseSelectedClip);
  const freezeFrameAtPlayhead = useEditorStore((s) => s.freezeFrameAtPlayhead);
  const setToast = useEditorStore((s) => s.setToast);

  const clip = clips.find((c) => c.id === selectedClipIds[0]);

  if (!clip) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-2">
        <p className="text-xs font-medium text-[#b4b4c4]">No Clip Selected</p>
        <p className="text-[11px] text-[#6c6c7c] leading-relaxed">
          Select any video, audio, text, or caption clip on the timeline to inspect transform,
          color grading, cutout, masking, keyframes, speed curves, and voice effects.
        </p>
      </div>
    );
  }

  const localTime = Math.max(0, Math.min(clip.duration, playhead - clip.startTime));

  const addKf = (prop: KeyframeProperty, val: number) => {
    setKeyframe(clip.id, prop, localTime, val);
    setToast(`Set ${prop} keyframe at ${localTime.toFixed(2)}s`);
  };

  const hasKf = (prop: KeyframeProperty) =>
    Boolean(clip.keyframes[prop]?.some((k) => Math.abs(k.time - localTime) < 0.08));

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Clip Header */}
      <div className="px-3 py-2 border-b border-[#24242d] flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white truncate" title={clip.name}>
          {clip.name}
        </span>
        <span className="px-1.5 py-0.5 rounded bg-[#22222c] text-[10px] uppercase text-[#00e5ff] shrink-0">
          {clip.type}
        </span>
      </div>

      {/* Inspector Tab Bar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-[#24242d] overflow-x-auto shrink-0">
        {INSPECTOR_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#00e5ff]/15 text-[#00e5ff]'
                : 'text-[#8c8c9e] hover:text-white hover:bg-[#1e1e26]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
        {activeTab === 'video' && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7c7c8e]">
                Transform &amp; Keyframes
              </span>
              <button
                type="button"
                onClick={() => updateClipTransform(clip.id, createDefaultTransform())}
                className="text-[10px] text-[#8c8c9e] hover:text-[#00e5ff] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <SliderRow
              label="Scale"
              value={Math.round(clip.transform.scaleX * 100)}
              min={10}
              max={400}
              unit="%"
              hasKeyframe={hasKf('scaleX')}
              onKeyframe={() => {
                addKf('scaleX', clip.transform.scaleX);
                addKf('scaleY', clip.transform.scaleY);
              }}
              onChange={(v) =>
                updateClipTransform(clip.id, { scaleX: v / 100, scaleY: v / 100 })
              }
            />
            <SliderRow
              label="Position X"
              value={clip.transform.x}
              min={-960}
              max={960}
              unit="px"
              hasKeyframe={hasKf('x')}
              onKeyframe={() => addKf('x', clip.transform.x)}
              onChange={(v) => updateClipTransform(clip.id, { x: v })}
            />
            <SliderRow
              label="Position Y"
              value={clip.transform.y}
              min={-540}
              max={540}
              unit="px"
              hasKeyframe={hasKf('y')}
              onKeyframe={() => addKf('y', clip.transform.y)}
              onChange={(v) => updateClipTransform(clip.id, { y: v })}
            />
            <SliderRow
              label="Rotation"
              value={clip.transform.rotation}
              min={-180}
              max={180}
              unit="°"
              hasKeyframe={hasKf('rotation')}
              onKeyframe={() => addKf('rotation', clip.transform.rotation)}
              onChange={(v) => updateClipTransform(clip.id, { rotation: v })}
            />
            <SliderRow
              label="Opacity"
              value={clip.transform.opacity}
              min={0}
              max={100}
              unit="%"
              hasKeyframe={hasKf('opacity')}
              onKeyframe={() => addKf('opacity', clip.transform.opacity)}
              onChange={(v) => updateClipTransform(clip.id, { opacity: v })}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateClipTransform(clip.id, { flipH: !clip.transform.flipH })}
                className={`py-1.5 rounded border text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                  clip.transform.flipH
                    ? 'bg-[#00e5ff]/15 border-[#00e5ff] text-[#00e5ff]'
                    : 'bg-[#1c1c24] border-[#2c2c38] text-[#c8c8d4]'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip H
              </button>
              <button
                type="button"
                onClick={() => updateClipTransform(clip.id, { flipV: !clip.transform.flipV })}
                className={`py-1.5 rounded border text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                  clip.transform.flipV
                    ? 'bg-[#00e5ff]/15 border-[#00e5ff] text-[#00e5ff]'
                    : 'bg-[#1c1c24] border-[#2c2c38] text-[#c8c8d4]'
                }`}
              >
                <FlipVertical2 className="w-3.5 h-3.5" /> Flip V
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Blend Mode</label>
              <select
                value={clip.transform.blendMode}
                onChange={(e) =>
                  updateClipTransform(clip.id, { blendMode: e.target.value as BlendMode })
                }
                className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded px-2 py-1.5 text-xs text-white"
              >
                {(
                  [
                    'normal',
                    'multiply',
                    'screen',
                    'overlay',
                    'darken',
                    'lighten',
                    'color-dodge',
                    'soft-light',
                    'hard-light',
                    'difference',
                    'exclusion',
                  ] as BlendMode[]
                ).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Crop */}
            <div className="pt-2 border-t border-[#24242d] space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7c7c8e]">
                Crop
              </span>
              <SliderRow
                label="Top"
                value={clip.crop.top}
                min={0}
                max={45}
                unit="%"
                onChange={(v) => updateClipCrop(clip.id, { top: v })}
              />
              <SliderRow
                label="Bottom"
                value={clip.crop.bottom}
                min={0}
                max={45}
                unit="%"
                onChange={(v) => updateClipCrop(clip.id, { bottom: v })}
              />
              <SliderRow
                label="Left"
                value={clip.crop.left}
                min={0}
                max={45}
                unit="%"
                onChange={(v) => updateClipCrop(clip.id, { left: v })}
              />
              <SliderRow
                label="Right"
                value={clip.crop.right}
                min={0}
                max={45}
                unit="%"
                onChange={(v) => updateClipCrop(clip.id, { right: v })}
              />
            </div>

            {/* Applied Effects Stack */}
            {clip.effects.length > 0 && (
              <div className="pt-2 border-t border-[#24242d] space-y-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7c7c8e]">
                  Active Effects ({clip.effects.length})
                </span>
                {clip.effects.map((fx) => (
                  <div key={fx.id} className="p-2 rounded-lg bg-[#1b1b24] border border-[#2a2a38] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white capitalize">{fx.type}</span>
                      <button
                        type="button"
                        onClick={() => removeClipEffect(clip.id, fx.id)}
                        className="text-[#8c8c9e] hover:text-[#f43f5e] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <SliderRow
                      label="Intensity"
                      value={fx.intensity}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(v) => updateClipEffect(clip.id, fx.id, { intensity: v })}
                    />
                    <SliderRow
                      label="Speed"
                      value={fx.speed}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(v) => updateClipEffect(clip.id, fx.id, { speed: v })}
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'cutout' && (
          <>
            <div className="p-3 rounded-lg bg-[#1b1b24] border border-[#2a2a38] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">AI Auto Cutout</p>
                  <p className="text-[10px] text-[#7c7c8e]">100% local in-browser background removal</p>
                </div>
                <input
                  type="checkbox"
                  checked={clip.autoCutout.enabled}
                  onChange={(e) => updateClipAutoCutout(clip.id, { enabled: e.target.checked })}
                  className="accent-[#00e5ff] w-4 h-4"
                />
              </div>
              {clip.autoCutout.enabled && (
                <>
                  <select
                    value={clip.autoCutout.mode}
                    onChange={(e) =>
                      updateClipAutoCutout(clip.id, {
                        mode: e.target.value as 'portrait' | 'luminance' | 'edge',
                      })
                    }
                    className="w-full bg-[#14141a] border border-[#2c2c38] rounded px-2 py-1.5 text-xs text-white"
                  >
                    <option value="portrait">Portrait Subject Matte</option>
                    <option value="luminance">Dark Background Key</option>
                    <option value="edge">Soft Edge Cutout</option>
                  </select>
                  <SliderRow
                    label="Threshold"
                    value={clip.autoCutout.threshold}
                    min={5}
                    max={95}
                    unit="%"
                    onChange={(v) => updateClipAutoCutout(clip.id, { threshold: v })}
                  />
                  <SliderRow
                    label="Edge Feather"
                    value={clip.autoCutout.feather}
                    min={0}
                    max={30}
                    onChange={(v) => updateClipAutoCutout(clip.id, { feather: v })}
                  />
                </>
              )}
            </div>

            <div className="p-3 rounded-lg bg-[#1b1b24] border border-[#2a2a38] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">Chroma Key (Green Screen)</p>
                  <p className="text-[10px] text-[#7c7c8e]">Key out green, blue, or custom backdrop</p>
                </div>
                <input
                  type="checkbox"
                  checked={clip.chromaKey.enabled}
                  onChange={(e) => updateClipChromaKey(clip.id, { enabled: e.target.checked })}
                  className="accent-[#00e5ff] w-4 h-4"
                />
              </div>
              {clip.chromaKey.enabled && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[#a1a1b0]">Key Color</span>
                    <input
                      type="color"
                      value={clip.chromaKey.color}
                      onChange={(e) => updateClipChromaKey(clip.id, { color: e.target.value })}
                      className="w-10 h-6 rounded bg-transparent border border-[#343444]"
                    />
                  </div>
                  <SliderRow
                    label="Strength"
                    value={clip.chromaKey.strength}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => updateClipChromaKey(clip.id, { strength: v })}
                  />
                  <SliderRow
                    label="Edge Feather"
                    value={clip.chromaKey.feather}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => updateClipChromaKey(clip.id, { feather: v })}
                  />
                </>
              )}
            </div>
          </>
        )}

        {activeTab === 'mask' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                ['none', 'split', 'filmstrip', 'circle', 'rectangle', 'heart', 'star'] as MaskType[]
              ).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateClipMask(clip.id, { type: m })}
                  className={`py-2 px-1 rounded-lg border text-[11px] capitalize cursor-pointer ${
                    clip.mask.type === m
                      ? 'bg-[#00e5ff]/15 border-[#00e5ff] text-[#00e5ff]'
                      : 'bg-[#1b1b24] border-[#2a2a38] text-[#b4b4c4] hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {clip.mask.type !== 'none' && (
              <div className="space-y-2.5 pt-2 border-t border-[#24242d]">
                <SliderRow
                  label="Center X"
                  value={clip.mask.x}
                  min={-50}
                  max={50}
                  unit="%"
                  onChange={(v) => updateClipMask(clip.id, { x: v })}
                />
                <SliderRow
                  label="Center Y"
                  value={clip.mask.y}
                  min={-50}
                  max={50}
                  unit="%"
                  onChange={(v) => updateClipMask(clip.id, { y: v })}
                />
                <SliderRow
                  label="Width"
                  value={clip.mask.width}
                  min={5}
                  max={100}
                  unit="%"
                  onChange={(v) => updateClipMask(clip.id, { width: v })}
                />
                <SliderRow
                  label="Height"
                  value={clip.mask.height}
                  min={5}
                  max={100}
                  unit="%"
                  onChange={(v) => updateClipMask(clip.id, { height: v })}
                />
                <SliderRow
                  label="Rotation"
                  value={clip.mask.rotation}
                  min={-180}
                  max={180}
                  unit="°"
                  onChange={(v) => updateClipMask(clip.id, { rotation: v })}
                />
                <label className="flex items-center justify-between pt-1">
                  <span className="text-[#a1a1b0]">Invert Mask</span>
                  <input
                    type="checkbox"
                    checked={clip.mask.invert}
                    onChange={(e) => updateClipMask(clip.id, { invert: e.target.checked })}
                    className="accent-[#00e5ff]"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {activeTab === 'adjust' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7c7c8e]">
                Color Grading &amp; LUTs
              </span>
              <button
                type="button"
                onClick={() => updateClipColorGrade(clip.id, createDefaultColorGrade())}
                className="text-[10px] text-[#8c8c9e] hover:text-[#00e5ff] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Cinema LUT</label>
              <select
                value={clip.colorGrade.lutId ?? ''}
                onChange={(e) =>
                  updateClipColorGrade(clip.id, { lutId: e.target.value || null })
                }
                className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded px-2 py-1.5 text-xs text-white"
              >
                <option value="">None (Rec.709)</option>
                {LUT_PRESETS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.category})
                  </option>
                ))}
              </select>
            </div>

            {clip.colorGrade.lutId && (
              <SliderRow
                label="LUT Strength"
                value={clip.colorGrade.lutIntensity}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => updateClipColorGrade(clip.id, { lutIntensity: v })}
              />
            )}

            <SliderRow
              label="Exposure"
              value={clip.colorGrade.exposure}
              min={-100}
              max={100}
              onChange={(v) => updateClipColorGrade(clip.id, { exposure: v })}
            />
            <SliderRow
              label="Brightness"
              value={clip.colorGrade.brightness}
              min={-100}
              max={100}
              hasKeyframe={hasKf('brightness')}
              onKeyframe={() => addKf('brightness', clip.colorGrade.brightness)}
              onChange={(v) => updateClipColorGrade(clip.id, { brightness: v })}
            />
            <SliderRow
              label="Contrast"
              value={clip.colorGrade.contrast}
              min={-100}
              max={100}
              hasKeyframe={hasKf('contrast')}
              onKeyframe={() => addKf('contrast', clip.colorGrade.contrast)}
              onChange={(v) => updateClipColorGrade(clip.id, { contrast: v })}
            />
            <SliderRow
              label="Saturation"
              value={clip.colorGrade.saturation}
              min={-100}
              max={100}
              hasKeyframe={hasKf('saturation')}
              onKeyframe={() => addKf('saturation', clip.colorGrade.saturation)}
              onChange={(v) => updateClipColorGrade(clip.id, { saturation: v })}
            />
            <SliderRow
              label="Temperature"
              value={clip.colorGrade.temperature}
              min={-100}
              max={100}
              onChange={(v) => updateClipColorGrade(clip.id, { temperature: v })}
            />
            <SliderRow
              label="Tint"
              value={clip.colorGrade.tint}
              min={-100}
              max={100}
              onChange={(v) => updateClipColorGrade(clip.id, { tint: v })}
            />
            <SliderRow
              label="Vignette"
              value={clip.colorGrade.vignette}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => updateClipColorGrade(clip.id, { vignette: v })}
            />
            <SliderRow
              label="Matte Fade"
              value={clip.colorGrade.fade}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => updateClipColorGrade(clip.id, { fade: v })}
            />
          </div>
        )}

        {activeTab === 'speed' && (
          <div className="space-y-4">
            <SliderRow
              label="Normal Speed"
              value={clip.speed}
              min={0.1}
              max={10}
              step={0.1}
              unit="x"
              onChange={(v) => setClipSpeed(clip.id, v)}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => reverseSelectedClip()}
                className={`py-1.5 rounded border text-[11px] cursor-pointer ${
                  clip.reversed
                    ? 'bg-[#f43f5e]/20 border-[#f43f5e] text-[#fda4af]'
                    : 'bg-[#1b1b24] border-[#2c2c38] text-[#c8c8d4]'
                }`}
              >
                {clip.reversed ? 'Reversed (ON)' : 'Reverse Clip'}
              </button>
              <button
                type="button"
                onClick={() => freezeFrameAtPlayhead()}
                className="py-1.5 rounded bg-[#1b1b24] hover:bg-[#252534] border border-[#2c2c38] text-[11px] text-[#c8c8d4] cursor-pointer"
              >
                Insert Freeze
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#24242d]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7c7c8e]">
                Speed Curve Presets
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(SPEED_CURVE_PRESETS) as SpeedCurvePreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setClipSpeedCurve(clip.id, preset)}
                    className={`py-1.5 px-2 rounded border text-[11px] capitalize cursor-pointer ${
                      clip.speedCurvePreset === preset
                        ? 'bg-[#00e5ff]/15 border-[#00e5ff] text-[#00e5ff]'
                        : 'bg-[#1b1b24] border-[#2a2a38] text-[#b4b4c4] hover:text-white'
                    }`}
                  >
                    {preset.replace('-', ' ')}
                  </button>
                ))}
              </div>

              {/* Visual SVG Speed Curve Graph */}
              <div className="p-2 rounded-lg bg-[#101016] border border-[#24242f]">
                <svg viewBox="0 0 240 80" className="w-full h-20">
                  <line x1="0" y1="56" x2="240" y2="56" stroke="#262634" strokeDasharray="3 3" />
                  <polyline
                    fill="none"
                    stroke="#00e5ff"
                    strokeWidth="2.5"
                    points={clip.speedCurvePoints
                      .map((pt) => `${pt.t * 240},${Math.max(6, Math.min(74, 72 - pt.speed * 16))}`)
                      .join(' ')}
                  />
                  {clip.speedCurvePoints.map((pt, i) => (
                    <circle
                      key={i}
                      cx={pt.t * 240}
                      cy={Math.max(6, Math.min(74, 72 - pt.speed * 16))}
                      r="4"
                      fill="#fde047"
                      stroke="#09090b"
                      strokeWidth="1.5"
                    />
                  ))}
                </svg>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'audio' && (
          <div className="space-y-3">
            <SliderRow
              label="Volume"
              value={clip.audio.volume}
              min={0}
              max={200}
              unit="%"
              hasKeyframe={hasKf('volume')}
              onKeyframe={() => addKf('volume', clip.audio.volume)}
              onChange={(v) => updateClipAudio(clip.id, { volume: v })}
            />
            <SliderRow
              label="Fade In"
              value={clip.audio.fadeIn}
              min={0}
              max={5}
              step={0.1}
              unit="s"
              onChange={(v) => updateClipAudio(clip.id, { fadeIn: v })}
            />
            <SliderRow
              label="Fade Out"
              value={clip.audio.fadeOut}
              min={0}
              max={5}
              step={0.1}
              unit="s"
              onChange={(v) => updateClipAudio(clip.id, { fadeOut: v })}
            />
            <SliderRow
              label="Stereo Pan"
              value={clip.audio.pan}
              min={-100}
              max={100}
              onChange={(v) => updateClipAudio(clip.id, { pan: v })}
            />
            <SliderRow
              label="Pitch Shift"
              value={clip.audio.pitchSemitones}
              min={-12}
              max={12}
              unit=" st"
              onChange={(v) => updateClipAudio(clip.id, { pitchSemitones: v })}
            />
            <SliderRow
              label="AI Noise Reduction"
              value={clip.audio.noiseReduction}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => updateClipAudio(clip.id, { noiseReduction: v })}
            />

            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Voice Changer Effect</label>
              <select
                value={clip.audio.voiceEffect}
                onChange={(e) =>
                  updateClipAudio(clip.id, { voiceEffect: e.target.value as VoiceEffectType })
                }
                className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded px-2 py-1.5 text-xs text-white capitalize"
              >
                {(
                  [
                    'none',
                    'deep',
                    'chipmunk',
                    'robot',
                    'radio',
                    'echo',
                    'reverb',
                    'telephone',
                    'lofi',
                    'megaphone',
                    'ethereal',
                  ] as VoiceEffectType[]
                ).map((fx) => (
                  <option key={fx} value={fx}>
                    {fx}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center justify-between pt-1">
              <span className="text-[#a1a1b0]">Normalize Loudness (-14 LUFS)</span>
              <input
                type="checkbox"
                checked={clip.audio.normalizeLoudness}
                onChange={(e) => updateClipAudio(clip.id, { normalizeLoudness: e.target.checked })}
                className="accent-[#00e5ff]"
              />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-[#a1a1b0]">Auto Audio Ducking</span>
              <input
                type="checkbox"
                checked={clip.audio.audioDucking}
                onChange={(e) => updateClipAudio(clip.id, { audioDucking: e.target.checked })}
                className="accent-[#00e5ff]"
              />
            </label>
          </div>
        )}

        {activeTab === 'text' && (
          <div className="space-y-3">
            {!clip.textData ? (
              <p className="text-[#7c7c8e]">Select a Text or Caption clip to edit typography.</p>
            ) : (
              <>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#a1a1b0]">Text Content</label>
                  <textarea
                    rows={3}
                    value={clip.textData.text}
                    onChange={(e) => updateClipText(clip.id, { text: e.target.value })}
                    className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded p-2 text-xs text-white focus:outline-none focus:border-[#00e5ff]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#a1a1b0]">CapCut Pro Style Preset</label>
                  <select
                    value={clip.textData.captionStyle}
                    onChange={(e) => {
                      const preset = e.target.value as CaptionStylePreset;
                      updateClipText(clip.id, {
                        ...CAPTION_STYLE_PRESETS[preset],
                        captionStyle: preset,
                      });
                    }}
                    className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded px-2 py-1.5 text-xs text-white"
                  >
                    {(Object.keys(CAPTION_STYLE_PRESETS) as CaptionStylePreset[]).map((p) => (
                      <option key={p} value={p}>
                        {CAPTION_STYLE_PRESETS[p].label}
                      </option>
                    ))}
                  </select>
                </div>

                <SliderRow
                  label="Font Size"
                  value={clip.textData.fontSize}
                  min={16}
                  max={140}
                  unit="px"
                  onChange={(v) => updateClipText(clip.id, { fontSize: v })}
                />

                <div className="grid grid-cols-3 gap-2">
                  <label className="flex flex-col gap-1 text-[10px] text-[#a1a1b0]">
                    Text
                    <input
                      type="color"
                      value={clip.textData.color}
                      onChange={(e) => updateClipText(clip.id, { color: e.target.value })}
                      className="w-full h-7 rounded bg-transparent border border-[#343444]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[10px] text-[#a1a1b0]">
                    Highlight
                    <input
                      type="color"
                      value={clip.textData.highlightColor}
                      onChange={(e) => updateClipText(clip.id, { highlightColor: e.target.value })}
                      className="w-full h-7 rounded bg-transparent border border-[#343444]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[10px] text-[#a1a1b0]">
                    Stroke
                    <input
                      type="color"
                      value={clip.textData.strokeColor}
                      onChange={(e) => updateClipText(clip.id, { strokeColor: e.target.value })}
                      className="w-full h-7 rounded bg-transparent border border-[#343444]"
                    />
                  </label>
                </div>

                <SliderRow
                  label="Stroke Width"
                  value={clip.textData.strokeWidth}
                  min={0}
                  max={18}
                  unit="px"
                  onChange={(v) => updateClipText(clip.id, { strokeWidth: v })}
                />
                <SliderRow
                  label="Box Background Opacity"
                  value={clip.textData.bgOpacity}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateClipText(clip.id, { bgOpacity: v })}
                />

                <div className="space-y-1">
                  <label className="text-[11px] text-[#a1a1b0]">Text Animation</label>
                  <select
                    value={clip.textData.animation}
                    onChange={(e) =>
                      updateClipText(clip.id, {
                        animation: e.target.value as TextAnimationType,
                      })
                    }
                    className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded px-2 py-1.5 text-xs text-white capitalize"
                  >
                    {(
                      [
                        'none',
                        'fade',
                        'pop',
                        'bounce',
                        'slide-up',
                        'typewriter',
                        'karaoke',
                        'hormozi',
                        'glow-pulse',
                      ] as TextAnimationType[]
                    ).map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
