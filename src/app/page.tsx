'use client';

import React from 'react';
import { StudioShell } from '@/components/layout/StudioShell';
import { MediaPanel } from '@/components/panels/MediaPanel';
import { Timeline } from '@/components/timeline/Timeline';
import { loadDemoStudioProject } from '@/lib/demoProject';

export default function HomePage() {
  return (
    <StudioShell
      leftDrawer={<MediaPanel />}
      timeline={<Timeline />}
      onLoadDemo={loadDemoStudioProject}
    />
  );
}
