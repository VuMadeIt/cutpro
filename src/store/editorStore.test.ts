import { beforeEach, describe, expect, it } from 'vitest';
import { useEditorStore } from '@/store/editorStore';
import { createClip } from '@/lib/defaults';

describe('editorStore NLE operations', () => {
  beforeEach(() => {
    useEditorStore.getState().resetProject();
  });

  it('splits a clip at playhead and supports undo/redo', () => {
    const clip = createClip({
      trackId: 'track_main_video',
      type: 'video',
      name: 'Podcast 10hr',
      startTime: 0,
      duration: 36000, // 10 hours!
      sourceDuration: 36000,
    });
    useEditorStore.getState().addClip(clip);
    useEditorStore.getState().setPlayhead(18000);
    const splitCount = useEditorStore.getState().splitClipAtTime();
    expect(splitCount).toBe(1);
    expect(useEditorStore.getState().clips).toHaveLength(2);
    expect(useEditorStore.getState().clips[0].duration).toBe(18000);
    expect(useEditorStore.getState().clips[1].startTime).toBe(18000);
    expect(useEditorStore.getState().clips[1].sourceStart).toBe(18000);

    useEditorStore.getState().undo();
    expect(useEditorStore.getState().clips).toHaveLength(1);
    expect(useEditorStore.getState().clips[0].duration).toBe(36000);

    useEditorStore.getState().redo();
    expect(useEditorStore.getState().clips).toHaveLength(2);
  });

  it('ripple-cuts multiple time ranges cleanly across synced tracks (Stanley Studio)', () => {
    const video = createClip({
      trackId: 'track_main_video',
      type: 'video',
      name: 'Main',
      startTime: 0,
      duration: 20,
      sourceDuration: 20,
    });
    const audio = createClip({
      trackId: 'track_audio_1',
      type: 'audio',
      name: 'Voice',
      startTime: 0,
      duration: 20,
      sourceDuration: 20,
    });
    useEditorStore.getState().addClip(video);
    useEditorStore.getState().addClip(audio);

    // Cut [2..4] (2s) and [10..13] (3s) -> total 5s removed, final duration 15s
    const removed = useEditorStore.getState().rippleCutTimeRanges([
      { start: 2, end: 4 },
      { start: 10, end: 13 },
    ]);
    expect(removed).toBeCloseTo(5, 3);
    const finalClips = useEditorStore.getState().clips;
    const mainClips = finalClips.filter((c) => c.trackId === 'track_main_video');
    expect(mainClips).toHaveLength(3);
    const totalDur = mainClips.reduce((acc, c) => acc + c.duration, 0);
    expect(totalDur).toBeCloseTo(15, 3);
  });

  it('creates freeze frames and extracts audio', () => {
    const clip = createClip({
      trackId: 'track_main_video',
      type: 'video',
      name: 'Cam A',
      startTime: 0,
      duration: 10,
      sourceDuration: 10,
    });
    useEditorStore.getState().addClip(clip);
    useEditorStore.getState().setPlayhead(4);
    useEditorStore.getState().freezeFrameAtPlayhead();

    const clipsAfterFreeze = useEditorStore.getState().clips;
    expect(clipsAfterFreeze.some((c) => c.frozen && c.duration === 3)).toBe(true);

    useEditorStore.getState().selectClip(clip.id);
    useEditorStore.getState().extractAudioFromSelectedClip();
    const audioClips = useEditorStore.getState().clips.filter((c) => c.type === 'audio');
    expect(audioClips).toHaveLength(1);
  });
});
