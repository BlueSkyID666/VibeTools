import type { Metadata } from 'next';

import { CategoriesView } from '@/components/categories-view';

export const metadata: Metadata = {
  title: '分类浏览',
  description: '按文本、媒体、PDF、开发、设计、效率、安全等分类浏览 VibeTools 收录的工具。',
  alternates: { canonical: '/categories' },
};

export default function CategoriesPage() {
  return <CategoriesView />;
}
