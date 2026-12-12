'use client';

import { GithubOutlined, MenuOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Dropdown, Flex, Layout, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';
import Link from 'next/link';

const REPO_URL = 'https://github.com/xiamou7777777/VibeTools';

const MOBILE_ITEMS: MenuProps['items'] = [
  { key: 'catalog', label: <a href="/#catalog">工具库</a> },
  { key: 'categories', label: <a href="/#categories">分类</a> },
  { key: 'standards', label: <a href="/standards">收录标准</a> },
  { type: 'divider' as const },
  {
    key: 'github',
    label: (
      <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
        GitHub 仓库
      </a>
    ),
  },
  {
    key: 'contributing',
    label: (
      <a href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer">
        贡献指南
      </a>
    ),
  },
];

function openExternal(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function SiteHeader() {
  return (
    <Layout.Header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        height: 'auto',
        minHeight: 64,
        paddingInline: 24,
        paddingBlock: 10,
        display: 'flex',
        alignItems: 'center',
        background: 'rgba(255, 255, 255, 0.86)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
      }}
    >
      <Flex align="center" justify="space-between" style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}>
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            flexShrink: 0,
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 16,
              fontWeight: 800,
              background: 'linear-gradient(135deg, #2f54eb 0%, #13c2c2 100%)',
            }}
          >
            V
          </span>
          <Typography.Text strong style={{ fontSize: 18, color: '#0f172a' }}>
            VibeTools
          </Typography.Text>
        </Link>

        <Space size={4} wrap className="vt-desktop-nav">
          <Button type="text" href="/#catalog">
            工具库
          </Button>
          <Button type="text" href="/#categories">
            分类
          </Button>
          <Button type="text" href="/standards">
            收录标准
          </Button>
          <Button type="text" icon={<GithubOutlined />} onClick={() => openExternal(REPO_URL)}>
            GitHub
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openExternal(REPO_URL)}>
            提交工具
          </Button>
        </Space>

        <Flex className="vt-mobile-nav" align="center" gap={8}>
          <Button
            type="primary"
            size="small"
            icon={<PlusOutlined />}
            aria-label="提交工具"
            onClick={() => openExternal(REPO_URL)}
          />
          <Dropdown menu={{ items: MOBILE_ITEMS }} trigger={['click']} placement="bottomRight">
            <Button size="small" icon={<MenuOutlined />} aria-label="导航菜单" />
          </Dropdown>
        </Flex>
      </Flex>
    </Layout.Header>
  );
}
