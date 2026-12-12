'use client';

import { SearchOutlined } from '@ant-design/icons';
import {
  Button,
  Col,
  Empty,
  Flex,
  Input,
  Row,
  Segmented,
  Select,
  Space,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

import type { RegistryTool, ToolKind, TrustLevel } from '@/lib/registry';
import { categoryLabel } from '@/lib/registry';
import { useRecent } from '@/lib/use-recent';

import { ToolCard } from './tool-card';

type KindFilter = 'all' | ToolKind;
type SortKey = 'featured' | 'newest' | 'name';

const KIND_OPTIONS: Array<{ label: string; value: KindFilter }> = [
  { label: '全部形态', value: 'all' },
  { label: '浏览器内', value: 'native' },
  { label: '网站', value: 'web' },
  { label: '桌面程序', value: 'download' },
];

const SORT_OPTIONS: Array<{ label: string; value: SortKey }> = [
  { label: '精选优先', value: 'featured' },
  { label: '最近评审', value: 'newest' },
  { label: '名称 A-Z', value: 'name' },
];

const TRUST_RANK: Record<TrustLevel, number> = {
  official: 0,
  verified: 1,
  community: 2,
};

const KIND_VALUES: KindFilter[] = ['all', 'native', 'web', 'download'];
const SORT_VALUES: SortKey[] = ['featured', 'newest', 'name'];

function readUrlState() {
  if (typeof window === 'undefined') {
    return {
      query: '',
      kind: 'all' as KindFilter,
      category: 'all',
      tag: '',
      sort: 'featured' as SortKey,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const kindParam = params.get('kind') ?? 'all';
  const sortParam = params.get('sort') ?? 'featured';

  return {
    query: params.get('q') ?? '',
    kind: KIND_VALUES.includes(kindParam as KindFilter) ? (kindParam as KindFilter) : 'all',
    category: params.get('category') ?? 'all',
    tag: params.get('tag') ?? '',
    sort: SORT_VALUES.includes(sortParam as SortKey) ? (sortParam as SortKey) : 'featured',
  };
}

export function HomeView({
  tools,
  mode = 'home',
}: {
  tools: RegistryTool[];
  mode?: 'home' | 'directory';
}) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  const [category, setCategory] = useState<string>('all');
  const [tag, setTag] = useState('');
  const [sort, setSort] = useState<SortKey>('featured');
  const [urlReady, setUrlReady] = useState(false);

  useEffect(() => {
    const state = readUrlState();
    setQuery(state.query);
    setKind(state.kind);
    setCategory(state.category);
    setTag(state.tag);
    setSort(state.sort);
    setUrlReady(true);
  }, []);

  useEffect(() => {
    if (!urlReady) return;

    const params = new URLSearchParams();
    const trimmed = query.trim();
    if (trimmed) params.set('q', trimmed);
    if (kind !== 'all') params.set('kind', kind);
    if (category !== 'all') params.set('category', category);
    if (tag) params.set('tag', tag);
    if (sort !== 'featured') params.set('sort', sort);

    const search = params.toString();
    const next = `${window.location.pathname}${search ? `?${search}` : ''}`;
    window.history.replaceState(null, '', next);
  }, [query, kind, category, tag, sort, urlReady]);

  const categoryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tool of tools) {
      counts.set(tool.category, (counts.get(tool.category) ?? 0) + 1);
    }
    return [
      { label: `全部 ${tools.length}`, value: 'all' },
      ...Array.from(counts.entries()).map(([value, count]) => ({
        label: `${categoryLabel(value)} ${count}`,
        value,
      })),
    ];
  }, [tools]);

  const tagOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tool of tools) {
      for (const item of tool.tags ?? []) {
        counts.set(item, (counts.get(item) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 16);
  }, [tools]);

  const { ids: recentIds } = useRecent();
  const recentTools = useMemo(
    () =>
      recentIds
        .map((id) => tools.find((tool) => tool.id === id))
        .filter((tool): tool is RegistryTool => Boolean(tool)),
    [recentIds, tools],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (kind !== 'all' && tool.kind !== kind) return false;
      if (category !== 'all' && tool.category !== category) return false;
      if (tag && !(tool.tags ?? []).includes(tag)) return false;
      if (!q) return true;
      return [tool.name, tool.description, tool.author.name, ...(tool.tags ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [tools, kind, category, tag, query]);

  const visible = useMemo(() => {
    const collator = new Intl.Collator('zh-CN');
    return [...filtered].sort((a, b) => {
      if (sort === 'name') return collator.compare(a.name, b.name);
      if (sort === 'newest') {
        const reviewed = (b.trust.reviewedAt ?? '').localeCompare(a.trust.reviewedAt ?? '');
        return reviewed !== 0 ? reviewed : collator.compare(a.name, b.name);
      }
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      const trust = TRUST_RANK[a.trust.level] - TRUST_RANK[b.trust.level];
      return trust !== 0 ? trust : collator.compare(a.name, b.name);
    });
  }, [filtered, sort]);

  const hasFilters =
    query.trim() !== '' || kind !== 'all' || category !== 'all' || tag !== '' || sort !== 'featured';

  const resetFilters = () => {
    setQuery('');
    setKind('all');
    setCategory('all');
    setTag('');
    setSort('featured');
  };

  const verifiedCount = tools.filter((tool) => tool.trust.level !== 'community').length;
  const nativeCount = tools.filter((tool) => tool.kind === 'native').length;

  return (
    <>
      <section
        style={{
          padding: mode === 'directory' ? '48px 24px 32px' : '72px 24px 40px',
          background:
            'radial-gradient(1200px 520px at 12% -10%, #dbe4ff 0%, rgba(219, 228, 255, 0) 62%), linear-gradient(180deg, #f7f9ff 0%, #f5f7fb 100%)',
        }}
      >
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Tag color="blue" style={{ borderRadius: 999, paddingInline: 12 }}>
            {mode === 'directory' ? '工具目录' : '清单驱动 · 信任可查'}
          </Tag>
          <Typography.Title
            style={{
              margin: '18px 0 14px',
              fontSize: mode === 'directory' ? 'clamp(30px, 4vw, 42px)' : 'clamp(34px, 5vw, 56px)',
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            {mode === 'directory' ? (
              '全部工具'
            ) : (
              <>
                发现可信的工具，
                <br />
                从浏览器到桌面。
              </>
            )}
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ fontSize: 18, maxWidth: 720 }}>
            {mode === 'directory'
              ? '按关键词、形态和分类浏览全部条目；每个工具都有清单、版本与信任级别。'
              : '浏览器内原生工具、已审核的外部网站、可下载的桌面程序。每个条目都有清单、版本与信任级别，收录标准写在公开仓库里。'}
          </Typography.Paragraph>

          <Flex gap={12} wrap style={{ marginTop: 26 }}>
            <Input
              size="large"
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索工具、标签或作者…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              style={{ maxWidth: 420 }}
            />
            <div style={{ maxWidth: '100%', overflowX: 'auto' }}>
              <Segmented
                size="large"
                options={KIND_OPTIONS}
                value={kind}
                onChange={(value) => setKind(value as KindFilter)}
              />
            </div>
          </Flex>

          <Flex gap={40} wrap style={{ marginTop: 34 }}>
            <Statistic title="已收录" value={tools.length} suffix="个工具" />
            <Statistic title="官方 / 已验证" value={verifiedCount} suffix="个" />
            <Statistic title="浏览器内运行" value={nativeCount} suffix="个" />
          </Flex>

          {mode === 'directory' ? (
            <Link href="/categories" style={{ display: 'inline-block', marginTop: 18, color: '#2f54eb' }}>
              按分类浏览 →
            </Link>
          ) : null}
        </div>
      </section>

      <section id="categories" style={{ maxWidth: 1200, margin: '0 auto', padding: '8px 24px 0' }}>
        <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
          <Segmented
            block
            options={categoryOptions}
            value={category}
            onChange={(value) => setCategory(String(value))}
            style={{ minWidth: 560 }}
          />
        </div>
      </section>

      {tagOptions.length > 0 ? (
        <section style={{ maxWidth: 1200, margin: '0 auto', padding: '12px 24px 0' }}>
          <Flex align="center" gap={6} wrap>
            <Typography.Text type="secondary" style={{ marginRight: 4 }}>
              标签
            </Typography.Text>
            <Tag.CheckableTag checked={tag === ''} onChange={() => setTag('')}>
              全部
            </Tag.CheckableTag>
            {tagOptions.map(([value, count]) => (
              <Tag.CheckableTag
                key={value}
                checked={tag === value}
                onChange={() => setTag(tag === value ? '' : value)}
              >
                {value} {count}
              </Tag.CheckableTag>
            ))}
          </Flex>
        </section>
      ) : null}

      {recentTools.length > 0 ? (
        <section id="recent" style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 24px 0' }}>
          <Flex align="baseline" justify="space-between" gap={12} wrap>
            <Typography.Title level={4} style={{ margin: 0 }}>
              最近浏览
            </Typography.Title>
            <Typography.Text type="secondary">只保存在本机</Typography.Text>
          </Flex>
          <Row gutter={[18, 18]} style={{ marginTop: 12 }}>
            {recentTools.slice(0, 3).map((tool) => (
              <Col key={tool.id} xs={24} sm={12} lg={8}>
                <ToolCard tool={tool} />
              </Col>
            ))}
          </Row>
        </section>
      ) : null}

      <section id="catalog" style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 24px 80px' }}>
        <Flex align="center" justify="space-between" gap={12} wrap style={{ marginBottom: 18 }}>
          <Flex align="baseline" gap={10} wrap>
            <Typography.Title level={3} style={{ margin: 0 }}>
              工具目录
            </Typography.Title>
            <Typography.Text type="secondary">
              {visible.length} / {tools.length}
            </Typography.Text>
          </Flex>

          <Space size={8} wrap>
            <Typography.Text type="secondary">排序</Typography.Text>
            <Select
              size="middle"
              value={sort}
              options={SORT_OPTIONS}
              onChange={(value) => setSort(value)}
              style={{ width: 132 }}
              aria-label="排序方式"
            />
            {hasFilters ? (
              <Button onClick={resetFilters} size="middle">
                重置筛选
              </Button>
            ) : null}
          </Space>
        </Flex>

        {visible.length > 0 ? (
          <Row gutter={[18, 18]}>
            {visible.map((tool) => (
              <Col key={tool.id} xs={24} sm={12} lg={8}>
                <ToolCard tool={tool} />
              </Col>
            ))}
          </Row>
        ) : (
          <Empty
            description="没有匹配的工具，换个关键词或筛选条件试试"
            style={{ padding: '64px 0' }}
          >
            <Button type="primary" onClick={resetFilters}>
              清空筛选
            </Button>
          </Empty>
        )}
      </section>
    </>
  );
}
