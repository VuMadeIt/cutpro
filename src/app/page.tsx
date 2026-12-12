'use client';

import React from 'react';
import { StudioShell } from '@/components/layout/StudioShell';
import { MediaPanel } from '@/components/panels/MediaPanel';
import {
  AdjustmentsPanel,
  EffectsPanel,
  FiltersPanel,
  StickersPanel,
  TransitionsPanel,
} from '@/components/panels/VisualPanels';
import { VideoPlayer } from '@/components/player/VideoPlayer';
import { InspectorPanel } from '@/components/inspector/InspectorPanel';
import { Timeline } from '@/components/timeline/Timeline';
import { loadDemoStudioProject } from '@/lib/demoProject';
import { useEditorStore } from '@/store/editorStore';

export default function HomePage() {
  const activeLeftTab = useEditorStore((s) => s.activeLeftTab);

  let leftDrawer: React.ReactNode = <MediaPanel />;
  if (activeLeftTab === 'effects') leftDrawer = <EffectsPanel />;
  else if (activeLeftTab === 'transitions') leftDrawer = <TransitionsPanel />;
  else if (activeLeftTab === 'filters') leftDrawer = <FiltersPanel />;
  else if (activeLeftTab === 'stickers') leftDrawer = <StickersPanel />;
  else if (activeLeftTab === 'adjustments') leftDrawer = <AdjustmentsPanel />;

  return (
    <StudioShell
      leftDrawer={leftDrawer}
      player={<VideoPlayer />}
      inspector={<InspectorPanel />}
      timeline={<Timeline />}
      onLoadDemo={loadDemoStudioProject}
    />
  );
}
