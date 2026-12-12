'use client';

import { HeartOutlined } from '@ant-design/icons';
import { Button, Col, Empty, Flex, Row, Skeleton, Typography } from 'antd';
import Link from 'next/link';

import type { RegistryTool } from '@/lib/registry';
import { useFavorites } from '@/lib/use-favorites';

import { ToolCard } from './tool-card';

export function FavoritesView({ tools }: { tools: RegistryTool[] }) {
  const { favorites, ready } = useFavorites();
  const favoriteTools = tools.filter((tool) => favorites.includes(tool.id));

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '56px 24px 72px' }}>
      <Flex align="center" gap={10}>
        <HeartOutlined style={{ fontSize: 26, color: '#f5222d' }} />
        <Typography.Title level={1} style={{ margin: 0, fontSize: 'clamp(30px, 4vw, 42px)' }}>
          我的收藏
        </Typography.Title>
      </Flex>
      <Typography.Paragraph type="secondary" style={{ marginTop: 10, fontSize: 16 }}>
        收藏保存在本机浏览器里，不会上传；换设备或清空站点数据后会丢失。
      </Typography.Paragraph>

      {!ready ? (
        <Skeleton active paragraph={{ rows: 6 }} style={{ marginTop: 32 }} />
      ) : favoriteTools.length === 0 ? (
        <Empty
          style={{ marginTop: 56 }}
          description="还没有收藏任何工具"
        >
          <Link href="/tools">
            <Button type="primary">去工具目录看看</Button>
          </Link>
        </Empty>
      ) : (
        <Row gutter={[18, 18]} style={{ marginTop: 28 }}>
          {favoriteTools.map((tool) => (
            <Col key={tool.id} xs={24} sm={12} lg={8} xl={6}>
              <ToolCard tool={tool} />
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
