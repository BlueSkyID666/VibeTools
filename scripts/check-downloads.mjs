#!/usr/bin/env node
/**
 * 下载制品格式校验（docs/02 §5.6 / §11.2）。
 *
 * 默认只做静态校验（URL 策略、sha256、大小、版本），不访问网络；
 * GitHub Release 资产要求用 /releases/download/<tag>/ 直链，禁止 latest。
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS_DIR = path.join(ROOT, 'tools');
const OS = new Set(['windows', 'macos', 'linux']);
const CHANNELS = new Set(['stable', 'beta']);
const SHA256_RE = /^[a-f0-9]{64}$/;
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

const errors = [];
const seenUrls = new Map();
let platforms = 0;

function fail(toolId, message) {
  errors.push(`${toolId}: ${message}`);
}

for (const entry of readdirSync(TOOLS_DIR, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const manifestPath = path.join(TOOLS_DIR, entry.name, 'manifest.json');
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch {
    continue;
  }
  if (manifest.kind !== 'download') continue;

  if (!Array.isArray(manifest.download?.platforms) || manifest.download.platforms.length === 0) {
    fail(entry.name, 'kind=download 必须至少声明一个平台制品');
    continue;
  }

  for (const [index, artifact] of manifest.download.platforms.entries()) {
    platforms += 1;
    const where = `download.platforms[${index}]`;
    if (!artifact || typeof artifact !== 'object') {
      fail(entry.name, `${where} 必须是对象`);
      continue;
    }
    if (!OS.has(artifact.os)) fail(entry.name, `${where}.os 必须是 windows / macos / linux`);
    if (typeof artifact.arch !== 'string' || !artifact.arch.trim()) {
      fail(entry.name, `${where}.arch 必填`);
    }
    if (typeof artifact.format !== 'string' || !artifact.format.trim()) {
      fail(entry.name, `${where}.format 必填`);
    }
    if (artifact.channel !== undefined && !CHANNELS.has(artifact.channel)) {
      fail(entry.name, `${where}.channel 必须是 stable / beta`);
    }
    if (!Number.isInteger(artifact.sizeBytes) || artifact.sizeBytes <= 0) {
      fail(entry.name, `${where}.sizeBytes 必须是正整数`);
    }
    if (!SHA256_RE.test(artifact.sha256 ?? '')) {
      fail(entry.name, `${where}.sha256 必须是 64 位小写 hex`);
    }
    if (!SEMVER_RE.test(artifact.artifactVersion ?? '')) {
      fail(entry.name, `${where}.artifactVersion 必须是 semver`);
    }

    let url;
    try {
      url = new URL(artifact.url);
    } catch {
      fail(entry.name, `${where}.url 不是合法 URL`);
      continue;
    }
    if (url.protocol !== 'https:') fail(entry.name, `${where}.url 必须是 https`);
    if (/\/releases\/latest\b/.test(url.pathname)) {
      fail(entry.name, `${where}.url 不得使用 releases/latest，必须固定 tag`);
    }
    if (url.hostname === 'github.com' && !url.pathname.includes('/releases/download/')) {
      fail(entry.name, `${where}.url 的 GitHub 地址必须是 /releases/download/<tag>/<file>`);
    }
    if (seenUrls.has(url.href)) {
      fail(entry.name, `${where}.url 与 ${seenUrls.get(url.href)} 重复`);
    } else {
      seenUrls.set(url.href, entry.name);
    }
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`downloads:check: ${error}`);
  process.exit(1);
}

console.log(`downloads:check: 正常（${platforms} 个制品）`);
