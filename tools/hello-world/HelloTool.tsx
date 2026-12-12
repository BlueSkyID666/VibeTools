'use client';

import { useState } from 'react';
import { Button, Card, Input, Space, Tag, Typography } from 'antd';

import type { ToolProps } from '@/lib/tool-runtime';

const { Paragraph, Text, Title } = Typography;

export default function HelloTool({ tool }: ToolProps) {
  const [name, setName] = useState('VibeTools');
  const [greeting, setGreeting] = useState('你好，VibeTools！');

  return (
    <Card>
      <Title level={4} style={{ marginTop: 0 }}>
        {tool.name}
      </Title>
      <Paragraph type="secondary">
        这是 `client` 运行时示例：没有网络请求，所有处理都在浏览器内完成。
      </Paragraph>

      <Space.Compact style={{ width: '100%', maxWidth: 420 }}>
        <Input
          value={name}
          placeholder="输入名字"
          maxLength={24}
          onChange={(event) => setName(event.target.value)}
          onPressEnter={() => setGreeting(`你好，${name || '匿名用户'}！`)}
        />
        <Button type="primary" onClick={() => setGreeting(`你好，${name || '匿名用户'}！`)}>
          生成问候
        </Button>
      </Space.Compact>

      <div style={{ marginTop: 20, padding: 16, background: '#f8fafc', borderRadius: 12 }}>
        <Text type="secondary" style={{ fontSize: 12 }}>
          输出
        </Text>
        <Title level={3} style={{ margin: '4px 0 0' }}>
          {greeting}
        </Title>
      </div>

      <Space size={8} wrap style={{ marginTop: 16 }}>
        <Tag color="blue">client runtime</Tag>
        <Tag>零网络</Tag>
        <Tag>清单驱动</Tag>
      </Space>
    </Card>
  );
}
