'use client';

import { GithubOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Flex, Layout, Space, Typography } from 'antd';
import Link from 'next/link';

const REPO_URL = 'https://github.com/xiamou7777777/VibeTools';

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
        height: 64,
        paddingInline: 24,
        display: 'flex',
        alignItems: 'center',
        background: 'rgba(255, 255, 255, 0.86)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
      }}
    >
      <Flex align="center" justify="space-between" style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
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

        <Space size={4} wrap>
          <Button type="text" href="/#catalog">
            工具库
          </Button>
          <Button type="text" href="/#categories">
            分类
          </Button>
          <Button type="text" icon={<GithubOutlined />} onClick={() => openExternal(REPO_URL)}>
            GitHub
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openExternal(REPO_URL)}>
            提交工具
          </Button>
        </Space>
      </Flex>
    </Layout.Header>
  );
}
