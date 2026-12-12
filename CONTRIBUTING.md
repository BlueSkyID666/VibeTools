# 🤝 参与贡献

感谢你愿意为 VibeTools 添一个工具、修一处文档或改进实现。这个仓库的核心约定只有一句话：**清单是唯一事实源，生成物随清单一起提交。**

## 🧰 开发环境

| 依赖 | 版本 | 用途 |
| --- | --- | --- |
| Node.js | 24+ | 构建与开发 |
| pnpm | 12+ | 依赖与脚本 |
| Python | 3.13 | 控制面与桌面打包（可选） |

```powershell
pnpm install
pnpm dev              # http://localhost:3000
pnpm new --id my-tool --name "我的工具" --kind native --runtime wasm --category text
pnpm gen              # 改过 tools/ 或 catalog/ 后重新生成
pnpm manifests:check  # 只校验清单（Schema + 语义），不写生成物
pnpm catalog:check    # 校验 trust / featured / embed 策展数据
pnpm downloads:check  # 校验下载 URL 策略、sha256、大小与版本
pnpm test             # Schema 一致性 + 清单/注册表校验
pnpm verify           # gen:check + catalog/downloads + tsc + test + next build
```

## 🧩 新增一个工具

每个工具放在 `tools/<id>/`，至少一份 `manifest.json`；`native` 还需要入口 `.tsx`。完整字段与校验规则见 [清单规范](docs/02-Manifest-Spec.md)。

最快的起步方式是用脚手架生成骨架（`client` / `wasm` / `api` / `web` / `download` 都支持），再按需要改内容：

```powershell
pnpm new --id my-tool --name "我的工具" --kind native --runtime client --category developer
```

### 🌐 web：外部网站

```json
{
  "manifestVersion": 1,
  "id": "my-tool",
  "version": "1.0.0",
  "kind": "web",
  "name": "My Tool",
  "description": "一句话说明这个工具解决的问题。",
  "category": "productivity",
  "icon": "wrench",
  "author": { "name": "Your Name" },
  "license": "MIT",
  "status": "stable",
  "web": { "url": "https://example.com", "mode": "link" }
}
```

默认只做外链；`embed` 需要维护者把它加入 `catalog/curation/embed-allowlist.json`，作者不能自行开启。

### 📦 download：桌面程序

在 `download.platforms` 里为每个平台声明 `os` / `arch` / `format` / `url` / `sha256` / `sizeBytes` / `artifactVersion`。制品走 GitHub Releases 或外部直链，**不要把二进制提交到 git**；URL 必须固定到具体 tag，不要用 `releases/latest`。

### ⚡ native：浏览器内工具

在 `tools/<id>/` 放一份入口组件，默认导出、接收 `ToolProps`：

```tsx
'use client';

import type { ToolProps } from '@/lib/tool-runtime';

export default function MyTool({ tool }: ToolProps) {
  return <div>{tool.name}</div>;
}
```

清单中声明运行时与入口：

```json
{
  "kind": "native",
  "runtime": "client",
  "entry": "./MyTool.tsx"
}
```

约束：

- 只从 `react`、`antd`、`@ant-design/icons`、`lucide-react` 与平台白名单导入；不要新增 `package.json`。
- 入口是 UI；`wasm` / `api` 的业务代码分别放在 `worker.ts` / `server.ts`（契约见 [清单规范](docs/02-Manifest-Spec.md) §8）。
- 需要网络请求的 `client` 工具会被评审拒绝；走 `api` 运行时与统一代理。

### 🎨 图标与截图

- 图标优先用 lucide 名称（如 `pen-tool`）；自定义图标放 `tools/<id>/assets/`，在清单里写 `assets/...`。
- 界面相关 PR 建议附截图；文档截图放 `docs/assets/screenshots/`。

## 🧾 生成物

```powershell
pnpm gen
```

会更新：

- `src/generated/registry.json` — 目录条目与策展数据
- `server/data/registry.json` — 控制面服务读取的同一份注册表（Vercel server 服务打包用）
- `src/generated/tool-loaders.tsx` — native 工具的动态加载映射
- `src/generated/tool-worker-loaders.ts` — wasm 工具的 Worker 懒加载映射
- `public/generated/tools/<id>/` — 从 `tools/<id>/assets/` 复制的图标/预览

这些文件 **必须与清单一起提交**。CI 的 `pnpm gen:check` 会做漂移检查；手改生成物会在评审中被要求回退。

结构契约以 `public/schemas/tool-manifest.schema.json` 与 `public/schemas/tools-registry.schema.json` 为准：生成器会先用 Ajv 做 Schema 校验，再做语义检查；`pnpm test` 还会校验这两份 Schema 与 `docs/02` 中的定义一致。改契约时三处一起改。

## ✅ PR 前检查清单

- [ ] `manifest.json` 能通过 [规范](docs/02-Manifest-Spec.md) 的 Schema 与语义规则
- [ ] `pnpm gen` 已运行，生成物已提交
- [ ] `pnpm test` 与 `pnpm verify` 通过
- [ ] `id` 全局唯一、`version` 是 semver、`description` 能让人一眼看懂
- [ ] `web.url` / `download.url` 是 HTTPS，下载项带 64 位 SHA-256 与 `sizeBytes`
- [ ] 没有提交二进制、密钥、个人数据或 `node_modules`
- [ ] 没有自行设置 `trust` 为 `official` / `verified`，没有自行加入 `featured` / `embed-allowlist`

## 🔀 分支与提交

- 日常开发在 `dev-x`（维护者）或 `dev-l`（协作开发者）；功能分支从对应集成分支切出，PR 合回该分支。
- `main` 是发布分支，只由维护者在发布时合并；不要直接向 `main` 推送。
- 提交信息建议使用 Conventional Commits：
  - `feat(tools): add <id>`
  - `fix(catalog): correct download sha256`
  - `docs: update manifest examples`
- 一个 PR 只做一件事；清单、生成物、文档放在同一个 PR 里。

## 👀 评审与信任

- `native` 工具至少 2 名评审者；`web` / `download` 至少 1 名评审者 + 1 名策展评审。
- 所有变更走 PR，集成分支与 `main` 受保护，CI 全绿才可合并。
- `trust`、`featured`、`embed-allowlist` 由维护者通过 `CODEOWNERS` 独占修改；**写权限不等于信任等级**。
- 外部贡献者没有写权限时，走 fork + PR。

## 🔐 安全

- 不要在 issue / PR 中粘贴 token、密钥或未公开的下载地址。
- 下载条目必须带 SHA-256；平台只做完整性校验展示，不承诺查毒。
- 浏览器内不执行 EXE；`web` 外链会先展示目标域名确认页。
- 发现安全问题请私信维护者，不要在公开 issue 里贴利用细节。

## 📄 License

提交即表示同意以 [Apache License 2.0](LICENSE) 授权你的贡献。
