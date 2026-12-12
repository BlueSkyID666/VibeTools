'use client';

import { GithubOutlined } from '@ant-design/icons';
import { Col, Flex, Row, Typography } from 'antd';
import Link from 'next/link';

const REPO_URL = 'https://github.com/xiamou7777777/VibeTools';

const COLUMNS: Array<{
  title: string;
  links: Array<{ label: string; href: string; external?: boolean }>;
}> = [
  {
    title: '产品',
    links: [
      { label: '工具目录', href: '/tools' },
      { label: '分类浏览', href: '/categories' },
      { label: '我的收藏', href: '/favorites' },
      { label: '收录标准', href: '/standards' },
    ],
  },
  {
    title: '文档',
    links: [
      { label: '架构设计', href: `${REPO_URL}/blob/main/docs/01-Architecture.md`, external: true },
      { label: '清单规范', href: `${REPO_URL}/blob/main/docs/02-Manifest-Spec.md`, external: true },
      { label: '贡献指南', href: `${REPO_URL}/blob/main/CONTRIBUTING.md`, external: true },
    ],
  },
  {
    title: '信任',
    links: [
      { label: '信任级别', href: '/standards#trust' },
      { label: '下载安全', href: '/standards#download' },
      { label: '嵌入政策', href: '/standards#embed' },
    ],
  },
  {
    title: '项目',
    links: [
      { label: 'GitHub 仓库', href: REPO_URL, external: true },
      { label: '问题反馈', href: `${REPO_URL}/issues`, external: true },
      { label: 'Apache-2.0', href: `${REPO_URL}/blob/main/LICENSE`, external: true },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer style={{ marginTop: 'auto', borderTop: '1px solid rgba(15, 23, 42, 0.08)', background: '#fff' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px 24px' }}>
        <Row gutter={[32, 28]}>
          <Col xs={24} md={9}>
            <Flex align="center" gap={10}>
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
            </Flex>
            <Typography.Paragraph type="secondary" style={{ margin: '14px 0 0', maxWidth: 340 }}>
              清单驱动的工具目录：浏览器内工具、外部网站与桌面程序，一个界面发现、比较、进入。
            </Typography.Paragraph>
            <Flex gap={14} align="center" style={{ marginTop: 14 }}>
              <Link href={REPO_URL} target="_blank" rel="noreferrer" aria-label="GitHub 仓库">
                <GithubOutlined style={{ fontSize: 18, color: '#64748b' }} />
              </Link>
            </Flex>
          </Col>

          {COLUMNS.map((column) => (
            <Col key={column.title} xs={12} md={column.title === '产品' ? 4 : 3}>
              <Typography.Text strong>{column.title}</Typography.Text>
              <Flex vertical gap={8} style={{ marginTop: 12 }}>
                {column.links.map((link) =>
                  link.external ? (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#64748b', fontSize: 13 }}
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link key={link.label} href={link.href} style={{ color: '#64748b', fontSize: 13 }}>
                      {link.label}
                    </Link>
                  ),
                )}
              </Flex>
            </Col>
          ))}
        </Row>

        <Flex
          justify="space-between"
          gap={12}
          wrap
          style={{
            marginTop: 32,
            paddingTop: 18,
            borderTop: '1px solid rgba(15, 23, 42, 0.06)',
            color: '#94a3b8',
            fontSize: 12,
          }}
        >
          <span>© {new Date().getFullYear()} VibeTools · 清单驱动 · 信任可查</span>
          <span>内容与清单以 GitHub 仓库为准</span>
        </Flex>
      </div>
    </footer>
  );
}
