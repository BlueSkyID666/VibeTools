import rawRegistry from '@/generated/registry.json';

export type ToolKind = 'native' | 'web' | 'download';
export type NativeRuntime = 'client' | 'wasm' | 'api';
export type TrustLevel = 'official' | 'verified' | 'community';
export type ToolStatus = 'stable' | 'beta' | 'deprecated';

export type RegistryIcon =
  | { type: 'lucide'; name: string }
  | { type: 'url'; url: string };

export interface RegistryTrust {
  level: TrustLevel;
  reviewedAt?: string;
  reviewer?: string;
  note?: string;
}

export interface DownloadArtifact {
  os: 'windows' | 'macos' | 'linux';
  arch: string;
  format: string;
  url: string;
  sha256: string;
  sizeBytes: number;
  artifactVersion: string;
  channel?: 'stable' | 'beta';
  signature?: { type: string; signer?: string };
  minimumOsVersion?: string;
}

export interface RegistryTool {
  id: string;
  version: string;
  kind: ToolKind;
  name: string;
  description: string;
  category: string;
  icon: RegistryIcon;
  tags?: string[];
  preview?: string;
  screenshots?: string[];
  author: { name: string; github?: string; url?: string };
  license: string;
  homepage?: string;
  repository?: string;
  status: ToolStatus;
  route: string;
  trust: RegistryTrust;
  featured: boolean;
  sourceHash: string;
  sourcePath?: string;
  native?: {
    runtime: NativeRuntime;
    entry: string;
    worker?: string;
    server?: string;
    permissions: string[];
    capabilities: string[];
    budget?: { clientKb: number; assetKb: number };
    apiBase?: string;
  };
  web?: {
    url: string;
    mode: 'link' | 'embed';
    embedAllowed: boolean;
    launchPath: string;
  };
  download?: {
    releaseNotesUrl?: string;
    platforms: DownloadArtifact[];
  };
}

export interface Registry {
  $schema?: string;
  schemaVersion: number;
  generatedBy: string;
  platformVersion: string;
  inputDigest: string;
  tools: RegistryTool[];
}

export const registry = rawRegistry as unknown as Registry;
export const tools = registry.tools;

export function getTool(id: string): RegistryTool | undefined {
  return tools.find((tool) => tool.id === id);
}

export const CATEGORY_LABELS: Record<string, string> = {
  text: '文本',
  media: '媒体',
  pdf: 'PDF',
  developer: '开发',
  design: '设计',
  productivity: '效率',
  security: '安全',
  other: '其他',
};

export const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  text: '写作、翻译、格式转换与文本处理。',
  media: '图片、音视频与设计素材处理。',
  pdf: 'PDF 合并、拆分、压缩与格式转换。',
  developer: '编码、调试、数据与接口工具。',
  design: '白板、原型、绘图与视觉创作。',
  productivity: '日常效率、笔记、待办与自动化。',
  security: '哈希、加密、隐私与安全检查。',
  other: '尚未归类的实验性工具。',
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export const KIND_LABELS: Record<ToolKind, string> = {
  native: '浏览器内',
  web: '网站',
  download: '桌面程序',
};

export const TRUST_LABELS: Record<TrustLevel, string> = {
  official: '官方',
  verified: '已验证',
  community: '社区',
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '未知大小';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 || unit === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unit]}`;
}
