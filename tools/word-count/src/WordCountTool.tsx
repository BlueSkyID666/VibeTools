'use client';

import { PauseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Col, Input, Row, Space, Statistic, Tag, Typography } from 'antd';
import { useRef, useState } from 'react';

import type { ToolProps } from '@/lib/tool-runtime';
import { runWorkerTask, WorkerRunError } from '@/lib/worker-runner';

const { Paragraph, Text, Title } = Typography;

interface TextStats {
  characters: number;
  cjk: number;
  words: number;
  uniqueWords: number;
  lines: number;
  readingMinutes: number;
}

const SAMPLE = `VibeTools 是一个清单驱动的工具目录。
把常用的小工具收进一个地方，打开即用，不装客户端。

This demo runs the counting task inside a platform-managed Worker.`;

export default function WordCountTool({ tool }: ToolProps) {
  const [text, setText] = useState(SAMPLE);
  const [stats, setStats] = useState<TextStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  const run = async () => {
    const controller = new AbortController();
    controllerRef.current = controller;
    setRunning(true);
    setError(null);
    try {
      const result = await runWorkerTask(tool.id, text, {}, {
        timeoutMs: 10_000,
        signal: controller.signal,
      });
      if (typeof result.output === 'string') {
        setStats(JSON.parse(result.output) as TextStats);
      }
    } catch (caught) {
      const failure = caught as WorkerRunError;
      if (failure.code !== 'WORKER_ABORTED') setError(failure.message);
    } finally {
      setRunning(false);
      controllerRef.current = null;
    }
  };

  const cancel = () => controllerRef.current?.abort();

  return (
    <Card>
      <Title level={4} style={{ marginTop: 0 }}>
        {tool.name}
      </Title>
      <Paragraph type="secondary" style={{ marginBottom: 16 }}>
        输入或粘贴文本，统计在独立 Worker 中完成；超时或点击取消会立即终止 Worker。
      </Paragraph>

      <Input.TextArea
        value={text}
        onChange={(event) => setText(event.target.value)}
        autoSize={{ minRows: 8, maxRows: 18 }}
        maxLength={200_000}
        showCount
        placeholder="粘贴一段文本…"
      />

      <Space size={8} style={{ marginTop: 16 }}>
        <Button
          type="primary"
          icon={<PlayCircleOutlined />}
          loading={running}
          onClick={run}
        >
          统计
        </Button>
        <Button icon={<PauseCircleOutlined />} disabled={!running} onClick={cancel}>
          取消
        </Button>
        <Text type="secondary" style={{ fontSize: 12 }}>
          运行在平台 Worker · 数据不离开本地
        </Text>
      </Space>

      {error ? (
        <Alert
          type="error"
          showIcon
          style={{ marginTop: 16 }}
          message="统计失败"
          description={error}
        />
      ) : null}

      {stats ? (
        <Row gutter={[12, 12]} style={{ marginTop: 20 }}>
          <Col xs={12} sm={8} md={4}>
            <Statistic title="字符" value={stats.characters} />
          </Col>
          <Col xs={12} sm={8} md={4}>
            <Statistic title="中文" value={stats.cjk} />
          </Col>
          <Col xs={12} sm={8} md={4}>
            <Statistic title="英文词" value={stats.words} />
          </Col>
          <Col xs={12} sm={8} md={4}>
            <Statistic title="唯一词" value={stats.uniqueWords} />
          </Col>
          <Col xs={12} sm={8} md={4}>
            <Statistic title="行数" value={stats.lines} />
          </Col>
          <Col xs={12} sm={8} md={4}>
            <Statistic title="预计阅读（分钟）" value={stats.readingMinutes} />
          </Col>
        </Row>
      ) : null}

      <Space size={8} wrap style={{ marginTop: 18 }}>
        <Tag color="purple">wasm runtime</Tag>
        <Tag>Worker</Tag>
        <Tag>可取消</Tag>
        <Tag>零网络</Tag>
      </Space>
    </Card>
  );
}
