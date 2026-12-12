'use client';

import { ArrowRightOutlined } from '@ant-design/icons';
import { Card, Col, Flex, Row, Tag, Typography } from 'antd';
import {
  Boxes,
  Code2,
  FileText,
  FileType2,
  Image as ImageIcon,
  Palette,
  Shield,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';

import { CATEGORY_DESCRIPTIONS, CATEGORY_LABELS, tools } from '@/lib/registry';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  text: FileText,
  media: ImageIcon,
  pdf: FileType2,
  developer: Code2,
  design: Palette,
  productivity: Timer,
  security: Shield,
  other: Boxes,
};

const counts = new Map<string, number>();
for (const tool of tools) {
  counts.set(tool.category, (counts.get(tool.category) ?? 0) + 1);
}

export function CategoriesView() {
  return (
    <>
      <section
        style={{
          padding: '48px 24px 32px',
          background:
            'radial-gradient(1200px 520px at 12% -10%, #dbe4ff 0%, rgba(219, 228, 255, 0) 62%), linear-gradient(180deg, #f7f9ff 0%, #f5f7fb 100%)',
        }}
      >
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <Tag color="blue" style={{ borderRadius: 999, paddingInline: 12 }}>
            分类浏览
          </Tag>
          <Typography.Title
            level={1}
            style={{
              margin: '18px 0 14px',
              fontSize: 'clamp(30px, 4vw, 42px)',
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            按分类找工具
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ fontSize: 18, maxWidth: 720 }}>
            八个固定分类覆盖主流使用场景；每个工具只属于一个分类，进入分类后可继续按形态筛选。
          </Typography.Paragraph>
        </div>
      </section>

      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px 80px' }}>
        <Row gutter={[18, 18]}>
          {Object.entries(CATEGORY_LABELS).map(([slug, label]) => {
            const Icon = CATEGORY_ICONS[slug] ?? Boxes;
            const count = counts.get(slug) ?? 0;
            return (
              <Col key={slug} xs={24} sm={12} lg={8}>
                <Link href={`/categories/${slug}`} style={{ display: 'block', height: '100%' }}>
                  <Card
                    hoverable
                    style={{ height: '100%', borderRadius: 16 }}
                    styles={{ body: { padding: 22 } }}
                  >
                    <Flex vertical gap={14} style={{ height: '100%' }}>
                      <Flex align="center" justify="space-between">
                        <span
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 12,
                            background: '#eef3ff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon size={20} color="#2f54eb" />
                        </span>
                        <Tag style={{ marginInlineEnd: 0 }}>{count} 个</Tag>
                      </Flex>
                      <div>
                        <Typography.Title level={5} style={{ margin: 0 }}>
                          {label}
                        </Typography.Title>
                        <Typography.Paragraph type="secondary" style={{ margin: '6px 0 0' }}>
                          {CATEGORY_DESCRIPTIONS[slug]}
                        </Typography.Paragraph>
                      </div>
                      <Flex justify="flex-end" style={{ marginTop: 'auto' }}>
                        <ArrowRightOutlined style={{ color: '#2f54eb' }} />
                      </Flex>
                    </Flex>
                  </Card>
                </Link>
              </Col>
            );
          })}
        </Row>
      </section>
    </>
  );
}
