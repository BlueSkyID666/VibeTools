'use client';

import { ArrowRightOutlined } from '@ant-design/icons';
import { Card, Flex, Tag, Typography } from 'antd';
import Link from 'next/link';

import type { RegistryTool } from '@/lib/registry';
import { categoryLabel } from '@/lib/registry';

import { FavoriteButton } from './favorite-button';
import { IconBadge, KindTag, TrustTag } from './tool-visuals';

export function ToolCard({ tool }: { tool: RegistryTool }) {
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
            <Flex align="center" gap={4}>
              <FavoriteButton toolId={tool.id} />
              <TrustTag level={tool.trust.level} />
            </Flex>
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
