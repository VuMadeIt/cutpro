'use client';

import React, { useState } from 'react';
import { CheckCircle2, KeyRound, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { fetchElevenLabsSubscription } from '@/lib/elevenlabs';
import { saveElevenLabsConfig } from '@/lib/storage';

export function SettingsModal() {
  const activeModal = useEditorStore((s) => s.activeModal);
  const setActiveModal = useEditorStore((s) => s.setActiveModal);
  const elevenLabs = useEditorStore((s) => s.elevenLabs);
  const setElevenLabs = useEditorStore((s) => s.setElevenLabs);
  const settings = useEditorStore((s) => s.settings);
  const updateSettings = useEditorStore((s) => s.updateSettings);
  const setToast = useEditorStore((s) => s.setToast);

  const [apiKeyInput, setApiKeyInput] = useState(elevenLabs.apiKey);
  const [checking, setChecking] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (activeModal !== 'settings') return null;

  const handleSaveKey = async () => {
    const trimmed = apiKeyInput.trim();
    const next = { ...elevenLabs, apiKey: trimmed };
    setElevenLabs(next);
    saveElevenLabsConfig(next);

    if (!trimmed) {
      setStatusMsg('Cleared key — using 100% free local browser engines ($0/mo).');
      setToast('Switched to 100% Free Local AI Mode');
      return;
    }

    setChecking(true);
    setStatusMsg(null);
    try {
      const sub = await fetchElevenLabsSubscription(trimmed);
      const updated = {
        ...next,
        creditsRemaining: sub.remaining,
        creditsTotal: sub.characterLimit,
        lastCheckedAt: Date.now(),
      };
      setElevenLabs(updated);
      saveElevenLabsConfig(updated);
      setStatusMsg(
        `Connected (${sub.tier}) — ${sub.remaining.toLocaleString()} / ${sub.characterLimit.toLocaleString()} credits remaining`
      );
      setToast('ElevenLabs API key verified!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#14141b] border border-[#2a2a38] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#24242f] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#00e5ff]" />
            <h2 className="text-sm font-semibold text-white">Studio &amp; AI Engine Settings</h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal('none')}
            className="p-1 rounded hover:bg-[#232330] text-[#8c8c9e] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* Zero-cost permanence banner */}
          <div className="p-3 rounded-xl bg-[#00e5ff]/10 border border-[#00e5ff]/25 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#00e5ff] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-[#e6fbff]">100% Client-Side • Works Forever ($0/mo)</p>
              <p className="text-[11px] text-[#a5cfd8] leading-relaxed">
                All editing, 10hr+ streaming timelines, local captions, synthesized audio, and MP4/WebM
                exports run directly in your browser. API keys stay only in your browser&apos;s
                localStorage and never touch any server.
              </p>
            </div>
          </div>

          {/* ElevenLabs BYOK */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-white">ElevenLabs API Key (Optional BYOK)</label>
              {elevenLabs.creditsRemaining !== null && elevenLabs.creditsTotal !== null && (
                <span className="font-mono text-[11px] text-[#22c55e]">
                  {elevenLabs.creditsRemaining.toLocaleString()} /{' '}
                  {elevenLabs.creditsTotal.toLocaleString()} credits
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="sk_... (leave blank for free local mode)"
                className="flex-1 bg-[#0e0e14] border border-[#2c2c38] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00e5ff]"
              />
              <button
                type="button"
                disabled={checking}
                onClick={handleSaveKey}
                className="px-3.5 py-2 rounded-lg bg-[#00e5ff] hover:bg-[#33ecff] disabled:opacity-50 text-[#09090b] font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
                {checking ? 'Checking...' : 'Save & Verify'}
              </button>
            </div>
            {statusMsg && (
              <p className="text-[11px] text-[#c8e6c9] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e] shrink-0" />
                {statusMsg}
              </p>
            )}
          </div>

          {/* Project Defaults */}
          <div className="pt-3 border-t border-[#24242f] grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Timeline Frame Rate</label>
              <select
                value={settings.fps}
                onChange={(e) => updateSettings({ fps: Number(e.target.value) as 24 | 25 | 30 | 60 })}
                className="w-full bg-[#0e0e14] border border-[#2c2c38] rounded-lg px-2.5 py-2 text-xs text-white"
              >
                <option value={24}>24 fps (Cinema)</option>
                <option value={25}>25 fps (PAL)</option>
                <option value={30}>30 fps (Standard)</option>
                <option value={60}>60 fps (Smooth)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#a1a1b0]">Canvas Background</label>
              <input
                type="color"
                value={settings.backgroundColor}
                onChange={(e) => updateSettings({ backgroundColor: e.target.value })}
                className="w-full h-9 rounded-lg bg-[#0e0e14] border border-[#2c2c38] p-1"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
