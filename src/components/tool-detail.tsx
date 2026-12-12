'use client';

import {
  ArrowLeftOutlined,
  DownloadOutlined,
  ExportOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  Col,
  Descriptions,
  Flex,
  List,
  Modal,
  Row,
  Tag,
  Typography,
} from 'antd';
import Link from 'next/link';
import { useState } from 'react';

import type { DownloadArtifact, RegistryTool } from '@/lib/registry';
import { categoryLabel, formatBytes, KIND_LABELS } from '@/lib/registry';

import { FavoriteButton } from './favorite-button';
import { RecentTracker } from './recent-tracker';
import { NativeRunner } from './native-runner';
import { RelatedTools } from './related-tools';
import { IconBadge, KindTag, TrustTag } from './tool-visuals';

const STATUS_LABELS: Record<RegistryTool['status'], string> = {
  stable: '稳定',
  beta: 'Beta',
  deprecated: '已弃用',
};

const RUNTIME_LABELS: Record<NonNullable<RegistryTool['native']>['runtime'], string> = {
  client: 'Client',
  wasm: 'WASM',
  api: 'API',
};

const OS_LABELS: Record<DownloadArtifact['os'], string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

export function ToolDetailView({ tool, related }: { tool: RegistryTool; related: RegistryTool[] }) {
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 24px 72px' }}>
      <RecentTracker toolId={tool.id} />
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link href="/">工具</Link> },
          { title: categoryLabel(tool.category) },
          { title: tool.name },
        ]}
      />

      <Card style={{ borderRadius: 18 }} styles={{ body: { padding: 28 } }}>
        <Flex gap={20} align="flex-start" wrap>
          <IconBadge icon={tool.icon} size={68} />
          <div style={{ flex: '1 1 320px' }}>
            <Flex align="center" gap={8} wrap>
              <Typography.Title level={1} style={{ margin: 0, fontSize: 34 }}>
                {tool.name}
              </Typography.Title>
              <TrustTag level={tool.trust.level} />
              <FavoriteButton toolId={tool.id} size="middle" variant="default" />
              {tool.featured ? (
                <Tag color="gold" style={{ marginInlineEnd: 0 }}>
                  精选
                </Tag>
              ) : null}
            </Flex>
            <Typography.Paragraph type="secondary" style={{ margin: '10px 0 0', fontSize: 16 }}>
              {tool.description}
            </Typography.Paragraph>
            <Flex gap={8} wrap style={{ marginTop: 14 }}>
              <Tag style={{ marginInlineEnd: 0 }}>{categoryLabel(tool.category)}</Tag>
              <KindTag kind={tool.kind} />
              <Tag style={{ marginInlineEnd: 0 }}>v{tool.version}</Tag>
              <Tag style={{ marginInlineEnd: 0 }}>{tool.license}</Tag>
              <Tag style={{ marginInlineEnd: 0 }}>{STATUS_LABELS[tool.status]}</Tag>
            </Flex>
          </div>
        </Flex>
      </Card>

      <Row gutter={[20, 20]} style={{ marginTop: 20 }}>
        <Col xs={24} lg={16}>
          <ActionCard tool={tool} />
        </Col>
        <Col xs={24} lg={8}>
          <MetaCard tool={tool} />
        </Col>
      </Row>

      <RelatedTools tools={related} />
    </div>
  );
}

function ActionCard({ tool }: { tool: RegistryTool }) {
  if (tool.kind === 'native' && tool.native) {
    return (
      <Card
        title="在浏览器内运行"
        extra={<Tag color="blue">{RUNTIME_LABELS[tool.native.runtime]}</Tag>}
        style={{ borderRadius: 16 }}
      >
        <NativeRunner tool={tool} />

        <Flex vertical gap={10} style={{ marginTop: 18 }}>
          <Typography.Text type="secondary">
            权限：
            {tool.native.permissions.length === 0
              ? '无额外权限'
              : tool.native.permissions.map((permission) => (
                  <Tag key={permission} style={{ marginInlineStart: 4 }}>
                    {permission}
                  </Tag>
                ))}
          </Typography.Text>
          <Typography.Text type="secondary">
            能力：
            {tool.native.capabilities.map((capability) => (
              <Tag key={capability} style={{ marginInlineStart: 4 }}>
                {capability}
              </Tag>
            ))}
          </Typography.Text>
          {tool.native.budget ? (
            <Typography.Text type="secondary">
              预算：入口 ≤ {tool.native.budget.clientKb} KB · 资产 ≤{' '}
              {formatBytes(tool.native.budget.assetKb * 1024)}
            </Typography.Text>
          ) : null}
        </Flex>
      </Card>
    );
  }

  if (tool.kind === 'web' && tool.web) {
    let host = tool.web.url;
    try {
      host = new URL(tool.web.url).host;
    } catch {
      // 清单已校验；这里只做展示兜底。
    }

    return (
      <Card title="外部网站" style={{ borderRadius: 16 }}>
        <Alert
          type="info"
          showIcon
          message={`目标站点：${host}`}
          description="VibeTools 只做收录与信任记录，不控制该站点的内容、账号与隐私政策。前往前会先经过一次确认页。"
        />
        <Flex gap={10} wrap style={{ marginTop: 18 }} align="center">
          <Button type="primary" size="large" href={tool.web.launchPath} icon={<ExportOutlined />}>
            前往网站
          </Button>
          <Tag>{tool.web.mode === 'embed' ? '可嵌入' : '新窗口打开'}</Tag>
          {tool.web.embedAllowed ? <Tag color="green">已授权嵌入</Tag> : null}
        </Flex>
      </Card>
    );
  }

  if (tool.kind === 'download' && tool.download) {
    return <DownloadCard tool={tool} />;
  }

  return (
    <Card title="暂不可用" style={{ borderRadius: 16 }}>
      <Alert type="warning" showIcon message="清单缺少对应的运行信息" />
    </Card>
  );
}

function DownloadCard({ tool }: { tool: RegistryTool }) {
  const [selected, setSelected] = useState<DownloadArtifact | null>(null);
  const platforms = tool.download?.platforms ?? [];

  return (
    <>
      <Card
        title="下载桌面程序"
        extra={<Typography.Text type="secondary">v{tool.version}</Typography.Text>}
        style={{ borderRadius: 16 }}
      >
        <Alert
          type="warning"
          showIcon
          message="第三方二进制"
          description="VibeTools 不托管安装包；下载地址与 SHA-256 来自清单，请在安装前自行核对。"
          style={{ marginBottom: 16 }}
        />

        <List
          dataSource={platforms}
          renderItem={(artifact) => (
            <List.Item
              actions={[
                <Button
                  key="download"
                  type="primary"
                  icon={<DownloadOutlined />}
                  onClick={() => setSelected(artifact)}
                >
                  下载
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={
                  <Flex gap={8} wrap align="center">
                    <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                      {OS_LABELS[artifact.os]}
                    </Tag>
                    <span>{artifact.arch}</span>
                    <Tag style={{ marginInlineEnd: 0 }}>{artifact.format.toUpperCase()}</Tag>
                  </Flex>
                }
                description={`${formatBytes(artifact.sizeBytes)} · v${artifact.artifactVersion} · ${
                  artifact.channel ?? 'stable'
                }`}
              />
            </List.Item>
          )}
        />

        {tool.download?.releaseNotesUrl ? (
          <Button type="link" href={tool.download.releaseNotesUrl} target="_blank" rel="noopener noreferrer">
            查看更新日志
          </Button>
        ) : null}
      </Card>

      <Modal
        open={selected !== null}
        title="下载前请核对"
        onCancel={() => setSelected(null)}
        footer={null}
        destroyOnHidden
      >
        {selected ? (
          <Flex vertical gap={14}>
            <Alert
              type="warning"
              showIcon
              message="这是第三方安装包"
              description="请确认下载地址与签名；下载后先核对 SHA-256，再决定是否运行。"
            />
            <Descriptions
              column={1}
              size="small"
              items={[
                {
                  key: 'file',
                  label: '文件',
                  children: `${OS_LABELS[selected.os]} · ${selected.arch} · ${selected.format.toUpperCase()}`,
                },
                { key: 'size', label: '大小', children: formatBytes(selected.sizeBytes) },
                {
                  key: 'sha256',
                  label: 'SHA-256',
                  children: (
                    <Typography.Text code copyable={{ text: selected.sha256 }} style={{ wordBreak: 'break-all' }}>
                      {selected.sha256}
                    </Typography.Text>
                  ),
                },
                {
                  key: 'signature',
                  label: '签名',
                  children: selected.signature
                    ? `${selected.signature.type}${selected.signature.signer ? ` · ${selected.signature.signer}` : ''}`
                    : '清单未声明',
                },
              ]}
            />
            <Button
              type="primary"
              size="large"
              block
              icon={<DownloadOutlined />}
              href={selected.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              继续下载
            </Button>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              点击后跳转到第三方地址；VibeTools 不代理下载。
            </Typography.Text>
          </Flex>
        ) : null}
      </Modal>
    </>
  );
}

function MetaCard({ tool }: { tool: RegistryTool }) {
  const author = tool.author.github ? (
    <a href={`https://github.com/${tool.author.github}`} target="_blank" rel="noreferrer">
      {tool.author.name} (@{tool.author.github})
    </a>
  ) : tool.author.url ? (
    <a href={tool.author.url} target="_blank" rel="noreferrer">
      {tool.author.name}
    </a>
  ) : (
    tool.author.name
  );

  const items = [
    { key: 'author', label: '作者', children: author },
    { key: 'license', label: '许可证', children: tool.license },
    { key: 'status', label: '状态', children: STATUS_LABELS[tool.status] },
    {
      key: 'trust',
      label: '信任',
      children: <TrustTag level={tool.trust.level} />,
    },
    {
      key: 'reviewed',
      label: '评审',
      children: tool.trust.reviewedAt
        ? `${tool.trust.reviewedAt} · ${tool.trust.reviewer ?? '未记录'}`
        : '未记录',
    },
    {
      key: 'repo',
      label: '仓库',
      children: tool.repository ? (
        <a href={tool.repository} target="_blank" rel="noreferrer">
          GitHub
        </a>
      ) : (
        '未提供'
      ),
    },
    {
      key: 'hash',
      label: '源哈希',
      children: (
        <Typography.Text code copyable={{ text: tool.sourceHash }}>
          {tool.sourceHash.slice(0, 16)}…
        </Typography.Text>
      ),
    },
  ];

  return (
    <Card
      title={
        <Flex align="center" gap={8}>
          <SafetyCertificateOutlined />
          <span>条目信息</span>
        </Flex>
      }
      style={{ borderRadius: 16 }}
    >
      <Descriptions column={1} size="small" items={items} />
      {tool.tags?.length ? (
        <Flex gap={6} wrap style={{ marginTop: 14 }}>
          {tool.tags.map((tag) => (
            <Link key={tag} href={`/tools?tag=${encodeURIComponent(tag)}`}>
              <Tag style={{ marginInlineEnd: 0, cursor: 'pointer' }}>{tag}</Tag>
            </Link>
          ))}
        </Flex>
      ) : null}
      <Button
        type="link"
        icon={<ArrowLeftOutlined />}
        href="/"
        style={{ paddingInline: 0, marginTop: 12 }}
      >
        返回工具目录
      </Button>
    </Card>
  );
}
