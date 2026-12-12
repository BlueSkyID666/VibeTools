'use client';

import { ArrowLeftOutlined, ExportOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Flex, Tag, Typography } from 'antd';

import type { RegistryTool } from '@/lib/registry';
import { TrustTag } from './tool-visuals';

export function GoConfirmView({ tool }: { tool: RegistryTool }) {
  const web = tool.web;
  if (!web) return null;

  let host = web.url;
  try {
    host = new URL(web.url).host;
  } catch {
    // 清单已校验；这里只做展示兜底。
  }

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '64px 24px' }}>
      <Card style={{ borderRadius: 18 }} styles={{ body: { padding: 32 } }}>
        <Flex vertical gap={16}>
          <Typography.Title level={2} style={{ margin: 0 }}>
            即将离开 VibeTools
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
            你要访问的是外部网站 <Typography.Text strong>{tool.name}</Typography.Text>（{host}）。
            VibeTools 只做收录与信任记录，不控制该站点的内容、账号或隐私政策。
          </Typography.Paragraph>

          <Alert
            type="warning"
            showIcon
            message="请确认目标域名"
            description={<span style={{ wordBreak: 'break-all' }}>目标地址：{web.url}</span>}
          />

          <Flex gap={12} wrap align="center">
            <Button
              type="primary"
              size="large"
              icon={<ExportOutlined />}
              onClick={() => window.open(web.url, '_blank', 'noopener,noreferrer')}
            >
              继续访问
            </Button>
            <Button size="large" icon={<ArrowLeftOutlined />} href={tool.route}>
              返回工具页
            </Button>
            <Tag>{web.mode === 'embed' ? '可嵌入' : '新窗口打开'}</Tag>
          </Flex>

          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            信任级别 <TrustTag level={tool.trust.level} /> 代表收录时的评审结论，不代表站点当前内容绝对安全。
          </Typography.Text>
        </Flex>
      </Card>
    </div>
  );
}
