# VibeTools

清单驱动的工具目录：浏览器内工具、外部网站与桌面程序，一个界面发现、比较、进入。

公共站点是静态生成的 Next.js 应用；控制面是 Python/FastAPI 服务，负责清单校验、注册表生成、策展与 GitHub 集成。正常访问站点不依赖控制面。

## 当前状态

- Next.js 16 + React 19 + Ant Design 6（AntD 的 Next.js App Router 接入）。
- 4 个种子目录项，其中 `hello-world` 是可运行的 `native` client 工具；`excalidraw`/`photopea` 是 `web`；`pdf-squeezer` 是 `download`。
- `scripts/generate-registry.mjs`：读取 `tools/*/manifest.json` + `catalog/curation/*`，生成注册表与动态加载映射。
- FastAPI 控制面：`/health`、`/api/v1/registry`、`/api/v1/tools`。

## 快速开始

需要 Node 24 + pnpm 12。

```powershell
pnpm install
pnpm gen        # 生成 src/generated/registry.json 与 tool-loaders.tsx
pnpm dev        # http://localhost:3000
```

生产构建：

```powershell
pnpm verify     # gen:check + tsc + next build
pnpm start
```

## 桌面版（单文件 exe）

`dist/VibeTools.exe` 把静态导出的前端、FastAPI 控制面与 pywebview 窗口打成一个可双击运行的文件（随机本机端口，日志在 `%LOCALAPPDATA%\VibeTools\vibetools.log`）。

```powershell
pnpm desktop:build
```

首次会创建 `server/.venv-desktop` 并安装 pywebview/PyInstaller。要求 Windows + Edge WebView2（Win10/11 一般已内置；缺失时回退到 Edge 应用窗口）。静态模式只覆盖 `native` 的 `client` 与 `web`/`download` 目录跳转；需要 `/api/t/[id]` 的 `api` 工具仍走 Vercel 形态。

## 控制面

需要 Python 3.13。

```powershell
py -3.13 -m venv server\.venv
server\.venv\Scripts\python -m pip install fastapi "uvicorn[standard]" pydantic jsonschema httpx
server\.venv\Scripts\python -m uvicorn vibetools.api:app --app-dir server --reload --port 8000
```

打开 <http://127.0.0.1:8000/docs>。

## 目录

```text
src/app/              Next.js 路由（目录、详情、/go 跳转确认）
src/components/       AntD 组件（目录、详情、运行器、外链确认）
src/generated/        registry.json 与 tool-loaders.tsx（生成物，勿手改）
src/lib/              类型、标签与 ToolProps
tools/<id>/           manifest.json + 工具代码与资源
catalog/curation/     trust / featured / embed 白名单
scripts/              generate-registry.mjs、build-desktop.ps1
server/               FastAPI 控制面
desktop/              launcher.py + icon.ico（桌面打包入口）
docs/                 01 架构、02 清单与注册表规范
```

## 规范与命令

- 架构：`docs/01-Architecture.md`
- 清单/注册表：`docs/02-Manifest-Spec.md`
- 生成器：`pnpm gen`、`pnpm gen:check`
- 校验：`pnpm typecheck`、`pnpm verify`

添加一个工具的最短路径：在 `tools/<id>/` 写 `manifest.json` 与入口 `.tsx`，在本机接受评审后运行 `pnpm gen`，提交生成物与代码。
