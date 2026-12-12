import type { Metadata } from 'next';

import { HomeView } from '@/components/catalog';
import { tools } from '@/lib/registry';

export const metadata: Metadata = {
  title: '全部工具',
  description: '按关键词、形态和分类浏览 VibeTools 收录的全部工具。',
  alternates: { canonical: '/tools' },
};

export default function ToolsPage() {
  return <HomeView tools={tools} mode="directory" />;
}
