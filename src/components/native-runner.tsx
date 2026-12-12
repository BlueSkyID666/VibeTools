'use client';

import dynamic from 'next/dynamic';
import { Alert, Card, Flex, Spin } from 'antd';
import type { ComponentType } from 'react';

import { toolLoaders } from '@/generated/tool-loaders';
import type { RegistryTool } from '@/lib/registry';

const dynamicTools: Record<string, ComponentType<{ tool: RegistryTool }>> = {};

for (const [id, loader] of Object.entries(toolLoaders)) {
  dynamicTools[id] = dynamic(loader, {
    ssr: false,
    loading: () => (
      <Card>
        <Flex justify="center" style={{ padding: 40 }}>
          <Spin />
        </Flex>
      </Card>
    ),
  });
}

export function NativeRunner({ tool }: { tool: RegistryTool }) {
  const native = tool.native;
  if (!native) return null;

  if (native.runtime !== 'client') {
    return (
      <Alert
        type="info"
        showIcon
        message={`${native.runtime === 'wasm' ? 'WASM' : 'API'} 运行时将在下一阶段接入`}
        description="清单与页面已就绪；运行器会按 docs/01 声明的 ToolHost 契约实现，字节只在浏览器内处理。"
      />
    );
  }

  const Component = dynamicTools[tool.id];
  if (!Component) {
    return (
      <Alert
        type="warning"
        showIcon
        message="该工具尚未注册运行器"
        description="在 src/generated/tool-loaders.tsx 登记后才能加载。"
      />
    );
  }

  return <Component tool={tool} />;
}
