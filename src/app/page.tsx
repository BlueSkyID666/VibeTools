import type { Metadata } from 'next';

import { HomeView } from '@/components/catalog';
import { tools } from '@/lib/registry';

export const metadata: Metadata = {
  title: '发现可信的工具',
};

export default function HomePage() {
  return <HomeView tools={tools} />;
}
