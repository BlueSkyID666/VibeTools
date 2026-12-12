import type { Metadata } from 'next';

import { FavoritesView } from '@/components/favorites-view';
import { tools } from '@/lib/registry';

export const metadata: Metadata = {
  title: '我的收藏',
  description: '保存在本机浏览器里的 VibeTools 收藏，不会上传。',
  robots: { index: false, follow: true },
  alternates: { canonical: '/favorites' },
};

export default function FavoritesPage() {
  return <FavoritesView tools={tools} />;
}
