'use client';

export interface ElevenLabsSubscriptionInfo {
  characterCount: number;
  characterLimit: number;
  remaining: number;
  tier: string;
  nextResetUnix?: number;
}

export interface ElevenLabsVoice {
  id: string;
  name: string;
  accent: string;
  style: string;
}

export const POPULAR_ELEVENLABS_VOICES: ElevenLabsVoice[] = [
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', accent: 'American', style: 'Deep Viral Narrator' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella', accent: 'American', style: 'Soft Podcast Host' },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni', accent: 'American', style: 'Crisp Explainer' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh', accent: 'American', style: 'Energetic YouTube' },
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', accent: 'American', style: 'Warm Documentary' },
  { id: 'VR6AewLTigWG4xSOukaG', name: 'Arnold', accent: 'American', style: 'Trailer / Hype' },
];

const API_BASE = 'https://api.elevenlabs.io/v1';

export async function fetchElevenLabsSubscription(
  apiKey: string
): Promise<ElevenLabsSubscriptionInfo> {
  const res = await fetch(`${API_BASE}/user/subscription`, {
    headers: { 'xi-api-key': apiKey.trim() },
  });
  if (!res.ok) {
    throw new Error(`ElevenLabs auth failed (${res.status}). Check your API key.`);
  }
  const data = (await res.json()) as {
    character_count?: number;
    character_limit?: number;
    tier?: string;
    next_character_count_reset_unix?: number;
  };
  const count = data.character_count ?? 0;
  const limit = data.character_limit ?? 0;
  return {
    characterCount: count,
    characterLimit: limit,
    remaining: Math.max(0, limit - count),
    tier: data.tier ?? 'creator',
    nextResetUnix: data.next_character_count_reset_unix,
  };
}

export async function generateElevenLabsTTS(params: {
  apiKey: string;
  text: string;
  voiceId: string;
  modelId?: string;
}): Promise<Blob> {
  const { apiKey, text, voiceId, modelId = 'eleven_multilingual_v2' } = params;
  const res = await fetch(`${API_BASE}/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey.trim(),
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      voice_settings: { stability: 0.45, similarity_boost: 0.8 },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ElevenLabs TTS failed (${res.status}): ${errText.slice(0, 120)}`);
  }
  return res.blob();
}

export async function generateElevenLabsSFX(params: {
  apiKey: string;
  prompt: string;
  durationSeconds?: number;
}): Promise<Blob> {
  const { apiKey, prompt, durationSeconds = 2.5 } = params;
  const res = await fetch(`${API_BASE}/sound-generation`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey.trim(),
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: prompt,
      duration_seconds: Math.max(0.5, Math.min(22, durationSeconds)),
      prompt_influence: 0.35,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ElevenLabs SFX failed (${res.status}): ${errText.slice(0, 120)}`);
  }
  return res.blob();
}

export interface ScribeWord {
  text: string;
  start: number;
  end: number;
}

export async function transcribeWithElevenLabsScribe(params: {
  apiKey: string;
  file: Blob;
  filename?: string;
}): Promise<{ text: string; words: ScribeWord[] }> {
  const form = new FormData();
  form.append('file', params.file, params.filename ?? 'audio.webm');
  form.append('model_id', 'scribe_v1');
  form.append('timestamps_granularity', 'word');

  const res = await fetch(`${API_BASE}/speech-to-text`, {
    method: 'POST',
    headers: { 'xi-api-key': params.apiKey.trim() },
    body: form,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ElevenLabs Scribe failed (${res.status}): ${errText.slice(0, 120)}`);
  }
  const data = (await res.json()) as {
    text?: string;
    words?: Array<{ text?: string; start?: number; end?: number; type?: string }>;
  };
  const words: ScribeWord[] = (data.words ?? [])
    .filter((w) => w.type !== 'spacing' && (w.text ?? '').trim().length > 0)
    .map((w) => ({
      text: (w.text ?? '').trim(),
      start: w.start ?? 0,
      end: w.end ?? (w.start ?? 0) + 0.25,
    }));

  return { text: data.text ?? '', words };
}
