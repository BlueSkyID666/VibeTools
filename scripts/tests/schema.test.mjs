import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const manifestSchema = readJson(path.join(ROOT, 'public', 'schemas', 'tool-manifest.schema.json'));
const registrySchema = readJson(path.join(ROOT, 'public', 'schemas', 'tools-registry.schema.json'));

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateManifest = ajv.compile(manifestSchema);
const validateRegistry = ajv.compile(registrySchema);

function manifestFiles() {
  const toolsDir = path.join(ROOT, 'tools');
  return fs
    .readdirSync(toolsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(toolsDir, entry.name, 'manifest.json'))
    .filter((file) => fs.existsSync(file));
}

test('public/schemas 与 docs/02 中的 Schema 一致', () => {
  const docs = fs.readFileSync(path.join(ROOT, 'docs', '02-Manifest-Spec.md'), 'utf8');
  const fences = [...docs.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map((match) => match[1]);
  const parsed = fences.flatMap((fence) => {
    try {
      return [JSON.parse(fence)];
    } catch {
      return [];
    }
  });

  for (const [name, schema] of [
    ['tool-manifest', manifestSchema],
    ['tools-registry', registrySchema],
  ]) {
    const docSchema = parsed.find((value) => value && value.$id === schema.$id);
    assert.ok(docSchema, `docs/02 中缺少 ${name} Schema`);
    assert.deepEqual(docSchema, schema, `${name} Schema 与 docs/02 不一致`);
  }
});

test('所有 tools/*/manifest.json 通过 manifest Schema', () => {
  for (const file of manifestFiles()) {
    const manifest = readJson(file);
    assert.equal(
      validateManifest(manifest),
      true,
      `${path.relative(ROOT, file)}: ${ajv.errorsText(validateManifest.errors)}`,
    );
  }
});

test('src/generated/registry.json 通过 registry Schema', () => {
  const registry = readJson(path.join(ROOT, 'src', 'generated', 'registry.json'));
  assert.equal(validateRegistry(registry), true, ajv.errorsText(validateRegistry.errors));
});

test('server/data/registry.json 与服务端读取的前端注册表一致', () => {
  const client = fs.readFileSync(path.join(ROOT, 'src', 'generated', 'registry.json'), 'utf8');
  const server = fs.readFileSync(path.join(ROOT, 'server', 'data', 'registry.json'), 'utf8');
  assert.equal(server, client, 'server/data/registry.json 必须与 src/generated/registry.json 一致');
});

test('wasm 工具的 worker loader 已生成', () => {
  const registry = readJson(path.join(ROOT, 'src', 'generated', 'registry.json'));
  const workers = registry.tools.filter((tool) => tool.native?.worker);
  assert.ok(workers.length > 0, '至少需要一个 wasm 工具来验证 worker 生成');
  const source = fs.readFileSync(
    path.join(ROOT, 'src', 'generated', 'tool-worker-loaders.ts'),
    'utf8',
  );
  for (const tool of workers) {
    assert.match(source, new RegExp(`'${tool.id}':`), `${tool.id} 缺少 worker loader`);
  }
});

test('Schema 拒绝缺少 entry 的 native 清单', () => {
  const valid = manifestFiles()
    .map(readJson)
    .find((manifest) => manifest.kind === 'native');
  assert.ok(valid, '缺少 native 工具样本');
  const invalid = structuredClone(valid);
  delete invalid.entry;
  assert.equal(validateManifest(invalid), false, '缺少 entry 的 native 清单不应通过');
});
