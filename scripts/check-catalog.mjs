#!/usr/bin/env node
/**
 * 校验 catalog/curation/* 的引用与结构（docs/01 §8.2）。
 *
 * 只检查策展数据本身，不生成任何文件；生成器仍会重复校验一次，
 * 这样单独修改 trust/featured/embed 时可以快速拿到明确错误。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS_DIR = path.join(ROOT, 'tools');
const CURATION_DIR = path.join(ROOT, 'catalog', 'curation');
const TRUST_LEVELS = new Set(['official', 'verified', 'community']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const errors = [];

function readJson(file, fallback) {
  if (!existsSync(file)) return fallback;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${path.relative(ROOT, file)} 不是合法 JSON：${error.message}`);
    return fallback;
  }
}

function toolIds() {
  return new Set(
    readdirSync(TOOLS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name),
  );
}

const ids = toolIds();

const trust = readJson(path.join(CURATION_DIR, 'trust.json'), {});
if (!trust || typeof trust !== 'object' || Array.isArray(trust)) {
  errors.push('trust.json 必须是 id → 信任对象的映射');
} else {
  for (const [id, value] of Object.entries(trust)) {
    if (!ids.has(id)) errors.push(`trust.json 引用了不存在的工具：${id}`);
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      errors.push(`trust.${id} 必须是对象`);
      continue;
    }
    if (!TRUST_LEVELS.has(value.level)) {
      errors.push(`trust.${id}.level 必须是 official / verified / community`);
    }
    if (value.level !== 'community') {
      if (!DATE_RE.test(value.reviewedAt ?? '')) {
        errors.push(`trust.${id}.reviewedAt 必须是 YYYY-MM-DD`);
      }
      if (typeof value.reviewer !== 'string' || !value.reviewer.trim()) {
        errors.push(`trust.${id}.reviewer 必填`);
      }
    }
    if (value.note !== undefined && (typeof value.note !== 'string' || value.note.length > 500)) {
      errors.push(`trust.${id}.note 必须是最多 500 字符的字符串`);
    }
  }
}

const featured = readJson(path.join(CURATION_DIR, 'featured.json'), []);
if (!Array.isArray(featured)) {
  errors.push('featured.json 必须是工具 id 数组');
} else {
  const seen = new Set();
  for (const id of featured) {
    if (typeof id !== 'string') errors.push('featured.json 只能包含字符串 id');
    else if (!ids.has(id)) errors.push(`featured.json 引用了不存在的工具：${id}`);
    else if (seen.has(id)) errors.push(`featured.json 重复：${id}`);
    seen.add(id);
  }
}

const embed = readJson(path.join(CURATION_DIR, 'embed-allowlist.json'), { origins: [] });
if (!embed || !Array.isArray(embed.origins)) {
  errors.push('embed-allowlist.json 必须包含 origins 数组');
} else {
  const seen = new Set();
  for (const origin of embed.origins) {
    if (typeof origin !== 'string') {
      errors.push('embed-allowlist origins 只能包含字符串');
      continue;
    }
    if (seen.has(origin)) errors.push(`embed-allowlist 重复：${origin}`);
    seen.add(origin);
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      errors.push(`embed-allowlist 非法 origin：${origin}`);
      continue;
    }
    if (parsed.protocol !== 'https:' || parsed.origin !== origin) {
      errors.push(`embed-allowlist origin 必须是规范的 https origin：${origin}`);
    }
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`catalog:check: ${error}`);
  process.exit(1);
}

console.log(
  `catalog:check: 正常（trust ${Object.keys(trust).length}，featured ${featured.length}，embed ${embed.origins.length}）`,
);
