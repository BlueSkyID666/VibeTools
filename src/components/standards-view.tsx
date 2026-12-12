'use client';

import {
  CheckCircleOutlined,
  CloudDownloadOutlined,
  CodeOutlined,
  GithubOutlined,
  GlobalOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Flex,
  List,
  Row,
  Steps,
  Tag,
  Typography,
} from 'antd';
import Link from 'next/link';

const REPO_URL = 'https://github.com/xiamou7777777/VibeTools';

const TRUST_LEVELS = [
  {
    level: 'official',
    color: 'blue',
    title: '官方',
    icon: <SafetyCertificateOutlined />,
    summary: '由 VibeTools 维护者直接维护的工具。',
    items: ['源码与清单由维护者提交', '随平台一起构建与验证', '行为、权限和依赖可追溯到仓库'],
  },
  {
    level: 'verified',
    color: 'green',
    title: '已验证',
    icon: <CheckCircleOutlined />,
    summary: '第三方提交，维护者审过源码、清单与发布产物。',
    items: ['固定版本与源哈希', '检查网络、权限与构建脚本', '核对下载哈希或发布渠道'],
  },
  {
    level: 'community',
    color: 'default',
    title: '社区',
    icon: <TeamOutlined />,
    summary: '只做了元数据与链接检查，未审源码。',
    items: ['清单字段与链接有效', '未审查代码行为', '使用前请自行评估风险'],
  },
];

const REVIEW_STEPS = [
  {
    title: '清单与仓库校验',
    description: '清单通过 JSON Schema 与语义规则；仓库、许可证、作者信息可访问。',
  },
  {
    title: '构建与行为检查',
    description: '按清单声明的运行形态检查入口、依赖、构建脚本与网络请求范围。',
  },
  {
    title: '安全与隐私',
    description: '核对 permissions、network.origins、下载哈希/签名；嵌入类站点还需进入 allowlist。',
  },
  {
    title: '定级与发布',
    description: '维护者给出 trust 级别与评审记录，生成注册表并随站点发布。',
  },
];

export function StandardsView() {
  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px 88px' }}>
      <Tag color="blue" style={{ borderRadius: 999, paddingInline: 12 }}>
        信任模型
      </Tag>
      <Typography.Title style={{ margin: '16px 0 12px', fontSize: 'clamp(32px, 4.4vw, 46px)' }}>
        收录与信任标准
      </Typography.Title>
      <Typography.Paragraph type="secondary" style={{ fontSize: 17, maxWidth: 760 }}>
        VibeTools 不运行未经验证的代码，也不替第三方软件背书。我们公开每个条目的来源、清单、版本与信任级别，
        让你在进入之前知道自己在相信什么。
      </Typography.Paragraph>

      <Alert
        style={{ marginTop: 24 }}
        type="info"
        showIcon
        message="信任级别是策展结论，不是安全审计"
        description="官方 / 已验证代表维护者做过对应的检查；社区代表只做了元数据检查。任何工具都可能存在未发现的缺陷，请结合自己的场景判断。"
      />

      <section id="trust" style={{ marginTop: 48 }}>
        <Typography.Title level={2}>三个信任级别</Typography.Title>
        <Row gutter={[18, 18]} style={{ marginTop: 18 }}>
          {TRUST_LEVELS.map((item) => (
            <Col key={item.level} xs={24} md={8}>
              <Card style={{ height: '100%', borderRadius: 16 }} styles={{ body: { padding: 24 } }}>
                <Flex align="center" gap={10}>
                  <span style={{ fontSize: 22, color: '#2f54eb' }}>{item.icon}</span>
                  <Typography.Title level={4} style={{ margin: 0 }}>
                    {item.title}
                  </Typography.Title>
                  <Tag color={item.color} style={{ marginInlineStart: 'auto' }}>
                    {item.level}
                  </Tag>
                </Flex>
                <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
                  {item.summary}
                </Typography.Paragraph>
                <List
                  size="small"
                  split={false}
                  dataSource={item.items}
                  renderItem={(text) => (
                    <List.Item style={{ paddingInline: 0 }}>
                      <Typography.Text>· {text}</Typography.Text>
                    </List.Item>
                  )}
                />
              </Card>
            </Col>
          ))}
        </Row>
      </section>

      <section id="review" style={{ marginTop: 56 }}>
        <Typography.Title level={2}>收录审查流程</Typography.Title>
        <Typography.Paragraph type="secondary" style={{ maxWidth: 760 }}>
          所有条目都通过 GitHub 拉取请求进入仓库；维护者按下面四步检查，并把结论写进
          <Typography.Text code>catalog/curation/trust.json</Typography.Text>。
        </Typography.Paragraph>
        <Steps
          style={{ marginTop: 24 }}
          direction="vertical"
          current={-1}
          items={REVIEW_STEPS}
        />
      </section>

      <section id="download" style={{ marginTop: 56 }}>
        <Typography.Title level={2}>
          <CloudDownloadOutlined style={{ marginInlineEnd: 10, color: '#2f54eb' }} />
          下载与二进制
        </Typography.Title>
        <Card style={{ borderRadius: 16, marginTop: 16 }} styles={{ body: { padding: 24 } }}>
          <List
            dataSource={[
              'VibeTools 不托管安装包；dist 里的二进制来自 GitHub Releases 或作者声明的外部直链。',
              '每个产物必须提供 SHA-256；核对哈希后再运行，不要只看文件名。',
              '清单固定 artifactVersion 与 channel，不使用会漂移的 latest 链接。',
              '页面在跳转下载前会二次确认目标地址、大小、版本与签名信息。',
            ]}
            renderItem={(text) => (
              <List.Item style={{ paddingInline: 0 }}>
                <Typography.Text>{text}</Typography.Text>
              </List.Item>
            )}
          />
        </Card>
      </section>

      <section id="embed" style={{ marginTop: 56 }}>
        <Typography.Title level={2}>
          <GlobalOutlined style={{ marginInlineEnd: 10, color: '#2f54eb' }} />
          嵌入政策
        </Typography.Title>
        <Card style={{ borderRadius: 16, marginTop: 16 }} styles={{ body: { padding: 24 } }}>
          <List
            dataSource={[
              '只有进入 embed-allowlist 的站点才允许 iframe 嵌入，逐条评审。',
              '嵌入页使用 sandbox 限制脚本、弹窗与顶层导航能力，不传递平台登录态。',
              '嵌入方仍可能在 iframe 内使用 Cookie 或统计；需要时请先阅读对方的隐私政策。',
              '无法确认安全边界的站点，一律以新窗口打开，不做内嵌。',
            ]}
            renderItem={(text) => (
              <List.Item style={{ paddingInline: 0 }}>
                <Typography.Text>{text}</Typography.Text>
              </List.Item>
            )}
          />
        </Card>
      </section>

      <Divider style={{ margin: '56px 0 32px' }} />

      <section id="submit">
        <Row gutter={[24, 24]} align="middle">
          <Col xs={24} md={16}>
            <Typography.Title level={2} style={{ marginTop: 0 }}>
              如何提交
            </Typography.Title>
            <Typography.Paragraph type="secondary">
              当前只接受授权协作者的提交：在 GitHub 仓库获得 write 权限后开分支、提 PR，由维护者评审。
              公开自助上传不在路线内；下载产物统一走 GitHub Releases。
            </Typography.Paragraph>
            <Flex gap={10} wrap style={{ marginTop: 16 }}>
              <Button type="primary" href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank">
                阅读贡献指南
              </Button>
              <Button icon={<GithubOutlined />} href={REPO_URL} target="_blank">
                前往仓库
              </Button>
            </Flex>
          </Col>
          <Col xs={24} md={8}>
            <Card style={{ borderRadius: 16, background: '#f8fafc' }}>
              <Flex vertical gap={10}>
                <Flex align="center" gap={8}>
                  <CodeOutlined style={{ color: '#2f54eb' }} />
                  <Typography.Text strong>提交前自检</Typography.Text>
                </Flex>
                <Typography.Text type="secondary">
                  清单通过 <Typography.Text code>pnpm verify</Typography.Text>，仓库公开可访问，
                  下载产物有哈希，权限与网络声明最小化。
                </Typography.Text>
                <Link href="/#catalog" style={{ color: '#2f54eb' }}>
                  先看看已收录的工具 →
                </Link>
              </Flex>
            </Card>
          </Col>
        </Row>
      </section>
    </div>
  );
}
