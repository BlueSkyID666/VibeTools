<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## VibeTools 项目约定

- 分支：`dev-x` 是默认集成分支（执行代理的修改提交到这里）；`dev-l` 是另一位协作开发者；`main` 是发布分支，只有用户明确要求时才合并或推送。
- 分支同步（临时）：在用户明确说停止之前，每次向 `dev-x` 提交后把 `dev-l` 快进到 `dev-x`（`git push origin dev-x:dev-l`），保持两条集成分支一致。
- 修改前先 `git pull --rebase --autostash origin dev-x`；改完必须跑 `pnpm gen:check`、`pnpm typecheck`、`pnpm test`、`pnpm build`（桌面改动加 `VIBETOOLS_DESKTOP=1 pnpm build`）。
- 清单是唯一事实源：结构契约在 `public/schemas/*.schema.json`，必须与 `docs/02-Manifest-Spec.md` 同步（`pnpm test` 会检查）。
- 改过 `tools/`、`catalog/curation/` 或生成器后运行 `pnpm gen` 并提交生成物。
- 工具之间不得互相 import，不得为单个工具新增第三方依赖；只允许 `react`、`antd`、`@ant-design/icons`、`lucide-react` 与平台白名单。
- 不提交 `dist/`、`out/`、`.next/`、`.venv*`、密钥或二进制文件。
