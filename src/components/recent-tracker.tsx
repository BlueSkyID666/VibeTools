'use client';

import { useEffect } from 'react';

import { recordRecent } from '@/lib/use-recent';

export function RecentTracker({ toolId }: { toolId: string }) {
  useEffect(() => {
    recordRecent(toolId);
  }, [toolId]);

  return null;
}
