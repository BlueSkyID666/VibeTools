#!/usr/bin/env node
/**
 * VibeTools registry generator.
 *
 * Reads tools/<id>/manifest.json, merges catalog/curation/*, and writes:
 *   - src/generated/registry.json
 *   - server/data/registry.json（控制面服务打包用，内容与上面一致）
 *   - src/generated/tool-loaders.tsx
 *
 * Zero runtime dependencies. `--check` fails when generated output drifts.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS_DIR = path.join(ROOT, 'tools');
const CURATION_DIR = path.join(ROOT, 'catalog', 'curation');
const OUT_REGISTRY = path.join(ROOT, 'src', 'generated', 'registry.json');
const OUT_SERVER_REGISTRY = path.join(ROOT, 'server', 'data', 'registry.json');
const OUT_LOADERS = path.join(ROOT, 'src', 'generated', 'tool-loaders.tsx');
const OUT_WORKERS = path.join(ROOT, 'src', 'generated', 'tool-worker-loaders.ts');
const CHECK = process.argv.includes('--check');
const MANIFESTS_ONLY = process.argv.includes('--manifests-only');

const GENERATED_BY = 'scripts/generate-registry.mjs';
const SCHEMA_DIR = path.join(ROOT, 'public', 'schemas');
const MANIFEST_SCHEMA_PATH = path.join(SCHEMA_DIR, 'tool-manifest.schema.json');
const REGISTRY_SCHEMA_PATH = path.join(SCHEMA_DIR, 'tools-registry.schema.json');
const SCHEMA_URL = 'https://vibetools-liard.vercel.app/schemas/tools-registry.schema.json';

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateManifest = ajv.compile(JSON.parse(readFileSync(MANIFEST_SCHEMA_PATH, 'utf8')));
const validateRegistry = ajv.compile(JSON.parse(readFileSync(REGISTRY_SCHEMA_PATH, 'utf8')));

const CATEGORIES = new Set([
  'text', 'media', 'pdf', 'developer', 'design', 'productivity', 'security', 'other',
]);
const KINDS = new Set(['native', 'web', 'download']);
const RUNTIMES = new Set(['client', 'wasm', 'api']);
const STATUSES = new Set(['stable', 'beta', 'deprecated']);
const TRUST_LEVELS = new Set(['official', 'verified', 'community']);
const ID_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const ENTRY_RE = /^\.\/(?!assets\/)[A-Za-z0-9._/-]+\.tsx$/;
const WORKER_RE = /^\.\/(?!assets\/)[A-Za-z0-9._/-]+\.ts$/;

class RegistryError extends Error {}

function fail(message) {
  throw new RegistryError(message);
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function schemaErrors(errors) {
  return (errors ?? [])
    .slice(0, 8)
    .map((error) => `${error.instancePath || '/'} ${error.message}`)
    .join('；');
}

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => byCodeUnit(a.name, b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(full)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

async function hashToolDir(dir) {
  const files = (await listFiles(dir)).sort((a, b) =>
    byCodeUnit(
      path.relative(dir, a).split(path.sep).join('/'),
      path.relative(dir, b).split(path.sep).join('/'),
    ),
  );
  const hash = createHash('sha256');
  for (const file of files) {
    const rel = path.relative(dir, file).split(path.sep).join('/');
    hash.update(rel);
    hash.update('\0');
    hash.update(await readFile(file));
    hash.update('\0');
  }
  return hash.digest('hex');
}

function assertString(value, field, min = 1, max = 500) {
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) {
    fail(`${field} 必须是 ${min}–${max} 字符的字符串`);
  }
}

function assertStringArray(value, field, maxItems = 8) {
  if (!Array.isArray(value) || value.length > maxItems) {
    fail(`${field} 必须是最多 ${maxItems} 项的数组`);
  }
  for (const item of value) assertString(item, `${field}[]`, 1, 80);
}

async function assertFile(baseDir, rel, field, pattern) {
  assertString(rel, field, 1, 120);
  if (!pattern.test(rel)) fail(`${field} 必须是合法的相对路径：${rel}`);
  const abs = path.resolve(baseDir, rel);
  if (!abs.startsWith(baseDir + path.sep)) fail(`${field} 越出工具目录`);
  if (!existsSync(abs)) fail(`${field} 指向的文件不存在：${rel}`);
  return rel;
}

function normalizeIcon(manifest, id) {
  const icon = manifest.icon;
  assertString(icon, 'icon', 1, 120);
  if (/^https:\/\//.test(icon)) {
    return { type: 'url', url: icon };
  }
  if (icon.startsWith('./')) {
    const rel = icon.replace(/^\.\//, '');
    if (!rel.startsWith('assets/')) fail(`${id}: 本地 icon 必须位于 assets/ 下`);
    return { type: 'url', url: `/generated/tools/${id}/${rel.replace(/^assets\//, '')}` };
  }
  return { type: 'lucide', name: icon };
}

async function copyAssets(dir, id, manifest, check) {
  const assets = [manifest.icon, manifest.preview, ...(manifest.screenshots ?? [])]
    .filter((value) => typeof value === 'string' && value.startsWith('./'));
  for (const asset of assets) {
    const rel = asset.replace(/^\.\//, '');
    const source = path.resolve(dir, rel);
    if (!source.startsWith(dir + path.sep)) fail(`${id}: 资产路径越出工具目录`);
    if (!existsSync(source)) fail(`${id}: 资产不存在：${asset}`);
    const dest = path.join(ROOT, 'public', 'generated', 'tools', id, rel.replace(/^assets\//, ''));
    if (check) {
      if (!existsSync(dest)) fail(`${id}: 缺少资产副本：${path.relative(ROOT, dest)}`);
      continue;
    }
    await mkdir(path.dirname(dest), { recursive: true });
    await copyFile(source, dest);
  }
}

async function buildTool(manifestPath, trustMap, featuredSet, embedOrigins) {
  const dir = path.dirname(manifestPath);
  const folderId = path.basename(dir);
  const manifest = await readJson(manifestPath);
  if (!validateManifest(manifest)) {
    fail(`${folderId}: 清单不符合 Schema：${schemaErrors(validateManifest.errors)}`);
  }

  if (manifest.manifestVersion !== 1) fail(`${folderId}: manifestVersion 必须为 1`);
  if (!ID_RE.test(manifest.id ?? '')) fail(`${folderId}: id 不合法`);
  if (manifest.id !== folderId) fail(`${folderId}: id 必须与目录名一致`);
  if (!SEMVER_RE.test(manifest.version ?? '')) fail(`${manifest.id}: version 不是 semver`);
  if (!KINDS.has(manifest.kind)) fail(`${manifest.id}: kind 不合法`);
  assertString(manifest.name, `${manifest.id}.name`, 2, 40);
  assertString(manifest.description, `${manifest.id}.description`, 10, 160);
  if (!CATEGORIES.has(manifest.category)) fail(`${manifest.id}: category 不合法`);
  if (!manifest.author || typeof manifest.author.name !== 'string' || !manifest.author.name.trim()) {
    fail(`${manifest.id}: author.name 必填`);
  }
  if (typeof manifest.license !== 'string' || !manifest.license.trim()) {
    fail(`${manifest.id}: license 必填`);
  }
  if (manifest.status !== undefined && !STATUSES.has(manifest.status)) {
    fail(`${manifest.id}: status 不合法`);
  }
  if (manifest.tags !== undefined) assertStringArray(manifest.tags, `${manifest.id}.tags`);

  const trust = trustMap[manifest.id] ?? { level: 'community' };
  if (!TRUST_LEVELS.has(trust.level)) fail(`${manifest.id}: 策展 trust 不合法`);
  if (trust.level !== 'community') {
    assertString(trust.reviewedAt, `${manifest.id}.trust.reviewedAt`, 8, 10);
    assertString(trust.reviewer, `${manifest.id}.trust.reviewer`, 1, 40);
  }

  const tool = {
    id: manifest.id,
    version: manifest.version,
    kind: manifest.kind,
    name: manifest.name,
    description: manifest.description,
    category: manifest.category,
    icon: normalizeIcon(manifest, manifest.id),
    tags: manifest.tags ?? [],
    author: manifest.author,
    license: manifest.license,
    status: manifest.status ?? 'stable',
    route: `/tools/${manifest.id}`,
    trust,
    featured: featuredSet.has(manifest.id),
    sourceHash: await hashToolDir(dir),
    sourcePath: `tools/${manifest.id}`,
  };

  if (manifest.kind === 'native') {
    if (!RUNTIMES.has(manifest.runtime)) fail(`${manifest.id}: runtime 不合法`);
    const entry = await assertFile(dir, manifest.entry, `${manifest.id}.entry`, ENTRY_RE);
    const native = {
      runtime: manifest.runtime,
      entry,
      permissions: manifest.permissions ?? [],
      capabilities: manifest.capabilities ?? [],
    };
    assertStringArray(native.permissions, `${manifest.id}.permissions`);
    assertStringArray(native.capabilities, `${manifest.id}.capabilities`);

    if (manifest.runtime === 'wasm') {
      native.worker = await assertFile(dir, manifest.worker, `${manifest.id}.worker`, WORKER_RE);
    }
    if (manifest.runtime === 'api') {
      native.server = await assertFile(dir, manifest.server, `${manifest.id}.server`, WORKER_RE);
      native.apiBase = `/api/t/${manifest.id}`;
    }
    if (manifest.budget) native.budget = manifest.budget;
    tool.native = native;
  }

  if (manifest.kind === 'web') {
    const web = manifest.web;
    if (!web || typeof web.url !== 'string' || !/^https:\/\/\S+$/.test(web.url)) {
      fail(`${manifest.id}: web.url 必须是 https:// 地址`);
    }
    if (web.mode !== 'link' && web.mode !== 'embed') fail(`${manifest.id}: web.mode 不合法`);
    const origin = new URL(web.url).origin;
    tool.web = {
      url: web.url,
      mode: web.mode,
      embedAllowed: web.mode === 'embed' && embedOrigins.has(origin),
      launchPath: `/go/${manifest.id}`,
    };
  }

  if (manifest.kind === 'download') {
    const download = manifest.download;
    if (!download || !Array.isArray(download.platforms) || download.platforms.length === 0) {
      fail(`${manifest.id}: download.platforms 至少一项`);
    }
    tool.download = {
      releaseNotesUrl: download.releaseNotesUrl,
      platforms: download.platforms,
    };
  }

  return { manifest, tool, dir };
}

async function loadCuration() {
  const trustMap = existsSync(path.join(CURATION_DIR, 'trust.json'))
    ? await readJson(path.join(CURATION_DIR, 'trust.json'))
    : {};
  const featured = existsSync(path.join(CURATION_DIR, 'featured.json'))
    ? await readJson(path.join(CURATION_DIR, 'featured.json'))
    : [];
  const embed = existsSync(path.join(CURATION_DIR, 'embed-allowlist.json'))
    ? await readJson(path.join(CURATION_DIR, 'embed-allowlist.json'))
    : { origins: [] };
  for (const origin of embed.origins ?? []) {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      fail(`embed-allowlist 非法 origin：${origin}`);
    }
    if (parsed.protocol !== 'https:' || parsed.origin !== origin) {
      fail(`embed-allowlist origin 必须是规范的 https origin：${origin}`);
    }
  }
  return {
    trustMap,
    featuredSet: new Set(featured),
    embedOrigins: new Set(embed.origins ?? []),
  };
}

async function main() {
  const packageJson = await readJson(path.join(ROOT, 'package.json'));
  const { trustMap, featuredSet, embedOrigins } = await loadCuration();
  const dirs = (await readdir(TOOLS_DIR, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const built = [];
  const seen = new Set();
  for (const folder of dirs) {
    const manifestPath = path.join(TOOLS_DIR, folder, 'manifest.json');
    if (!existsSync(manifestPath)) fail(`${folder}: 缺少 manifest.json`);
    const { manifest, tool, dir } = await buildTool(manifestPath, trustMap, featuredSet, embedOrigins);
    if (!MANIFESTS_ONLY) await copyAssets(dir, tool.id, manifest, CHECK);
    if (seen.has(tool.id)) fail(`重复的工具 id：${tool.id}`);
    seen.add(tool.id);
    built.push(tool);
  }

  for (const id of Object.keys(trustMap)) {
    if (!seen.has(id)) fail(`catalog/curation/trust.json 引用了不存在的工具：${id}`);
  }
  for (const id of featuredSet) {
    if (!seen.has(id)) fail(`catalog/curation/featured.json 引用了不存在的工具：${id}`);
  }

  if (MANIFESTS_ONLY) {
    console.log(`manifests:check: 正常（${built.length} 个工具清单）`);
    return;
  }

  const sorted = built.sort((a, b) => byCodeUnit(a.id, b.id));
  const inputDigest = sha256(
    sorted.map((tool) => `${tool.id}:${tool.sourceHash}\n`).join(''),
  );

  const registry = {
    $schema: SCHEMA_URL,
    schemaVersion: 2,
    generatedBy: GENERATED_BY,
    platformVersion: packageJson.version,
    inputDigest,
    tools: sorted,
  };

  if (!validateRegistry(registry)) {
    fail(`registry 不符合 Schema：${schemaErrors(validateRegistry.errors)}`);
  }

  const loaders = sorted.filter((tool) => tool.kind === 'native');
  const loaderLines = loaders.map((tool) => {
    const rel = tool.native.entry.replace(/^\.\//, '').replace(/\.tsx$/, '');
    return `  '${tool.id}': () => import('@tools/${tool.id}/${rel}'),`;
  });
  const loadersSource = `// Generated by ${GENERATED_BY} — do not edit by hand.\nimport type { ComponentType } from 'react';\n\nimport type { ToolProps } from '@/lib/tool-runtime';\n\nexport const toolLoaders: Record<string, () => Promise<{ default: ComponentType<ToolProps> }>> = {\n${loaderLines.join('\n')}\n};\n`;

  const workerTools = sorted.filter((tool) => tool.native?.worker);
  const workerLines = workerTools.map((tool) => {
    const rel = tool.native.worker.replace(/^\.\//, '').replace(/\.ts$/, '');
    return `  '${tool.id}': () => import('@tools/${tool.id}/${rel}'),`;
  });
  const workersSource = `// Generated by ${GENERATED_BY} — do not edit by hand.\nimport type { WorkerResult, WorkerTask } from '@/lib/tool-runtime';\n\nexport const toolWorkerLoaders: Record<\n  string,\n  () => Promise<{ default: (task: WorkerTask) => Promise<WorkerResult> }>\n> = {\n${workerLines.join('\n')}\n};\n`;

  const registrySource = `${JSON.stringify(registry, null, 2)}\n`;

  if (CHECK) {
    const currentRegistry = existsSync(OUT_REGISTRY) ? await readFile(OUT_REGISTRY, 'utf8') : '';
    const currentServerRegistry = existsSync(OUT_SERVER_REGISTRY)
      ? await readFile(OUT_SERVER_REGISTRY, 'utf8')
      : '';
    const currentLoaders = existsSync(OUT_LOADERS) ? await readFile(OUT_LOADERS, 'utf8') : '';
    const currentWorkers = existsSync(OUT_WORKERS) ? await readFile(OUT_WORKERS, 'utf8') : '';
    const drift = [];
    if (currentRegistry !== registrySource) drift.push(path.relative(ROOT, OUT_REGISTRY));
    if (currentServerRegistry !== registrySource) drift.push(path.relative(ROOT, OUT_SERVER_REGISTRY));
    if (currentLoaders !== loadersSource) drift.push(path.relative(ROOT, OUT_LOADERS));
    if (currentWorkers !== workersSource) drift.push(path.relative(ROOT, OUT_WORKERS));
    if (drift.length > 0) {
      console.error(`generate-registry: 生成物漂移：${drift.join(', ')}；运行 pnpm gen 并提交。`);
      process.exit(1);
    }
    console.log(`generate-registry: 正常（${sorted.length} 个工具）`);
    return;
  }

  await mkdir(path.dirname(OUT_REGISTRY), { recursive: true });
  await writeFile(OUT_REGISTRY, registrySource, 'utf8');
  await mkdir(path.dirname(OUT_SERVER_REGISTRY), { recursive: true });
  await writeFile(OUT_SERVER_REGISTRY, registrySource, 'utf8');
  await writeFile(OUT_LOADERS, loadersSource, 'utf8');
  await writeFile(OUT_WORKERS, workersSource, 'utf8');
  console.log(`generate-registry: ${sorted.length} 个工具，inputDigest=${inputDigest.slice(0, 12)}…`);
}

const isEntryPoint =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isEntryPoint) {
  main().catch((error) => {
    if (error instanceof RegistryError) {
      console.error(`generate-registry: ${error.message}`);
    } else {
      console.error(error);
    }
    process.exit(1);
  });
}
