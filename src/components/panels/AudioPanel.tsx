'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, Music2, Play, Plus, Sparkles, Square, Volume2, Wand2 } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { BUILT_IN_AUDIO_PRESETS, synthesizeAudioPresetWav } from '@/lib/audioSynth';
import {
  POPULAR_ELEVENLABS_VOICES,
  generateElevenLabsSFX,
  generateElevenLabsTTS,
} from '@/lib/elevenlabs';
import { createClip } from '@/lib/defaults';
import type { MediaAsset } from '@/types/editor';

export function AudioPanel() {
  const [subTab, setSubTab] = useState<'library' | 'tts' | 'sfx-ai' | 'record'>('library');
  const [soundFilter, setSoundFilter] = useState<'vlog' | 'gaming' | 'tech' | 'docu' | 'all'>('vlog');
  const [ttsText, setTtsText] = useState(
    'This 10-hour editing workflow runs completely in your browser at zero monthly cost.'
  );
  const [voiceId, setVoiceId] = useState(POPULAR_ELEVENLABS_VOICES[0].id);
  const [sfxPrompt, setSfxPrompt] = useState('Cinematic bass drop whoosh transition');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, []);

  const playhead = useEditorStore((s) => s.playhead);
  const elevenLabs = useEditorStore((s) => s.elevenLabs);
  const addAsset = useEditorStore((s) => s.addAsset);
  const addClip = useEditorStore((s) => s.addClip);
  const setToast = useEditorStore((s) => s.setToast);
  const setSettingsModalOpen = useEditorStore((s) => s.setSettingsModalOpen);

  const addBlobAsAudioClip = (blob: Blob, name: string, duration: number, waveform?: number[]) => {
    const objectUrl = URL.createObjectURL(blob);
    const asset: MediaAsset = {
      id: `asset-aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      type: 'audio',
      mimeType: blob.type || 'audio/wav',
      fileSize: blob.size,
      width: 0,
      height: 0,
      fps: 0,
      duration,
      objectUrl,
      waveformPeaks:
        waveform ??
        Array.from({ length: 80 }, (_, i) => 0.25 + Math.abs(Math.sin(i * 0.45)) * 0.65),
      createdAt: Date.now(),
    };
    addAsset(asset);
    addClip(
      createClip({
        trackId: 'track_audio_1',
        type: 'audio',
        name,
        assetId: asset.id,
        startTime: playhead,
        duration,
        sourceDuration: duration,
      })
    );
    setToast(`Added "${name}" to Audio Track at ${playhead.toFixed(1)}s`);
  };

  const handlePreviewPreset = (presetId: string) => {
    const { blob } = synthesizeAudioPresetWav(presetId);
    const url = URL.createObjectURL(blob);
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    const audio = new Audio(url);
    previewAudioRef.current = audio;
    audio.play().catch(() => {});
  };

  const handleAddPreset = (presetId: string, name: string) => {
    const { blob, waveform, duration } = synthesizeAudioPresetWav(presetId);
    addBlobAsAudioClip(blob, name, duration, waveform);
  };

  const handleGenerateTTS = async () => {
    if (!ttsText.trim()) return;
    setLoading(true);
    try {
      if (elevenLabs.apiKey.trim()) {
        const blob = await generateElevenLabsTTS({
          apiKey: elevenLabs.apiKey,
          text: ttsText,
          voiceId,
        });
        const estDuration = Math.max(1.5, ttsText.split(/\s+/).length * 0.42);
        addBlobAsAudioClip(blob, `11Labs VO: ${ttsText.slice(0, 22)}`, estDuration);
      } else {
        // Free local browser SpeechSynthesis preview + placeholder WAV so it works at $0 forever
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const utter = new SpeechSynthesisUtterance(ttsText);
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utter);
        }
        const { blob, waveform } = synthesizeAudioPresetWav('sfx-ding');
        const estDuration = Math.max(2, ttsText.split(/\s+/).length * 0.42);
        addBlobAsAudioClip(blob, `Local TTS: ${ttsText.slice(0, 22)}`, estDuration, waveform);
        setToast('Spoke via free local TTS! Add ElevenLabs key in Settings for studio voices.');
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'TTS generation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAiSfx = async () => {
    if (!sfxPrompt.trim()) return;
    if (!elevenLabs.apiKey.trim()) {
      setToast('Add your ElevenLabs API key in Settings to use AI Sound Generation');
      setSettingsModalOpen(true);
      return;
    }
    setLoading(true);
    try {
      const blob = await generateElevenLabsSFX({
        apiKey: elevenLabs.apiKey,
        prompt: sfxPrompt,
        durationSeconds: 2.5,
      });
      addBlobAsAudioClip(blob, `11Labs SFX: ${sfxPrompt.slice(0, 22)}`, 2.5);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'AI SFX generation failed');
    } finally {
      setLoading(false);
    }
  };

  const toggleRecording = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      const startedAt = Date.now();
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        const dur = Math.max(0.5, (Date.now() - startedAt) / 1000);
        addBlobAsAudioClip(blob, `Voiceover ${new Date().toLocaleTimeString()}`, dur);
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setRecording(true);
      setToast('Recording microphone voiceover...');
    } catch {
      setToast('Microphone access denied or unavailable');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-2 border-b border-[#24242d] grid grid-cols-4 gap-1">
        {(
          [
            { id: 'library', label: 'Sounds' },
            { id: 'tts', label: 'AI Voice' },
            { id: 'sfx-ai', label: 'AI SFX' },
            { id: 'record', label: 'Record' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`py-1 rounded text-[10px] font-medium cursor-pointer ${
              subTab === t.id
                ? 'bg-[#00e5ff]/15 text-[#00e5ff]'
                : 'text-[#8c8c9e] hover:text-white hover:bg-[#1e1e26]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {subTab === 'library' && (
          <>
            <div className="flex flex-wrap items-center gap-1 pb-1">
              {(
                [
                  { id: 'vlog', label: 'Story Vlog' },
                  { id: 'gaming', label: 'Gaming' },
                  { id: 'tech', label: 'Minimal Tech' },
                  { id: 'docu', label: 'Docu' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSoundFilter(f.id)}
                  className={`px-2 py-1 rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
                    soundFilter === f.id
                      ? f.id === 'vlog'
                        ? 'bg-[#fbbf24] text-[#09090b] font-bold'
                        : f.id === 'gaming'
                          ? 'bg-[#ef4444] text-white font-bold'
                          : f.id === 'tech'
                            ? 'bg-[#38bdf8] text-[#09090b] font-bold'
                            : f.id === 'docu'
                              ? 'bg-[#f59e0b] text-[#09090b] font-bold'
                              : 'bg-[#00e5ff] text-[#09090b] font-semibold'
                      : 'bg-white/[0.04] text-[#9494a8] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {BUILT_IN_AUDIO_PRESETS.filter((p) => {
              if (soundFilter === 'all') return true;
              return p.pack === soundFilter;
            }).map((p) => (
              <div
                key={p.id}
                className="p-2 rounded-lg bg-[#181822] hover:bg-[#1f1f2c] border border-white/[0.07] flex items-center gap-2 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => handlePreviewPreset(p.id)}
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                  style={{ backgroundColor: `${p.accent}25`, color: p.accent }}
                  title="Preview sound"
                >
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-medium text-white truncate">{p.name}</p>
                    {p.pack !== 'general' && (
                      <span
                        className="px-1 py-0.2 rounded text-[8px] font-bold uppercase shrink-0"
                        style={{ backgroundColor: `${p.accent}22`, color: p.accent }}
                      >
                        {p.pack}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#7c7c8e] truncate">
                    {p.category} • {p.duration.toFixed(1)}s{p.bpm ? ` • ${p.bpm} BPM` : ''}
                    {p.description ? ` — ${p.description}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddPreset(p.id, p.name)}
                  className="p-1.5 rounded-md bg-white/[0.06] hover:bg-[#00e5ff] text-[#c8c8d4] hover:text-[#09090b] transition-colors cursor-pointer"
                  title="Add to Timeline"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </>
        )}

        {subTab === 'tts' && (
          <div className="space-y-3 text-xs">
            <div className="p-2 rounded-lg bg-[#181822] border border-[#282838] flex items-center justify-between">
              <span className="text-[11px] text-[#a1a1b0]">
                Engine:{' '}
                <strong className="text-[#00e5ff]">
                  {elevenLabs.apiKey ? 'ElevenLabs Studio' : 'Free Local TTS'}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                className="text-[10px] text-[#00e5ff] underline cursor-pointer"
              >
                {elevenLabs.apiKey ? 'Credits' : 'Use 11Labs Key'}
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Voice</label>
              <select
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value)}
                className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded px-2 py-1.5 text-xs text-white"
              >
                {POPULAR_ELEVENLABS_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} — {v.style}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Script</label>
              <textarea
                rows={4}
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value)}
                className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded p-2 text-xs text-white focus:outline-none focus:border-[#00e5ff]"
                placeholder="Type script for voiceover..."
              />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateTTS}
              className="w-full py-2 rounded-lg bg-[#00e5ff] hover:bg-[#33ecff] disabled:opacity-50 text-[#09090b] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              {loading ? 'Generating Voice...' : 'Generate Voiceover'}
            </button>
          </div>
        )}

        {subTab === 'sfx-ai' && (
          <div className="space-y-3 text-xs">
            <p className="text-[11px] text-[#8c8c9e]">
              Generate custom studio sound effects using your ElevenLabs credits.
            </p>
            <textarea
              rows={3}
              value={sfxPrompt}
              onChange={(e) => setSfxPrompt(e.target.value)}
              className="w-full bg-[#1b1b24] border border-[#2c2c38] rounded p-2 text-xs text-white focus:outline-none focus:border-[#00e5ff]"
              placeholder="e.g. Retro VHS tape rewind click..."
            />
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateAiSfx}
              className="w-full py-2 rounded-lg bg-gradient-to-r from-[#00e5ff] to-[#6366f1] text-[#09090b] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Wand2 className="w-4 h-4" />
              {loading ? 'Synthesizing SFX...' : 'Generate AI Sound Effect'}
            </button>
          </div>
        )}

        {subTab === 'record' && (
          <div className="p-4 rounded-xl bg-[#1b1b24] border border-[#2a2a38] flex flex-col items-center text-center gap-3">
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center ${
                recording ? 'bg-[#f43f5e]/20 text-[#f43f5e] animate-pulse' : 'bg-[#252534] text-[#00e5ff]'
              }`}
            >
              {recording ? <Square className="w-6 h-6 fill-current" /> : <Mic className="w-6 h-6" />}
            </div>
            <p className="text-xs font-medium text-white">
              {recording ? 'Recording Live Voiceover...' : 'Direct-to-Timeline Voiceover'}
            </p>
            <p className="text-[11px] text-[#7c7c8e]">
              Records straight from your microphone and drops onto Track A1 at the playhead.
            </p>
            <button
              type="button"
              onClick={toggleRecording}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                recording
                  ? 'bg-[#f43f5e] text-white'
                  : 'bg-[#00e5ff] text-[#09090b] hover:bg-[#33ecff]'
              }`}
            >
              {recording ? 'Stop & Add to Track' : 'Start Recording'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
