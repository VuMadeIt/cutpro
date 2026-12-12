import type { MediaAsset, TranscriptSegment } from '@/types/editor';
import { createClip, createDefaultTextData, createId } from '@/lib/defaults';
import { useEditorStore } from '@/store/editorStore';

function makeWaveform(count: number, pattern: 'speech' | 'beat' | 'sfx'): number[] {
  const arr: number[] = [];
  for (let i = 0; i < count; i++) {
    if (pattern === 'speech') {
      // Include clear silent pockets for Stanley Studio auto-silence demo
      const inSilence =
        (i >= 18 && i <= 26) || (i >= 52 && i <= 60) || (i >= 84 && i <= 91);
      arr.push(inSilence ? 0.03 : 0.35 + 0.55 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.25)));
    } else if (pattern === 'beat') {
      arr.push(i % 4 === 0 ? 0.92 : 0.3 + 0.35 * Math.abs(Math.sin(i * 0.9)));
    } else {
      const env = Math.sin((i / Math.max(1, count - 1)) * Math.PI);
      arr.push(Math.max(0.08, env * 0.95));
    }
  }
  return arr;
}

export function loadDemoStudioProject() {
  const store = useEditorStore.getState();
  if (
    store.clips.length > 0 &&
    typeof window !== 'undefined' &&
    typeof window.confirm === 'function' &&
    !window.confirm('Replace current project with the CapCut Pro demo edit?')
  ) {
    return;
  }
  store.resetProject();

  store.updateProjectSettings({
    name: 'Creator Edit — CapCut Pro Demo',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    fps: 30,
  });

  const podcastAsset: MediaAsset = {
    id: 'asset_demo_podcast',
    name: 'A-Roll_Studio_Cam.mp4',
    type: 'video',
    duration: 14,
    width: 1920,
    height: 1080,
    fps: 30,
    fileSize: 84_200_000,
    mimeType: 'video/mp4',
    proceduralKind: 'podcast-cam',
    waveformPeaks: makeWaveform(110, 'speech'),
    createdAt: Date.now(),
  };

  const neonAsset: MediaAsset = {
    id: 'asset_demo_neon',
    name: 'B-Roll_Neon_City.mp4',
    type: 'video',
    duration: 8,
    width: 1920,
    height: 1080,
    fps: 60,
    fileSize: 52_600_000,
    mimeType: 'video/mp4',
    proceduralKind: 'neon-city',
    waveformPeaks: makeWaveform(64, 'beat'),
    createdAt: Date.now(),
  };

  const oceanAsset: MediaAsset = {
    id: 'asset_demo_ocean',
    name: 'Outro_Golden_Coast.mp4',
    type: 'video',
    duration: 7,
    width: 1920,
    height: 1080,
    fps: 30,
    fileSize: 41_800_000,
    mimeType: 'video/mp4',
    proceduralKind: 'broll-ocean',
    waveformPeaks: makeWaveform(56, 'beat'),
    createdAt: Date.now(),
  };

  const musicAsset: MediaAsset = {
    id: 'asset_demo_music',
    name: 'Midnight_Synth_Beat.wav',
    type: 'audio',
    duration: 29,
    width: 0,
    height: 0,
    fps: 30,
    fileSize: 5_100_000,
    mimeType: 'audio/wav',
    proceduralKind: 'synth-beat',
    waveformPeaks: makeWaveform(140, 'beat'),
    createdAt: Date.now(),
  };

  const whooshAsset: MediaAsset = {
    id: 'asset_demo_whoosh',
    name: 'SFX_Cinematic_Whoosh.wav',
    type: 'audio',
    duration: 1.4,
    width: 0,
    height: 0,
    fps: 30,
    fileSize: 240_000,
    mimeType: 'audio/wav',
    proceduralKind: 'sfx-whoosh',
    waveformPeaks: makeWaveform(32, 'sfx'),
    createdAt: Date.now(),
  };

  for (const a of [podcastAsset, neonAsset, oceanAsset, musicAsset, whooshAsset]) {
    store.addAsset(a);
  }

  // Main Video Track
  const clip1 = createClip({
    trackId: 'track_main_video',
    type: 'video',
    name: podcastAsset.name,
    startTime: 0,
    duration: 14,
    assetId: podcastAsset.id,
    sourceDuration: 14,
  });
  clip1.transitionOut = { type: 'whip-pan', duration: 0.45 };

  const clip2 = createClip({
    trackId: 'track_main_video',
    type: 'video',
    name: neonAsset.name,
    startTime: 14,
    duration: 8,
    assetId: neonAsset.id,
    sourceDuration: 8,
  });
  clip2.transitionIn = { type: 'whip-pan', duration: 0.45 };
  clip2.transitionOut = { type: 'cross-dissolve', duration: 0.6 };
  clip2.colorGrade.lutId = 'cyber-teal';
  clip2.colorGrade.lutIntensity = 75;

  const clip3 = createClip({
    trackId: 'track_main_video',
    type: 'video',
    name: oceanAsset.name,
    startTime: 22,
    duration: 7,
    assetId: oceanAsset.id,
    sourceDuration: 7,
  });
  clip3.transitionIn = { type: 'cross-dissolve', duration: 0.6 };
  clip3.colorGrade.lutId = 'golden-hour';
  clip3.colorGrade.lutIntensity = 80;

  // Audio Tracks
  const musicClip = createClip({
    trackId: 'track_audio_1',
    type: 'audio',
    name: musicAsset.name,
    startTime: 0,
    duration: 29,
    assetId: musicAsset.id,
    sourceDuration: 29,
  });
  musicClip.audio.volume = 55;
  musicClip.audio.fadeIn = 1.2;
  musicClip.audio.fadeOut = 2.0;

  const whooshClip = createClip({
    trackId: 'track_audio_2',
    type: 'audio',
    name: whooshAsset.name,
    startTime: 13.4,
    duration: 1.4,
    assetId: whooshAsset.id,
    sourceDuration: 1.4,
  });
  whooshClip.audio.volume = 95;

  // Title Overlay
  const titleClip = createClip({
    trackId: 'track_text_1',
    type: 'text',
    name: 'Hook Title',
    startTime: 0.4,
    duration: 3.6,
    textData: {
      ...createDefaultTextData('HOW TO EDIT 10HR FOOTAGE', 'hormozi'),
      fontSize: 58,
      animation: 'pop',
    },
  });
  titleClip.transform.y = -260;

  // Animated Word-Level Captions
  const caption1 = createClip({
    trackId: 'track_caption_1',
    type: 'caption',
    name: 'Caption 1',
    startTime: 0.5,
    duration: 4.5,
    textData: {
      ...createDefaultTextData('Stop paying monthly for cloud video editors', 'hormozi'),
      words: [
        { id: createId('w'), word: 'Stop', start: 0.5, end: 1.0 },
        { id: createId('w'), word: 'paying', start: 1.0, end: 1.5 },
        { id: createId('w'), word: 'monthly', start: 1.5, end: 2.2 },
        { id: createId('w'), word: 'for', start: 2.2, end: 2.6 },
        { id: createId('w'), word: 'cloud', start: 2.6, end: 3.3 },
        { id: createId('w'), word: 'video', start: 3.3, end: 4.0 },
        { id: createId('w'), word: 'editors', start: 4.0, end: 5.0 },
      ],
    },
  });
  caption1.transform.y = 330;

  const caption2 = createClip({
    trackId: 'track_caption_1',
    type: 'caption',
    name: 'Caption 2',
    startTime: 6.2,
    duration: 5.0,
    textData: {
      ...createDefaultTextData('CutPro streams 10-hour footage straight from disk', 'karaoke-cyan'),
      words: [
        { id: createId('w'), word: 'CutPro', start: 6.2, end: 6.9 },
        { id: createId('w'), word: 'streams', start: 6.9, end: 7.6 },
        { id: createId('w'), word: '10-hour', start: 7.6, end: 8.4 },
        { id: createId('w'), word: 'footage', start: 8.4, end: 9.2 },
        { id: createId('w'), word: 'straight', start: 9.2, end: 9.9 },
        { id: createId('w'), word: 'from', start: 9.9, end: 10.4 },
        { id: createId('w'), word: 'disk', start: 10.4, end: 11.2 },
      ],
    },
  });
  caption2.transform.y = 330;

  for (const c of [clip1, clip2, clip3, musicClip, whooshClip, titleClip, caption1, caption2]) {
    store.addClip(c);
  }

  // Markers
  store.addMarker({ time: 0.5, label: 'Hook', color: '#a855f7', kind: 'highlight' });
  store.addMarker({ time: 14.0, label: 'B-Roll Drop', color: '#f59e0b', kind: 'beat' });
  store.addMarker({ time: 22.0, label: 'Outro', color: '#00e5ff', kind: 'manual' });

  // Stanley Studio word-level transcript (includes filler words & pauses for instant demo!)
  const demoTranscript: TranscriptSegment[] = [
    {
      id: 'seg_1',
      start: 0.5,
      end: 5.2,
      speaker: 'Speaker 1',
      text: 'Stop paying monthly for, um, cloud video editors.',
      viralScore: 94,
      hookReason: 'Strong contrarian hook in first 3 seconds',
      words: [
        { id: 'tw_1', word: 'Stop', start: 0.5, end: 1.0 },
        { id: 'tw_2', word: 'paying', start: 1.0, end: 1.5 },
        { id: 'tw_3', word: 'monthly', start: 1.5, end: 2.1 },
        { id: 'tw_4', word: 'for', start: 2.1, end: 2.4 },
        { id: 'tw_5', word: 'um', start: 2.4, end: 2.9, isFiller: true },
        { id: 'tw_6', word: 'cloud', start: 2.9, end: 3.5 },
        { id: 'tw_7', word: 'video', start: 3.5, end: 4.2 },
        { id: 'tw_8', word: 'editors.', start: 4.2, end: 5.2 },
      ],
    },
    {
      id: 'seg_2',
      start: 6.2,
      end: 11.8,
      speaker: 'Speaker 1',
      text: 'CutPro streams, like, 10-hour footage straight from disk with zero lag.',
      viralScore: 88,
      hookReason: 'Concrete 10-hour performance proof point',
      words: [
        { id: 'tw_9', word: 'CutPro', start: 6.2, end: 6.8 },
        { id: 'tw_10', word: 'streams', start: 6.8, end: 7.4 },
        { id: 'tw_11', word: 'like', start: 7.4, end: 7.9, isFiller: true },
        { id: 'tw_12', word: '10-hour', start: 7.9, end: 8.6 },
        { id: 'tw_13', word: 'footage', start: 8.6, end: 9.3 },
        { id: 'tw_14', word: 'straight', start: 9.3, end: 9.9 },
        { id: 'tw_15', word: 'from', start: 9.9, end: 10.3 },
        { id: 'tw_16', word: 'disk', start: 10.3, end: 10.8 },
        { id: 'tw_17', word: 'with', start: 10.8, end: 11.1 },
        { id: 'tw_18', word: 'zero', start: 11.1, end: 11.4 },
        { id: 'tw_19', word: 'lag.', start: 11.4, end: 11.8 },
      ],
    },
    {
      id: 'seg_3',
      start: 14.2,
      end: 21.5,
      speaker: 'Speaker 1',
      text: 'Uh, every Pro effect, LUT, speed curve, and auto caption runs right in your browser.',
      viralScore: 81,
      hookReason: 'High-value feature stack payoff',
      words: [
        { id: 'tw_20', word: 'Uh', start: 14.2, end: 14.8, isFiller: true },
        { id: 'tw_21', word: 'every', start: 14.8, end: 15.4 },
        { id: 'tw_22', word: 'Pro', start: 15.4, end: 15.9 },
        { id: 'tw_23', word: 'effect,', start: 15.9, end: 16.6 },
        { id: 'tw_24', word: 'LUT,', start: 16.6, end: 17.2 },
        { id: 'tw_25', word: 'speed', start: 17.2, end: 17.8 },
        { id: 'tw_26', word: 'curve,', start: 17.8, end: 18.5 },
        { id: 'tw_27', word: 'and', start: 18.5, end: 18.9 },
        { id: 'tw_28', word: 'auto', start: 18.9, end: 19.4 },
        { id: 'tw_29', word: 'caption', start: 19.4, end: 20.1 },
        { id: 'tw_30', word: 'runs', start: 20.1, end: 20.5 },
        { id: 'tw_31', word: 'in-browser.', start: 20.5, end: 21.5 },
      ],
    },
  ];
  store.setTranscript(demoTranscript);
  store.selectClip(clip1.id);
  store.setPlayhead(0.8);
  store.setPixelsPerSecond(32);
  store.setToast('Loaded CapCut Pro + Stanley Studio demo project', 'success');
}

export function addTenHourStressTestClip() {
  const store = useEditorStore.getState();
  const tenHourAsset: MediaAsset = {
    id: createId('asset_10hr'),
    name: 'VOD_Full_10hr_Stream.mp4',
    type: 'video',
    duration: 36000, // 10 hours exactly
    width: 1920,
    height: 1080,
    fps: 60,
    fileSize: 28_400_000_000, // 28.4 GB
    mimeType: 'video/mp4',
    proceduralKind: 'podcast-cam',
    waveformPeaks: makeWaveform(160, 'speech'),
    hasFileHandle: true,
    createdAt: Date.now(),
  };
  store.addAsset(tenHourAsset);
  store.addAssetToTimeline(tenHourAsset.id);
  store.setPixelsPerSecond(0.03); // Zoom to show full 10-hour timeline!
  store.setToast('Added 10-hour (28.4 GB) streaming clip — virtualized timeline active', 'success');
}
