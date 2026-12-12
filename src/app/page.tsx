import type { Metadata } from 'next';

import { HomeView } from '@/components/catalog';
import { tools } from '@/lib/registry';

export const metadata: Metadata = {
  title: { absolute: 'VibeTools · 发现可信的工具' },
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return <HomeView tools={tools} />;
}
