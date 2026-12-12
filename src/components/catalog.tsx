'use client';

import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons';
import {
  Card,
  Col,
  Empty,
  Flex,
  Input,
  Row,
  Segmented,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import type { RegistryTool, ToolKind } from '@/lib/registry';
import { categoryLabel } from '@/lib/registry';

import { IconBadge, KindTag, TrustTag } from './tool-visuals';

type KindFilter = 'all' | ToolKind;

const KIND_OPTIONS: Array<{ label: string; value: KindFilter }> = [
  { label: '全部形态', value: 'all' },
  { label: '浏览器内', value: 'native' },
  { label: '网站', value: 'web' },
  { label: '桌面程序', value: 'download' },
];

function ToolCard({ tool }: { tool: RegistryTool }) {
  return (
    <Link href={tool.route} style={{ display: 'block', height: '100%' }}>
      <Card
        hoverable
        style={{ height: '100%', borderRadius: 16 }}
        styles={{ body: { padding: 22, height: '100%' } }}
      >
        <Flex vertical gap={16} style={{ height: '100%' }}>
          <Flex align="flex-start" justify="space-between" gap={12}>
            <IconBadge icon={tool.icon} />
            <TrustTag level={tool.trust.level} />
          </Flex>

          <div>
            <Flex align="center" gap={8} wrap>
              <Typography.Title level={5} style={{ margin: 0 }}>
                {tool.name}
              </Typography.Title>
              {tool.featured ? (
                <Tag color="gold" style={{ marginInlineEnd: 0 }}>
                  精选
                </Tag>
              ) : null}
            </Flex>
            <Typography.Paragraph
              type="secondary"
              ellipsis={{ rows: 2 }}
              style={{ margin: '6px 0 0', minHeight: 44 }}
            >
              {tool.description}
            </Typography.Paragraph>
          </div>

          <div style={{ marginTop: 'auto' }}>
            <Flex align="center" justify="space-between" gap={8}>
              <Flex gap={6} wrap>
                <Tag style={{ marginInlineEnd: 0 }}>{categoryLabel(tool.category)}</Tag>
                <KindTag kind={tool.kind} />
              </Flex>
              <ArrowRightOutlined style={{ color: '#2f54eb' }} />
            </Flex>
          </div>
        </Flex>
      </Card>
    </Link>
  );
}

export function HomeView({ tools }: { tools: RegistryTool[] }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  const [category, setCategory] = useState<string>('all');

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (kind !== 'all' && tool.kind !== kind) return false;
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      return [tool.name, tool.description, tool.author.name, ...(tool.tags ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [tools, kind, category, query]);

  const verifiedCount = tools.filter((tool) => tool.trust.level !== 'community').length;
  const nativeCount = tools.filter((tool) => tool.kind === 'native').length;

  return (
    <>
      <section
        style={{
          padding: '72px 24px 40px',
          background:
            'radial-gradient(1200px 520px at 12% -10%, #dbe4ff 0%, rgba(219, 228, 255, 0) 62%), linear-gradient(180deg, #f7f9ff 0%, #f5f7fb 100%)',
        }}
      >
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Tag color="blue" style={{ borderRadius: 999, paddingInline: 12 }}>
            清单驱动 · 信任可查
          </Tag>
          <Typography.Title
            style={{
              margin: '18px 0 14px',
              fontSize: 'clamp(34px, 5vw, 56px)',
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            发现可信的工具，
            <br />
            从浏览器到桌面。
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ fontSize: 18, maxWidth: 720 }}>
            浏览器内原生工具、已审核的外部网站、可下载的桌面程序。每个条目都有清单、版本与信任级别，
            收录标准写在公开仓库里。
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
            <Segmented
              size="large"
              options={KIND_OPTIONS}
              value={kind}
              onChange={(value) => setKind(value as KindFilter)}
            />
          </Flex>

          <Flex gap={40} wrap style={{ marginTop: 34 }}>
            <Statistic title="已收录" value={tools.length} suffix="个工具" />
            <Statistic title="官方 / 已验证" value={verifiedCount} suffix="个" />
            <Statistic title="浏览器内运行" value={nativeCount} suffix="个" />
          </Flex>
        </div>
      </section>

      <section id="categories" style={{ maxWidth: 1200, margin: '0 auto', padding: '8px 24px 0' }}>
        <Segmented
          block
          options={categoryOptions}
          value={category}
          onChange={(value) => setCategory(String(value))}
        />
      </section>

      <section id="catalog" style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 24px 80px' }}>
        <Flex align="baseline" justify="space-between" style={{ marginBottom: 18 }}>
          <Typography.Title level={3} style={{ margin: 0 }}>
            工具目录
          </Typography.Title>
          <Typography.Text type="secondary">
            {filtered.length} / {tools.length}
          </Typography.Text>
        </Flex>

        {filtered.length > 0 ? (
          <Row gutter={[18, 18]}>
            {filtered.map((tool) => (
              <Col key={tool.id} xs={24} sm={12} lg={8}>
                <ToolCard tool={tool} />
              </Col>
            ))}
          </Row>
        ) : (
          <Empty description="没有匹配的工具，换个关键词或筛选条件试试" style={{ padding: '64px 0' }} />
        )}
      </section>
    </>
  );
}
