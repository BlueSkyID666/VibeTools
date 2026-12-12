#!/usr/bin/env node
/**
 * 创建一个新的工具目录（清单 + 入口模板）。
 *
 * 用法：
 *   pnpm new --id my-tool --name "我的工具" --kind native --runtime wasm --category text
 *   pnpm new --id my-site --name "我的网站" --kind web --url https://example.com
 *   pnpm new --id my-app --name "我的桌面程序" --kind download
 *
 * 只生成文件，不写入生成物；生成后运行 `pnpm gen`。
 */
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS_DIR = path.join(ROOT, 'tools');

const CATEGORIES = new Set([
  'text', 'media', 'pdf', 'developer', 'design', 'productivity', 'security', 'other',
]);
const KINDS = new Set(['native', 'web', 'download']);
const RUNTIMES = new Set(['client', 'wasm', 'api']);
const ID_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const next = argv[index + 1];
    if (next === undefined || next.startsWith('--')) {
      args[key] = 'true';
    } else {
      args[key] = next;
      index += 1;
    }
  }
  return args;
}

function fail(message) {
  console.error(`new-tool: ${message}`);
  process.exit(1);
}

const args = parseArgs(process.argv.slice(2));
if (args.help === 'true') {
  console.log(`用法：
  pnpm new --id <id> --name <名称> [--kind native|web|download] [--runtime client|wasm|api]
           [--category text|media|pdf|developer|design|productivity|security|other]
           [--description <描述>] [--url <https://…>] [--mode link|embed] [--version 0.1.0]`);
  process.exit(0);
}

const id = args.id;
const name = args.name;
const kind = args.kind ?? 'native';
const runtime = args.runtime ?? 'client';
const category = args.category ?? 'other';
const version = args.version ?? '0.1.0';
const description =
  args.description ??
  args['description'] ??
  `待补充：${name ?? id ?? '新工具'}的功能与使用说明。`;

if (!id || id === 'true') fail('缺少 --id');
if (!name || name === 'true') fail('缺少 --name');
if (!ID_RE.test(id)) fail('--id 必须是小写字母/数字/短横线，2–40 字符，且首尾为字母或数字');
if (!KINDS.has(kind)) fail('--kind 必须是 native / web / download');
if (kind === 'native' && !RUNTIMES.has(runtime)) fail('--runtime 必须是 client / wasm / api');
if (!CATEGORIES.has(category)) fail(`--category 必须是 ${[...CATEGORIES].join(' / ')}`);
if (!SEMVER_RE.test(version)) fail('--version 必须是 x.y.z');
if (name.length < 2 || name.length > 40) fail('--name 需要 2–40 字符');
if (description.length < 10 || description.length > 160) {
  fail('--description 需要 10–160 字符');
}

const dir = path.join(TOOLS_DIR, id);
if (existsSync(dir)) fail(`目录已存在：tools/${id}`);

const pascal = id
  .split('-')
  .filter(Boolean)
  .map((part) => part[0].toUpperCase() + part.slice(1))
  .join('');
const componentName = `${pascal}Tool`;

function manifestBase(extra) {
  return {
    manifestVersion: 1,
    id,
    version,
    kind,
    name,
    description,
    category,
    icon: 'package',
    tags: [kind],
    author: { name: '待填写作者' },
    license: 'MIT',
    status: 'beta',
    ...extra,
  };
}

async function writeFileSafe(file, content) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content, { encoding: 'utf8', flag: 'wx' });
}

function clientEntry() {
  return `'use client';

import { Card, Typography } from 'antd';

import type { ToolProps } from '@/lib/tool-runtime';

const { Paragraph, Title } = Typography;

export default function ${componentName}({ tool }: ToolProps) {
  return (
    <Card>
      <Title level={4} style={{ marginTop: 0 }}>
        {tool.name}
      </Title>
      <Paragraph type="secondary">
        这是 ${id} 的入口组件。把交互写在这里；不要直接访问 window.location，平台会注入输入。
      </Paragraph>
    </Card>
  );
}
`;
}

function wasmEntry() {
  return `'use client';

import { Button, Card, Input, Space, Typography } from 'antd';
import { useState } from 'react';

import type { ToolProps } from '@/lib/tool-runtime';
import { runWorkerTask, WorkerRunError } from '@/lib/worker-runner';

const { Paragraph, Title } = Typography;

export default function ${componentName}({ tool }: ToolProps) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    setError('');
    try {
      const result = await runWorkerTask(tool.id, input, {}, { timeoutMs: 30_000 });
      setOutput(typeof result.output === 'string' ? result.output : '(二进制结果)');
    } catch (caught) {
      setError(caught instanceof WorkerRunError ? caught.message : String(caught));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card>
      <Title level={4} style={{ marginTop: 0 }}>
        {tool.name}
      </Title>
      <Paragraph type="secondary">
        计算在平台托管的 Worker 中执行；入口只负责 UI，任务函数在 worker.ts。
      </Paragraph>
      <Input.TextArea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        autoSize={{ minRows: 6, maxRows: 14 }}
        placeholder="输入内容"
      />
      <Space style={{ marginTop: 12 }}>
        <Button type="primary" loading={running} onClick={run}>
          运行
        </Button>
      </Space>
      {error ? <Paragraph type="danger">{error}</Paragraph> : null}
      {output ? <pre>{output}</pre> : null}
    </Card>
  );
}
`;
}

function wasmWorker() {
  return `import type { WorkerResult, WorkerTask } from '@/lib/tool-runtime';

export default async function run(task: WorkerTask): Promise<WorkerResult> {
  if (task.signal.aborted) {
    throw Object.assign(new Error('任务已取消'), { code: 'WORKER_ABORTED' });
  }
  const text = typeof task.input === 'string' ? task.input : new TextDecoder().decode(task.input);
  return { output: text.toUpperCase(), meta: { characters: text.length } };
}
`;
}

function apiEntry() {
  return `'use client';

import { Button, Card, Input, Space, Typography } from 'antd';
import { useState } from 'react';

import type { ToolProps } from '@/lib/tool-runtime';

const { Paragraph, Title } = Typography;

export default function ${componentName}({ tool }: ToolProps) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    setOutput('');
    try {
      const response = await fetch(\`/api/t/\${tool.id}\`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ input }),
      });
      setOutput(await response.text());
    } catch (caught) {
      setOutput(String(caught));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card>
      <Title level={4} style={{ marginTop: 0 }}>
        {tool.name}
      </Title>
      <Paragraph type="secondary">
        UI 通过 /api/t/${id} 调用 server handler；需要 server 模式部署（静态导出/桌面版不可用）。
      </Paragraph>
      <Input.TextArea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        autoSize={{ minRows: 6, maxRows: 14 }}
      />
      <Space style={{ marginTop: 12 }}>
        <Button type="primary" loading={running} onClick={run}>
          请求
        </Button>
      </Space>
      {output ? <pre>{output}</pre> : null}
    </Card>
  );
}
`;
}

function apiServer() {
  return `import type { ToolHandler } from '@/lib/tool-runtime';

const handler: ToolHandler = async (request) => {
  const body = request.method === 'POST' ? await request.json().catch(() => null) : null;
  return Response.json(
    { ok: true, tool: '${id}', method: request.method, body },
    { headers: { 'cache-control': 'no-store' } },
  );
};

export default handler;
`;
}

function webManifest() {
  const url = args.url;
  if (!url || url === 'true' || !/^https:\/\/\S+$/.test(url)) {
    fail('web 工具需要 --url https://…');
  }
  const mode = args.mode === 'embed' ? 'embed' : 'link';
  return manifestBase({
    icon: 'globe',
    web: { url, mode },
  });
}

function downloadManifest() {
  return manifestBase({
    icon: 'download',
    download: {
      platforms: [
        {
          os: 'windows',
          arch: 'x64',
          format: 'exe',
          url: `https://github.com/your-org/your-repo/releases/download/v${version}/${id}-${version}-x64.exe`,
          sha256: '0'.repeat(64),
          sizeBytes: 1,
          artifactVersion: version,
          channel: 'stable',
        },
      ],
    },
  });
}

let manifest;
if (kind === 'web') {
  manifest = webManifest();
} else if (kind === 'download') {
  manifest = downloadManifest();
} else {
  const entry = `./src/${componentName}.tsx`;
  const native = { runtime, entry, permissions: [], capabilities: ['text/plain'] };
  if (runtime === 'wasm') native.worker = './src/worker.ts';
  if (runtime === 'api') native.server = './src/server.ts';
  manifest = manifestBase({
    icon: runtime === 'wasm' ? 'cpu' : runtime === 'api' ? 'server' : 'sparkles',
    ...native,
  });
}

await mkdir(dir, { recursive: false });
await writeFileSafe(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

if (kind === 'native') {
  if (runtime === 'client') {
    await writeFileSafe(path.join(dir, 'src', `${componentName}.tsx`), clientEntry());
  } else if (runtime === 'wasm') {
    await writeFileSafe(path.join(dir, 'src', `${componentName}.tsx`), wasmEntry());
    await writeFileSafe(path.join(dir, 'src', 'worker.ts'), wasmWorker());
  } else {
    await writeFileSafe(path.join(dir, 'src', `${componentName}.tsx`), apiEntry());
    await writeFileSafe(path.join(dir, 'src', 'server.ts'), apiServer());
  }
}

console.log(`new-tool: 已创建 tools/${id}（${kind}${kind === 'native' ? ` / ${runtime}` : ''}）`);
console.log('next: pnpm gen && pnpm dev');
