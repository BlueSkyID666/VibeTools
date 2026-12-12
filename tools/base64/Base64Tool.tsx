'use client';

import { useState } from 'react';
import { Alert, Button, Card, Flex, Input, Segmented, Space, Tag, Typography } from 'antd';

import type { ToolProps } from '@/lib/tool-runtime';

const { Paragraph, Text, Title } = Typography;

type Mode = 'encode' | 'decode';

const MODE_OPTIONS: Array<{ label: string; value: Mode }> = [
  { label: '文本 → Base64', value: 'encode' },
  { label: 'Base64 → 文本', value: 'decode' },
];

function encodeUtf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function decodeUtf8(value: string): string {
  const binary = atob(value.trim());
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export default function Base64Tool({ tool }: ToolProps) {
  const [mode, setMode] = useState<Mode>('encode');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  const run = () => {
    if (!input.trim()) {
      setOutput('');
      setError('请先输入内容。');
      return;
    }

    try {
      setOutput(mode === 'encode' ? encodeUtf8(input) : decodeUtf8(input));
      setError('');
    } catch (cause) {
      setOutput('');
      setError(cause instanceof Error ? cause.message : '转换失败，请检查输入');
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
        纯浏览器内处理，支持中文与 emoji；不会把输入发送到任何服务器。
      </Paragraph>

      <Segmented
        options={MODE_OPTIONS}
        value={mode}
        onChange={(value) => {
          setMode(value as Mode);
          setOutput('');
          setError('');
        }}
      />

      <Input.TextArea
        rows={8}
        value={input}
        placeholder={mode === 'encode' ? '输入要编码的文本…' : '粘贴 Base64 字符串…'}
        onChange={(event) => setInput(event.target.value)}
        style={{
          marginTop: 14,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 13,
        }}
      />

      <Space size={8} wrap style={{ marginTop: 12 }}>
        <Button type="primary" onClick={run}>
          {mode === 'encode' ? '编码' : '解码'}
        </Button>
        <Button onClick={reset}>清空</Button>
        <Tag>{input.length} 字符</Tag>
      </Space>

      {error ? (
        <Alert type="error" showIcon message="转换失败" description={error} style={{ marginTop: 14 }} />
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
            rows={8}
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
