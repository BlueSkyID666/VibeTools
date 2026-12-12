'use client';

import { ArrowRightOutlined } from '@ant-design/icons';
import { Card, Col, Flex, Row, Typography } from 'antd';
import Link from 'next/link';

import type { RegistryTool } from '@/lib/registry';
import { categoryLabel } from '@/lib/registry';

import { IconBadge, KindTag, TrustTag } from './tool-visuals';

export function RelatedTools({ tools }: { tools: RegistryTool[] }) {
  if (tools.length === 0) return null;

  return (
    <section style={{ marginTop: 44 }}>
      <Flex align="baseline" justify="space-between" gap={12} wrap style={{ marginBottom: 16 }}>
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>
            相关工具
          </Typography.Title>
          <Typography.Text type="secondary">同分类或精选的其他工具。</Typography.Text>
        </div>
        <Link href="/#catalog" style={{ color: '#2f54eb' }}>
          查看全部 <ArrowRightOutlined />
        </Link>
      </Flex>

      <Row gutter={[16, 16]}>
        {tools.map((tool) => (
          <Col key={tool.id} xs={24} sm={12} lg={8}>
            <Link href={tool.route} style={{ display: 'block', height: '100%' }}>
              <Card
                hoverable
                style={{ height: '100%', borderRadius: 14 }}
                styles={{ body: { padding: 18 } }}
              >
                <Flex vertical gap={12} style={{ height: '100%' }}>
                  <Flex align="center" justify="space-between" gap={8}>
                    <Flex align="center" gap={10}>
                      <IconBadge icon={tool.icon} />
                      <div>
                        <Typography.Text strong>{tool.name}</Typography.Text>
                        <div>
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            {categoryLabel(tool.category)}
                          </Typography.Text>
                        </div>
                      </div>
                    </Flex>
                    <TrustTag level={tool.trust.level} />
                  </Flex>
                  <Typography.Paragraph
                    type="secondary"
                    ellipsis={{ rows: 2 }}
                    style={{ margin: 0, minHeight: 40, fontSize: 13 }}
                  >
                    {tool.description}
                  </Typography.Paragraph>
                  <Flex gap={6} wrap style={{ marginTop: 'auto' }}>
                    <KindTag kind={tool.kind} />
                  </Flex>
                </Flex>
              </Card>
            </Link>
          </Col>
        ))}
      </Row>
    </section>
  );
}
