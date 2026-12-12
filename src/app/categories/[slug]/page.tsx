import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ToolCard } from '@/components/tool-card';
import { CATEGORY_DESCRIPTIONS, CATEGORY_LABELS, tools } from '@/lib/registry';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return Object.keys(CATEGORY_LABELS).map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const label = CATEGORY_LABELS[slug];
  if (!label) return { title: '分类不存在' };

  return {
    title: `${label}工具`,
    description: CATEGORY_DESCRIPTIONS[slug],
    alternates: { canonical: `/categories/${slug}` },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const label = CATEGORY_LABELS[slug];
  if (!label) notFound();

  const list = tools.filter((tool) => tool.category === slug);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px 80px' }}>
      <nav style={{ display: 'flex', gap: 8, color: '#64748b', fontSize: 14 }}>
        <Link href="/" style={{ color: '#2f54eb' }}>
          首页
        </Link>
        <span>/</span>
        <Link href="/categories" style={{ color: '#2f54eb' }}>
          分类
        </Link>
        <span>/</span>
        <span>{label}</span>
      </nav>

      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 12,
          flexWrap: 'wrap',
          margin: '22px 0 6px',
        }}
      >
        <h1 style={{ margin: 0, fontSize: 'clamp(30px, 4vw, 42px)', lineHeight: 1.1 }}>{label}</h1>
        <span
          style={{
            background: '#eef3ff',
            color: '#2f54eb',
            borderRadius: 999,
            padding: '2px 10px',
            fontSize: 13,
          }}
        >
          {list.length} 个工具
        </span>
      </div>
      <p style={{ color: '#64748b', fontSize: 16, marginBottom: 28 }}>
        {CATEGORY_DESCRIPTIONS[slug]} 进入工具详情可查看清单、版本与信任级别。
      </p>

      {list.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 18,
          }}
        >
          {list.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      ) : (
        <p style={{ color: '#64748b', padding: '48px 0' }}>
          这个分类还没有收录工具。可以到{' '}
          <Link href="/tools" style={{ color: '#2f54eb' }}>
            全部工具
          </Link>{' '}
          看看其他条目，或按{' '}
          <Link href="/standards" style={{ color: '#2f54eb' }}>
            收录标准
          </Link>{' '}
          提交。
        </p>
      )}

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 28 }}>
        <Link href="/categories" style={{ color: '#2f54eb' }}>
          ← 全部分类
        </Link>
        <Link href="/tools" style={{ color: '#2f54eb' }}>
          浏览全部工具 →
        </Link>
      </div>
    </div>
  );
}
