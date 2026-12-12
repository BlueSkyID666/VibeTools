'use client';

import { useState } from 'react';
import { Alert, Button, Card, Flex, Input, Space, Tag, Typography } from 'antd';

import type { ToolProps } from '@/lib/tool-runtime';

const { Paragraph, Text, Title } = Typography;

type Mode = 'format' | 'minify';

export default function JsonFormatter({ tool }: ToolProps) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  const run = (mode: Mode) => {
    if (!input.trim()) {
      setOutput('');
      setError('请先粘贴 JSON 文本。');
      return;
    }

    try {
      const parsed: unknown = JSON.parse(input);
      setOutput(JSON.stringify(parsed, null, mode === 'format' ? 2 : 0));
      setError('');
    } catch (cause) {
      setOutput('');
      setError(cause instanceof Error ? cause.message : 'JSON 解析失败');
    }
  };

  const reset = () => {
    setInput('');
    setOutput('');
    setError('');
  };

  return (
    <Card>
      <Title level={4} style={{ marginTop: 0 }}>
        {tool.name}
      </Title>
      <Paragraph type="secondary">
        纯浏览器内处理：输入不会上传到服务器，适合处理接口返回、配置和日志片段。
      </Paragraph>

      <Input.TextArea
        rows={9}
        value={input}
        placeholder='粘贴 JSON，例如 {"name":"VibeTools","tags":["json"]}'
        onChange={(event) => setInput(event.target.value)}
        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 13 }}
      />

      <Space size={8} wrap style={{ marginTop: 12 }}>
        <Button type="primary" onClick={() => run('format')}>
          格式化
        </Button>
        <Button onClick={() => run('minify')}>压缩</Button>
        <Button onClick={reset}>清空</Button>
        <Tag>{input.length} 字符</Tag>
      </Space>

      {error ? (
        <Alert
          type="error"
          showIcon
          message="无法解析"
          description={error}
          style={{ marginTop: 14 }}
        />
      ) : null}

      {output ? (
        <div style={{ marginTop: 16 }}>
          <Flex justify="space-between" align="center">
            <Text type="secondary">输出</Text>
            <Text type="secondary" copyable={{ text: output }} style={{ fontSize: 12 }}>
              复制
            </Text>
          </Flex>
          <Input.TextArea
            readOnly
            value={output}
            rows={12}
            style={{
              marginTop: 6,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 13,
            }}
          />
        </div>
      ) : null}
    </Card>
  );
}
