import type { Metadata } from 'next';

import { StandardsView } from '@/components/standards-view';

export const metadata: Metadata = {
  title: '收录与信任标准',
  description:
    'VibeTools 的信任级别、收录审查流程、下载与嵌入政策，以及如何提交工具。清单驱动，信任可查。',
  alternates: { canonical: '/standards' },
};

export default function StandardsPage() {
  return <StandardsView />;
}
