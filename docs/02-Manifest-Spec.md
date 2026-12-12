# 02 · 工具清单规范（Manifest Spec）

> **版本**：0.2.0（草案，待评审）  
> **日期**：2026-12-12  
> **状态**：规范随实现演进（v0.2）；Schema 以 `public/schemas/*.schema.json` 为准，二者由测试强制一致  
> **相对 0.1.0 的变化**：清单从「只描述仓库内插件」升级为「一个 `kind` 三种交付形态」；新增 `web`、`download` 分支、`screenshots`、下载制品与完整性字段；注册表 `schemaVersion` 升为 `2`。0.1.0 未实现、未发布，本版不做迁移。

---

## 1. 目的、范围与规范性语言

### 1.1 目的

本文定义 VibeTools 的**工具清单契约**，回答四个问题：

1. 一份工具清单必须/可以包含哪些字段？
2. `native`、`web`、`download` 三种形态分别如何表达？
3. 作者清单如何被平台转换成运行期注册表？
4. 哪些字段由平台策展、作者**永远不能**自封？

本文是 `docs/01-Architecture.md` 中「清单是宪法」的具体化。任何页面、搜索、SEO、启动/下载行为都必须以注册表为准；注册表必须由清单与策展数据生成。

### 1.2 范围

| 文件 | 位置 | 维护者 | 作用 |
|---|---|---|---|
| **作者清单** `manifest.json` | `tools/<id>/`（native）或 `catalog/<id>/`（web/download） | 工具作者 | 声明身份、形态、展示、运行/启动/下载信息 |
| **平台注册表** `tools.manifest.json` | 仓库根目录（生成物） | 构建脚本 | 运行期唯一目录；页面、搜索、SEO 只读它 |
| **策展数据** `trust.json` / `featured.json` / `embed-allowlist.json` | `catalog/curation/` | 平台维护者 | 信任等级、精选、嵌入白名单；作者不可写 |

本文**不**定义：具体页面视觉、数据库、账号、评论、评分、二进制镜像与自动更新。

### 1.3 规范性语言

- **必须（MUST）**：违反即构建失败或评审拒绝。
- **禁止（MUST NOT）**：出现即非法。
- **应当（SHOULD）**：默认遵守；偏离需在 PR 中说明理由并由维护者批准。
- **可以（MAY）**：可选。

本文中的 JSON 示例均为**契约测试输入**，必须能通过第 6 节 Schema 与第 9 节语义校验（除非显式标注为反例）。

---

## 2. 设计原则

1. **形态优先（kind-first）**：先声明 `kind`，再按分支校验字段。禁止“先写一堆字段，再猜形态”。
2. **显式优于隐式**：必填字段不设隐式默认；默认值只用于展示与预算，且必须在本文写死。
3. **最小权限**：`native` 只能申请白名单权限；`web`/`download` 不携带平台权限。
4. **不承载可执行内容**：清单是数据，不是代码；禁止表达式、脚本、`data:` URL、可执行文件内容。
5. **完整性可核验**：`download` 必须提供 SHA-256 与大小；签名可选但影响信任等级。
6. **确定性**：同一组清单 + 策展数据必须生成字节级相同的注册表；禁止时间戳、随机数、网络探测结果进入注册表。
7. **信任不可自封**：`trust`、`featured`、`embed` 只存在于策展数据；作者清单写这些字段即非法。
8. **可演进**：新增形态加 `kind` 分支；不兼容变更升 `manifestVersion`，不静默改语义。

---

## 3. 从清单到运行期

```mermaid
flowchart LR
  M["作者清单<br/>manifest.json"] --> V["manifests:check<br/>Schema + 语义"]
  C["策展数据<br/>trust / featured / embed-allowlist"] --> V
  V --> G["gen<br/>合并 · 归一化 · 排序 · 哈希"]
  G --> R["tools.manifest.json<br/>schemaVersion 2"]
  R --> P["详情页 / 搜索 / SEO"]
  R --> N["native: ToolHost"]
  R --> W["web: /go/:id · iframe"]
  R --> D["download: 制品选择 · 校验和"]
```

三种形态的生成路径：

| 形态 | 源目录 | 生成物关键字段 | 运行期行为 |
|---|---|---|---|
| `native` | `tools/<id>/` | `route`、`apiBase`、`runtime`、`permissions`、`capabilities`、`budget` | `client`/`wasm` 在 Shell 内加载；`api` 走 `/api/t/<id>` |
| `web` | `catalog/<id>/` | `url`、`mode`、`embedAllowed`、`launchPath` | 默认 `/go/:id` 确认后外开；`embed` 白名单内嵌 |
| `download` | `catalog/<id>/` | `platforms[]`（URL、SHA-256、大小、版本、签名） | 详情页选择制品，确认后浏览器直连外部 URL |

同一 `id` 在 `tools/` 与 `catalog/` 中**禁止**重复；目录名必须等于 `id`。

---

## 4. 字段总览

### 4.1 公共字段（三种形态都适用）

| 字段 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `manifestVersion` | 是 | const `1` | 本文版本 |
| `id` | 是 | string | 全局唯一，3–40 字符，kebab-case |
| `version` | 是 | semver | 目录条目版本（非制品版本） |
| `kind` | 是 | enum | `native` / `web` / `download` |
| `name` | 是 | string | 1–40 字符 |
| `description` | 是 | string | 10–200 字符 |
| `category` | 是 | enum | 8 个固定分类 |
| `icon` | 是 | string | Lucide 图标名或 `./assets/icon.*` |
| `author` | 是 | object | 发布者；信任评审对象 |
| `tags` | 否 | array | 1–8 个标签 |
| `preview` | 否 | string | `./assets/*.png|jpg|jpeg|webp` |
| `screenshots` | 否 | array | 1–5 张，详情页画廊 |
| `license` | native 必填 | enum | 代码/内容许可证 |
| `homepage` | 否 | https URL | 项目主页 |
| `repository` | 否 | https URL | 源码或发布仓库 |
| `engines` | 否 | semver range | 兼容的平台版本 |
| `status` | 否 | enum | `stable`（默认）/`beta`/`deprecated` |
| `deprecated` | 条件 | object | `status=deprecated` 时必填 |
| `i18n` | 否 | object | 预留，v1 不消费 |
| `x-*` | 否 | any | 扩展字段，不参与校验 |

### 4.2 `native` 专有字段

| 字段 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `runtime` | 是 | enum | `client` / `wasm` / `api` |
| `entry` | 是 | string | 所有 `native`：`./*.tsx`（UI 组件，必须 `"use client"`） |
| `worker` | `wasm` 必填 | string | `./*.ts`，默认导出任务函数 |
| `server` | `api` 必填 | string | `./*.ts`，默认导出 Handler |
| `permissions` | 否 | array | 最多 8 个，见 5.3 |
| `network` | 条件 | object | `permissions` 含 `network` 时必填 |
| `capabilities` | 否 | array | 最多 10 个 MIME 类型 |
| `budget` | 否 | object | `clientKb` / `assetKb`，仅 `client`/`wasm` 生效 |

### 4.3 `web` 专有字段

| 字段 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `web.url` | 是 | https URL | 工具入口地址；禁止 userinfo/IP/localhost/短链 |
| `web.mode` | 是 | enum | `link`（默认推荐）/ `embed`（需白名单） |

### 4.4 `download` 专有字段

| 字段 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `download.platforms` | 是 | array | 1–12 个制品 |
| `download.platforms[].os` | 是 | enum | `windows` / `macos` / `linux` |
| `download.platforms[].arch` | 是 | enum | `x64` / `arm64` / `universal` |
| `download.platforms[].format` | 是 | enum | `exe` `msi` `dmg` `pkg` `zip` `appimage` `deb` `rpm` |
| `download.platforms[].url` | 是 | https URL | 制品直链；禁止短链/凭据/IP |
| `download.platforms[].sha256` | 是 | 64 hex | 文件哈希 |
| `download.platforms[].sizeBytes` | 是 | integer | 1 KiB–2 GiB |
| `download.platforms[].artifactVersion` | 是 | semver | 制品版本，可与条目版本不同 |
| `download.platforms[].channel` | 否 | enum | `stable`（默认）/ `beta` |
| `download.platforms[].signature` | 否 | object | `type` + 可选 `signer` |
| `download.releaseNotesUrl` | 否 | https URL | 版本说明 |

---

## 5. 字段规范

### 5.1 身份

#### `manifestVersion`（必填）

- 固定为 `1`。破坏性变更才升 `2`；新增 `kind` 属于扩展，不升主版本。
- 出现未知版本 → `MF001`。

#### `id`（必填）

- 正则：`^[a-z0-9]+(?:-[a-z0-9]+)*$`，长度 3–40。
- 全局唯一；创建后**永不变更**（改名 = 新条目 + 旧条目弃用）。
- 目录名必须与 `id` 完全一致；`tools/` 与 `catalog/` 不得重复 → `MF002`/`MF008`。
- 禁止与保留路由冲突（`api`、`go`、`tools`、`categories`、`about`、`submit`、`admin`）。

#### `version`（必填）

- SemVer 2.0.0：`MAJOR.MINOR.PATCH[-prerelease][+build]`。
- 语义：**目录条目版本**。`download` 的安装包版本用 `artifactVersion` 单独表达。
- 修改任何影响运行/启动/下载行为的字段 → 升版本（规则见第 10 节）。
- 非法 → `MF003`；未知字段 → `MF004`；文本含控制字符/首尾空白 → `MF005`。

#### `kind`（必填）

- `native`：仓库内插件，平台托管执行。
- `web`：外部网站，默认外开，白名单可嵌入。
- `download`：桌面程序安装包，平台只展示元数据与完整性信息。
- 缺失/非法 → Schema 拒绝；形态字段混用 → `MF100`。

### 5.2 展示字段

#### `name` / `description`

- `name`：1–40 字符，不含 HTML、换行、控制字符；不得以 `.`/`-` 开头。
- `description`：10–200 字符，纯文本，不含 HTML；说明“做什么、给谁用”，禁止营销空话堆砌。
- 超限/含 HTML → `MF006`/`MF031`。

#### `category`（必填）

固定 8 类，不得新增：

| 值 | 含义 |
|---|---|
| `text` | 文本、编码、格式化、翻译 |
| `media` | 图片、音频、视频 |
| `pdf` | PDF 合并/拆分/转换/OCR |
| `developer` | 开发、调试、格式转换、API |
| `design` | 设计、配色、图形 |
| `productivity` | 效率、文件、办公 |
| `security` | 哈希、加密、隐私 |
| `other` | 无法归入以上 |

非法 → `MF007`。

#### `icon`（必填）

两种写法，二选一：

1. **Lucide 图标名**：`^[a-z0-9]+(?:-[a-z0-9]+)*$`，≤40 字符。
2. **本地资产**：`./assets/icon.(svg|png|webp)`；文件 ≤512 KB，正方形，透明背景优先。

禁止远程 URL、`data:`、emoji。非法 → `MF008`；文件缺失 → `MF020`。

#### `tags`

- 可选；1–8 个；每个 ≤24 字符；`^[a-z0-9]+(?:[ -][a-z0-9]+)*$`。
- 禁止与 `id`/`category` 重复；重复标签 → `MF031`。
- 标签用于搜索与筛选，不参与信任判断。

#### `preview` / `screenshots`

- 路径：`./assets/<name>.(png|jpg|jpeg|webp)`，≤120 字符；文件 ≤2 MB。
- `preview` 一张；`screenshots` 1–5 张；详情页画廊按顺序展示。
- 禁止 `http(s)://` 远程图片、`data:`、SVG 脚本。缺失/越界 → `MF020`。

#### `author`（必填）

```json
{ "name": "示例作者", "url": "https://example.com", "github": "example" }
```

- `name`：1–60 字符，必填。
- `url`：可选，`https://`。
- `github`：可选，合法用户名（1–39，字母数字/连字符）。
- `web`/`download` 的 `author` 即**发布者**；`verified` 评审以它为准。
- 缺失 → `MF032`。

#### `license`

- `native` 必填；`web`/`download` 可选（网站可能只有 ToS）。
- 枚举：`MIT` `Apache-2.0` `GPL-2.0` `GPL-3.0` `AGPL-3.0` `LGPL-3.0` `BSD-2-Clause` `BSD-3-Clause` `MPL-2.0` `ISC` `Unlicense` `CC0-1.0` `CC-BY-4.0` `CC-BY-SA-4.0` `Proprietary` `Other`。
- 非法 → `MF033`；`native` 缺失 → `MF033`。

#### `homepage` / `repository`

- 可选；`https://`，≤300 字符；禁止 `javascript:`/`data:`/凭据/IP。
- `repository` 应当是源码或发布仓库，不是下载直链。
- 非法 → `MF034`。

### 5.3 `native` 专有字段

#### `runtime`（必填）

- `client`：浏览器主线程 React 组件；入口必须 `"use client"`。
- `wasm`：入口仍是 UI 组件；计算下沉到平台托管的 Worker + WASM/JS，`worker` 导出任务函数。
- `api`：入口仍是 UI 组件；服务端逻辑由 `server` 导出 Handler，经 `/api/t/<id>` 代理。
- 非法 → `MF050`。

#### `entry`（必填）

- `./<path>.tsx`，所有 `native` 统一为 React UI 组件，必须含 `"use client"`。
- `wasm` 的计算写在 `worker`，`api` 的服务端逻辑写在 `server`；`entry` 只负责 UI 与调用平台能力。
- 必须位于工具目录内，禁止 `..`、绝对路径、`assets/`、`../` → `MF021`。
- 文件不存在 → `MF020`；缺 `"use client"`、不是 `.tsx` 或路径非法 → `MF051`。

#### `worker`（`wasm` 必填）

- `./<path>.ts`；默认导出 `async (task: WorkerTask) => Promise<WorkerResult>`。
- 必须可结构化克隆；禁止 DOM/React/`window`。
- 缺失/非法 → `MF052`；超时/取消由平台托管。

#### `server`（`api` 必填）

- `./<path>.ts`；默认导出 `async (req: Request, ctx: ToolContext) => Promise<Response>`。
- 只允许 `GET`/`POST`；其他方法 → 405。
- 缺失/非法 → `MF053`。

#### `permissions`

- 可选，最多 8 个，去重；未声明即拒绝相应能力。
- 枚举：

| 权限 | 授予能力 |
|---|---|
| `clipboard-read` | 读取剪贴板文本/图片 |
| `clipboard-write` | 写入剪贴板 |
| `file-read` | 用户选择后读取文件 |
| `file-write` | 触发下载/保存 |
| `notifications` | 系统通知 |
| `camera` | 摄像头 |
| `microphone` | 麦克风 |
| `geolocation` | 地理位置 |
| `storage` | 工具内持久化（IndexedDB/localStorage 封装） |
| `network` | 通过 `/api/t/<id>` 发起服务端请求 |

- 越权/未知 → `MF040`；声明 `network` 但缺 `network.origins` → `MF041`。

#### `network`

```json
{ "origins": ["https://api.example.com"] }
```

- 仅 `api` 有意义；`client`/`wasm` 声明 → `MF042`。
- `origins` 1–5 个，`https://host[:port]`，禁止通配符、IP、`localhost`、路径/查询。
- 运行时出站必须命中；重定向跨域按新域名再次校验。

#### `capabilities`

- 可选，最多 10 个，去重；声明工具可处理/产出的文件类型。
- 枚举：`text/plain` `text/csv` `text/markdown` `application/json` `application/pdf` `image/png` `image/jpeg` `image/webp` `image/svg+xml` `application/zip`。
- 未知 → `MF043`；仅用于展示与 Bridge 校验，不授予文件系统权限。

#### `budget`

```json
{ "clientKb": 150, "assetKb": 10240 }
```

- `clientKb`：1–400，默认 150；入口 chunk gzip 上限。
- `assetKb`：1–20480，默认 10240；工具资产总大小上限。
- 仅 `client`/`wasm` 生效；`api` 声明 → 警告 `W006`。
- 超限 → `MF080`；`clientKb > 400` → `MF081`；`assetKb > 20480` → `MF081`。

### 5.4 `web` 专有字段

#### `web.url`（必填）

- `https://`，1–2048 字符；必须是入口页，不是营销页/下载直链。
- 禁止：`http://`、`javascript:`、`data:`、`file:`、用户信息（`user:pass@`）、IP 字面量、`localhost`、已知短链域名。
- 禁止 `<` `>` 空白与反斜杠；IDN 保留 punycode，确认页原样展示。
- 非法 → `MF101`；短链 → `MF107`。

#### `web.mode`（必填）

- `link`：默认；详情页 CTA → `/go/<id>` 确认页 → 新标签打开。
- `embed`：详情页沙箱 iframe；**必须**命中 `embed-allowlist.json`，否则 `MF102`。
- 没有“自动跳转”“静默打开”模式；禁止 `mode` 缺省。

### 5.5 `download` 专有字段

#### `download.platforms`（必填）

- 1–12 个制品；`os + arch + format` 组合唯一；重复 → `MF110`。
- 至少覆盖一个平台；不强制三大 OS，但缺失会在详情页提示。
- 每个制品字段见下表。

| 字段 | 规则 |
|---|---|
| `os` | `windows` / `macos` / `linux` |
| `arch` | `x64` / `arm64` / `universal` |
| `format` | `exe` `msi` `dmg` `pkg` `zip` `appimage` `deb` `rpm` |
| `url` | `https://` 直链，≤2048；禁止短链/凭据/IP/localhost；GitHub 制品必须用 `/releases/download/<tag>/` 资产直链，禁止 `releases/latest` 与 release 页面；禁止其他页面链接 |
| `sha256` | 64 位小写十六进制；必须与文件一致 |
| `sizeBytes` | 1024–2147483648（1 KiB–2 GiB） |
| `artifactVersion` | SemVer；描述安装包版本 |
| `channel` | `stable`（默认）/ `beta` |
| `signature` | 可选；`type` 枚举 + `signer`（字符串，≤120） |

- 格式与 OS 必须匹配：`exe`/`msi` → Windows；`dmg`/`pkg` → macOS；`appimage`/`deb`/`rpm` → Linux；`zip` 任意。
- 不匹配 → Schema 拒绝（`MF111` 兜底）。
- 缺失 `sha256`/`sizeBytes` → `MF112`；`sha256` 格式错误 → `MF113`。
- `universal` 仅对 macOS 常见；Windows/Linux 使用 → 警告 `W110`。
- 同一工具多版本并存**不允许**；历史版本由发布者站点/仓库维护，清单只列当前推荐制品。
- GitHub Releases 托管时，`artifactVersion` 必须等于 Release tag（可忽略前缀 `v`）；资产由授权协作者上传，二进制不提交到 git。

#### `download.releaseNotesUrl`

- 可选；`https://`，指向版本说明/更新日志；不得是下载直链。

### 5.6 兼容与生命周期

#### `engines`

- 可选；声明兼容的平台版本，例如 `"^1.0.0"`、`"~1.2.0"`、`"1.0.0"`。
- 只描述平台主版本兼容性，不描述浏览器/OS。
- 非法/未知范围 → `MF035`；不兼容当前 `platformVersion` → `MF036`。

#### `status` / `deprecated`

- `status`：`stable`（默认）/`beta`/`deprecated`。
- `deprecated`：`status=deprecated` 时必填：

```json
{ "since": "2026-12-01", "reason": "上游停止维护", "replacement": "new-tool-id" }
```

- `since` ISO 日期；`reason` 8–200 字；`replacement` 可选，必须是存在且未弃用的 `id`。
- 弃用后保留 ≥90 天，页面显示迁移提示；恶意/侵权不受 90 天限制。
- 缺失/非法 → `MF070`；`stable`/`beta` 带 `deprecated` → `MF071`。

### 5.7 国际化（预留）

```json
{ "defaultLocale": "zh-CN", "locales": ["zh-CN", "en-US"] }
```

- v1 不消费；页面仍读取 `name`/`description`。字段合法即接受；未知 locale 警告 `W007`。

### 5.8 扩展字段

- `x-*` 允许任意 JSON，不参与校验、不进入注册表、页面不渲染。
- 禁止用 `x-*` 绕过必填/权限/信任规则；评审可拒绝滥用。
- 禁止在 `x-*` 中放密钥、Token、个人数据。

---

## 6. 规范 JSON Schema（作者清单）

### 6.1 使用方式

- 草案：JSON Schema **Draft 2020-12**；`$id` 为 `https://vibetools-liard.vercel.app/schemas/tool-manifest.schema.json`。
- 作者清单可带 `$schema` 指向该文件；构建器不依赖网络，内置同一份 Schema。
- Schema 只做**结构校验**；路径穿越、URL 策略、信任、重复制品、弃用引用等由第 9 节语义规则补齐。
- 新增 `kind` 必须同时更新 Schema 的 `then` 分支与本文第 4、5、9 节；禁止只改代码不改契约。

### 6.2 Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://vibetools-liard.vercel.app/schemas/tool-manifest.schema.json",
  "title": "VibeTools Tool Manifest",
  "type": "object",
  "additionalProperties": false,
  "patternProperties": {
    "^x-[A-Za-z0-9_-]+$": {}
  },
  "required": [
    "manifestVersion",
    "id",
    "version",
    "kind",
    "name",
    "description",
    "category",
    "icon",
    "author"
  ],
  "properties": {
    "$schema": { "type": "string", "format": "uri-reference" },
    "manifestVersion": { "const": 1 },
    "id": {
      "type": "string",
      "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$",
      "minLength": 3,
      "maxLength": 40
    },
    "version": {
      "type": "string",
      "pattern": "^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$"
    },
    "kind": { "enum": ["native", "web", "download"] },
    "name": {
      "type": "string",
      "minLength": 1,
      "maxLength": 40,
      "pattern": "^\\S(?:.*\\S)?$"
    },
    "description": { "type": "string", "minLength": 10, "maxLength": 200 },
    "category": {
      "enum": [
        "text",
        "media",
        "pdf",
        "developer",
        "design",
        "productivity",
        "security",
        "other"
      ]
    },
    "icon": {
      "oneOf": [
        {
          "type": "string",
          "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$",
          "maxLength": 40
        },
        {
          "type": "string",
          "pattern": "^\\./assets/[A-Za-z0-9._-]+\\.(svg|png|webp)$",
          "maxLength": 120
        }
      ]
    },
    "tags": {
      "type": "array",
      "minItems": 1,
      "maxItems": 8,
      "uniqueItems": true,
      "items": {
        "type": "string",
        "pattern": "^[a-z0-9]+(?:[ -][a-z0-9]+)*$",
        "maxLength": 24
      }
    },
    "preview": {
      "type": "string",
      "pattern": "^\\./assets/[A-Za-z0-9._-]+\\.(png|jpg|jpeg|webp)$",
      "maxLength": 120
    },
    "screenshots": {
      "type": "array",
      "minItems": 1,
      "maxItems": 5,
      "items": {
        "type": "string",
        "pattern": "^\\./assets/[A-Za-z0-9._-]+\\.(png|jpg|jpeg|webp)$",
        "maxLength": 120
      }
    },
    "author": {
      "type": "object",
      "additionalProperties": false,
      "required": ["name"],
      "properties": {
        "name": { "type": "string", "minLength": 1, "maxLength": 60 },
        "url": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://[^\\s]+$",
          "maxLength": 300
        },
        "github": {
          "type": "string",
          "pattern": "^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$"
        }
      }
    },
    "license": {
      "enum": [
        "MIT",
        "Apache-2.0",
        "GPL-2.0",
        "GPL-3.0",
        "AGPL-3.0",
        "LGPL-3.0",
        "BSD-2-Clause",
        "BSD-3-Clause",
        "MPL-2.0",
        "ISC",
        "Unlicense",
        "CC0-1.0",
        "CC-BY-4.0",
        "CC-BY-SA-4.0",
        "Proprietary",
        "Other"
      ]
    },
    "homepage": {
      "type": "string",
      "format": "uri",
      "pattern": "^https://[^\\s]+$",
      "maxLength": 300
    },
    "repository": {
      "type": "string",
      "format": "uri",
      "pattern": "^https://[^\\s]+$",
      "maxLength": 300
    },
    "engines": {
      "type": "string",
      "pattern": "^[~^]?\\d+\\.\\d+(?:\\.\\d+)?$"
    },
    "status": { "enum": ["stable", "beta", "deprecated"] },
    "deprecated": {
      "type": "object",
      "additionalProperties": false,
      "required": ["since", "reason"],
      "properties": {
        "since": { "type": "string", "format": "date" },
        "reason": { "type": "string", "minLength": 8, "maxLength": 200 },
        "replacement": {
          "type": "string",
          "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$",
          "maxLength": 40
        }
      }
    },
    "i18n": {
      "type": "object",
      "additionalProperties": false,
      "required": ["defaultLocale", "locales"],
      "properties": {
        "defaultLocale": { "type": "string", "maxLength": 20 },
        "locales": {
          "type": "array",
          "minItems": 1,
          "maxItems": 20,
          "uniqueItems": true,
          "items": { "type": "string", "maxLength": 20 }
        }
      }
    },
    "runtime": { "enum": ["client", "wasm", "api"] },
    "entry": {
      "type": "string",
      "pattern": "^\\./(?!assets/)[A-Za-z0-9._/-]+\\.tsx$",
      "maxLength": 120
    },
    "worker": {
      "type": "string",
      "pattern": "^\\./(?!assets/)[A-Za-z0-9._/-]+\\.ts$",
      "maxLength": 120
    },
    "server": {
      "type": "string",
      "pattern": "^\\./(?!assets/)[A-Za-z0-9._/-]+\\.ts$",
      "maxLength": 120
    },
    "permissions": {
      "type": "array",
      "maxItems": 8,
      "uniqueItems": true,
      "items": {
        "enum": [
          "clipboard-read",
          "clipboard-write",
          "file-read",
          "file-write",
          "notifications",
          "camera",
          "microphone",
          "geolocation",
          "storage",
          "network"
        ]
      }
    },
    "network": {
      "type": "object",
      "additionalProperties": false,
      "required": ["origins"],
      "properties": {
        "origins": {
          "type": "array",
          "minItems": 1,
          "maxItems": 5,
          "uniqueItems": true,
          "items": {
            "type": "string",
            "format": "uri",
            "pattern": "^https://[^/\\s]+$",
            "maxLength": 200
          }
        }
      }
    },
    "capabilities": {
      "type": "array",
      "maxItems": 10,
      "uniqueItems": true,
      "items": {
        "enum": [
          "text/plain",
          "text/csv",
          "text/markdown",
          "application/json",
          "application/pdf",
          "image/png",
          "image/jpeg",
          "image/webp",
          "image/svg+xml",
          "application/zip"
        ]
      }
    },
    "budget": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "clientKb": { "type": "integer", "minimum": 1, "maximum": 400 },
        "assetKb": { "type": "integer", "minimum": 1, "maximum": 20480 }
      }
    },
    "web": {
      "type": "object",
      "additionalProperties": false,
      "required": ["url", "mode"],
      "properties": {
        "url": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://[^\\s]+$",
          "maxLength": 2048
        },
        "mode": { "enum": ["link", "embed"] }
      }
    },
    "download": {
      "type": "object",
      "additionalProperties": false,
      "required": ["platforms"],
      "properties": {
        "platforms": {
          "type": "array",
          "minItems": 1,
          "maxItems": 12,
          "items": { "$ref": "#/$defs/artifact" }
        },
        "releaseNotesUrl": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://[^\\s]+$",
          "maxLength": 2048
        }
      }
    }
  },
  "allOf": [
    {
      "if": { "properties": { "kind": { "const": "native" } }, "required": ["kind"] },
      "then": {
        "required": ["runtime", "entry", "license"],
        "properties": { "web": false, "download": false }
      }
    },
    {
      "if": { "properties": { "kind": { "const": "web" } }, "required": ["kind"] },
      "then": {
        "required": ["web"],
        "properties": {
          "runtime": false,
          "entry": false,
          "worker": false,
          "server": false,
          "permissions": false,
          "network": false,
          "capabilities": false,
          "budget": false,
          "download": false
        }
      }
    },
    {
      "if": { "properties": { "kind": { "const": "download" } }, "required": ["kind"] },
      "then": {
        "required": ["download"],
        "properties": {
          "runtime": false,
          "entry": false,
          "worker": false,
          "server": false,
          "permissions": false,
          "network": false,
          "capabilities": false,
          "budget": false,
          "web": false
        }
      }
    },
    {
      "if": { "properties": { "runtime": { "const": "client" } }, "required": ["runtime"] },
      "then": { "properties": { "worker": false, "server": false } }
    },
    {
      "if": { "properties": { "runtime": { "const": "wasm" } }, "required": ["runtime"] },
      "then": { "required": ["worker"], "properties": { "server": false } }
    },
    {
      "if": { "properties": { "runtime": { "const": "api" } }, "required": ["runtime"] },
      "then": { "required": ["server"], "properties": { "worker": false } }
    },
    {
      "if": { "properties": { "status": { "const": "deprecated" } }, "required": ["status"] },
      "then": { "required": ["deprecated"] }
    },
    {
      "if": { "properties": { "status": { "enum": ["stable", "beta"] } }, "required": ["status"] },
      "then": { "properties": { "deprecated": false } }
    },
    {
      "if": {
        "properties": { "permissions": { "contains": { "const": "network" } } },
        "required": ["permissions"]
      },
      "then": { "required": ["network"] }
    },
    {
      "if": { "required": ["network"] },
      "then": {
        "required": ["permissions"],
        "properties": { "permissions": { "contains": { "const": "network" } } }
      }
    }
  ],
  "$defs": {
    "artifact": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "os",
        "arch",
        "format",
        "url",
        "sha256",
        "sizeBytes",
        "artifactVersion"
      ],
      "properties": {
        "os": { "enum": ["windows", "macos", "linux"] },
        "arch": { "enum": ["x64", "arm64", "universal"] },
        "format": { "enum": ["exe", "msi", "dmg", "pkg", "zip", "appimage", "deb", "rpm"] },
        "url": {
          "type": "string",
          "format": "uri",
          "pattern": "^https://[^\\s]+$",
          "maxLength": 2048
        },
        "sha256": { "type": "string", "pattern": "^[a-f0-9]{64}$" },
        "sizeBytes": { "type": "integer", "minimum": 1024, "maximum": 2147483648 },
        "artifactVersion": {
          "type": "string",
          "pattern": "^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$"
        },
        "channel": { "enum": ["stable", "beta"], "default": "stable" },
        "signature": {
          "type": "object",
          "additionalProperties": false,
          "required": ["type"],
          "properties": {
            "type": { "enum": ["authenticode", "apple-notarized", "gpg", "minisign"] },
            "signer": { "type": "string", "maxLength": 120 }
          }
        }
      },
      "allOf": [
        {
          "if": { "properties": { "format": { "enum": ["exe", "msi"] } } },
          "then": { "properties": { "os": { "const": "windows" } } }
        },
        {
          "if": { "properties": { "format": { "enum": ["dmg", "pkg"] } } },
          "then": { "properties": { "os": { "const": "macos" } } }
        },
        {
          "if": { "properties": { "format": { "enum": ["appimage", "deb", "rpm"] } } },
          "then": { "properties": { "os": { "const": "linux" } } }
        }
      ]
    }
  }
}
```

---

## 7. 平台注册表与策展数据

### 7.1 注册表定位

`tools.manifest.json` 是**生成的只读目录**，不是作者写的文件。它只包含运行期需要、且可离线复现的字段：

- 三种形态的统一身份与展示；
- 平台计算出的 `route`、`apiBase`、`launchPath`、`embedAllowed`；
- 策展合并后的 `trust` 与 `featured`；
- `native` 运行参数、`web` 启动信息、`download` 制品清单；
- 每个条目的 `sourceHash` 与全局 `inputDigest`。

**禁止**写入：时间戳、构建号、请求/下载计数、外链可达性、远程文件大小探测结果、随机值。

`schemaVersion` 从 `1` 升到 `2`：结构从「单一 native 列表」变为「kind 分支 + trust + 制品」。0.1.0 未发布，不做兼容层。

### 7.2 注册表 Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://vibetools-liard.vercel.app/schemas/tools-registry.schema.json",
  "title": "VibeTools Registry",
  "type": "object",
  "additionalProperties": false,
  "required": ["schemaVersion", "generatedBy", "platformVersion", "inputDigest", "tools"],
  "properties": {
    "$schema": { "type": "string", "format": "uri-reference" },
    "schemaVersion": { "const": 2 },
    "generatedBy": { "const": "scripts/generate-registry.mjs" },
    "platformVersion": {
      "type": "string",
      "pattern": "^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$"
    },
    "inputDigest": { "type": "string", "pattern": "^[a-f0-9]{64}$" },
    "tools": { "type": "array", "items": { "$ref": "#/$defs/tool" } }
  },
  "$defs": {
    "tool": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "id",
        "version",
        "kind",
        "name",
        "description",
        "category",
        "icon",
        "author",
        "route",
        "trust",
        "featured",
        "sourceHash"
      ],
      "properties": {
        "id": { "type": "string" },
        "version": { "type": "string" },
        "kind": { "enum": ["native", "web", "download"] },
        "name": { "type": "string" },
        "description": { "type": "string" },
        "category": { "type": "string" },
        "icon": {
          "type": "object",
          "additionalProperties": false,
          "required": ["type"],
          "properties": {
            "type": { "enum": ["lucide", "url"] },
            "name": { "type": "string" },
            "url": { "type": "string" }
          },
          "allOf": [
            {
              "if": { "properties": { "type": { "const": "lucide" } }, "required": ["type"] },
              "then": { "required": ["name"], "properties": { "url": false } }
            },
            {
              "if": { "properties": { "type": { "const": "url" } }, "required": ["type"] },
              "then": { "required": ["url"], "properties": { "name": false } }
            }
          ]
        },
        "tags": { "type": "array", "items": { "type": "string" } },
        "preview": { "type": "string" },
        "screenshots": { "type": "array", "items": { "type": "string" } },
        "author": {
          "type": "object",
          "additionalProperties": false,
          "required": ["name"],
          "properties": {
            "name": { "type": "string" },
            "url": { "type": "string" },
            "github": { "type": "string" }
          }
        },
        "license": { "type": "string" },
        "homepage": { "type": "string" },
        "repository": { "type": "string" },
        "engines": { "type": "string" },
        "status": { "enum": ["stable", "beta", "deprecated"] },
        "deprecated": { "type": "object" },
        "route": { "type": "string", "pattern": "^/tools/[a-z0-9-]+$" },
        "trust": {
          "type": "object",
          "additionalProperties": false,
          "required": ["level"],
          "properties": {
            "level": { "enum": ["official", "verified", "community"] },
            "reviewedAt": { "type": "string", "format": "date" },
            "reviewer": { "type": "string", "maxLength": 40 }
          },
          "allOf": [
            {
              "if": {
                "properties": { "level": { "enum": ["official", "verified"] } },
                "required": ["level"]
              },
              "then": { "required": ["reviewedAt", "reviewer"] }
            }
          ]
        },
        "featured": { "type": "boolean" },
        "sourceHash": { "type": "string", "pattern": "^[a-f0-9]{64}$" },
        "sourcePath": { "type": "string" },
        "native": { "$ref": "#/$defs/native" },
        "web": { "$ref": "#/$defs/web" },
        "download": { "$ref": "#/$defs/download" }
      },
      "allOf": [
        {
          "if": { "properties": { "kind": { "const": "native" } }, "required": ["kind"] },
          "then": { "required": ["native"], "properties": { "web": false, "download": false } }
        },
        {
          "if": { "properties": { "kind": { "const": "web" } }, "required": ["kind"] },
          "then": { "required": ["web"], "properties": { "native": false, "download": false } }
        },
        {
          "if": { "properties": { "kind": { "const": "download" } }, "required": ["kind"] },
          "then": { "required": ["download"], "properties": { "native": false, "web": false } }
        }
      ]
    },
    "native": {
      "type": "object",
      "additionalProperties": false,
      "required": ["runtime", "entry", "permissions", "capabilities"],
      "properties": {
        "runtime": { "enum": ["client", "wasm", "api"] },
        "entry": { "type": "string" },
        "worker": { "type": "string" },
        "server": { "type": "string" },
        "apiBase": { "type": "string", "pattern": "^/api/t/[a-z0-9-]+$" },
        "permissions": { "type": "array", "items": { "type": "string" } },
        "capabilities": { "type": "array", "items": { "type": "string" } },
        "budget": {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "clientKb": { "type": "integer" },
            "assetKb": { "type": "integer" }
          }
        },
        "network": {
          "type": "object",
          "additionalProperties": false,
          "required": ["origins"],
          "properties": { "origins": { "type": "array", "items": { "type": "string" } } }
        }
      },
      "allOf": [
        {
          "if": { "properties": { "runtime": { "const": "api" } }, "required": ["runtime"] },
          "then": { "required": ["apiBase"], "properties": { "budget": false } }
        },
        {
          "if": {
            "properties": { "runtime": { "enum": ["client", "wasm"] } },
            "required": ["runtime"]
          },
          "then": { "properties": { "apiBase": false } }
        }
      ]
    },
    "web": {
      "type": "object",
      "additionalProperties": false,
      "required": ["url", "mode", "embedAllowed", "launchPath"],
      "properties": {
        "url": { "type": "string" },
        "mode": { "enum": ["link", "embed"] },
        "embedAllowed": { "type": "boolean" },
        "launchPath": { "type": "string", "pattern": "^/go/[a-z0-9-]+$" }
      },
      "allOf": [
        {
          "if": { "properties": { "mode": { "const": "embed" } }, "required": ["mode"] },
          "then": { "properties": { "embedAllowed": { "const": true } } }
        }
      ]
    },
    "download": {
      "type": "object",
      "additionalProperties": false,
      "required": ["platforms"],
      "properties": {
        "releaseNotesUrl": { "type": "string" },
        "platforms": { "type": "array", "items": { "$ref": "#/$defs/artifact" } }
      }
    },
    "artifact": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "os",
        "arch",
        "format",
        "url",
        "sha256",
        "sizeBytes",
        "artifactVersion"
      ],
      "properties": {
        "os": { "enum": ["windows", "macos", "linux"] },
        "arch": { "enum": ["x64", "arm64", "universal"] },
        "format": { "enum": ["exe", "msi", "dmg", "pkg", "zip", "appimage", "deb", "rpm"] },
        "url": { "type": "string" },
        "sha256": { "type": "string", "pattern": "^[a-f0-9]{64}$" },
        "sizeBytes": { "type": "integer", "minimum": 1024, "maximum": 2147483648 },
        "artifactVersion": { "type": "string" },
        "channel": { "enum": ["stable", "beta"] },
        "signature": {
          "type": "object",
          "additionalProperties": false,
          "required": ["type"],
          "properties": {
            "type": { "enum": ["authenticode", "apple-notarized", "gpg", "minisign"] },
            "signer": { "type": "string", "maxLength": 120 }
          }
        }
      }
    }
  }
}
```

> 注册表里的 URL（`web.url`、`download.*.url`）不再重复声明 `https` 约束，因为生成器只接受已通过作者清单 Schema 的值；但生成器仍须做第 9 节的语义检查，不能信任上游。

### 7.3 策展数据

#### `catalog/curation/trust.json`

```json
{
  "schemaVersion": 1,
  "tools": {
    "hello-world": {
      "level": "official",
      "reviewedAt": "2026-12-12",
      "reviewer": "vibetools-core",
      "note": "核心团队维护"
    },
    "excalidraw": {
      "level": "verified",
      "reviewedAt": "2026-12-12",
      "reviewer": "curator-a",
      "note": "域名与发布主体已核验"
    }
  }
}
```

规则：

- 键必须是已存在的工具 `id`；引用不存在的 id → `MF120`。
- `level` 只能 `official` / `verified` / `community`；作者清单写 `trust` → Schema 拒绝（`MF004`）。
- `official` / `verified` 必须有 `reviewedAt`（日期）与 `reviewer`（1–40 字符）；`community` 可省略。
- 未列出的工具默认 `community`；`trust.json` 可以显式写 `community` 以记录降级理由。
- 信任变更只改这个文件，不改作者清单；生成器合并进注册表。
- 策展文件由维护者通过 `CODEOWNERS` 独占；GitHub write 权限只代表可提交，不代表可授予 `official`/`verified`。

#### `catalog/curation/featured.json`

```json
{ "ids": ["hello-world", "excalidraw"] }
```

- 最多 12 个；必须是已存在且未弃用的 `id`；重复 → `MF121`。

#### `catalog/curation/embed-allowlist.json`

```json
{
  "hosts": [
    {
      "host": "excalidraw.com",
      "sameOrigin": false,
      "note": "允许沙箱嵌入；不共享登录态"
    }
  ]
}
```

- `host` 为精确域名，不支持通配符；`www.example.com` 与 `example.com` 视为不同主机，需要分别列出。
- `sameOrigin` 决定 iframe 的 `sandbox` 是否包含 `allow-same-origin`；默认 `false`。
- `web.mode=embed` 的 `web.url` 主机必须命中此文件，否则 `MF102`；未命中时注册表 `embedAllowed=false`，构建失败而不是静默降级。
- 只接受 `https` 站点；`http`、IP、`localhost` 不允许。

### 7.4 生成规则

1. 扫描 `tools/*/manifest.json`（`kind` 必须 `native`）与 `catalog/*/manifest.json`（`kind` 必须 `web` 或 `download`）；目录名必须等于 `id`。
2. 逐个跑 Schema + 语义校验；任何失败即终止，不产出部分注册表。
3. 合并策展：`trust` 默认 `community`，`featured` 默认 `false`；`web.embedAllowed` 由 allowlist 精确匹配；`web.launchPath` 固定 `/go/<id>`；`native.apiBase` 仅 `runtime=api` 时固定 `/api/t/<id>`；`native.budget` 仅 `client`/`wasm` 输出。
4. 归一化展示资产：`icon`/`preview`/`screenshots` 复制到 `public/generated/tools/<id>/`，注册表写公开 URL；Lucide 图标保留 `{ "type": "lucide", "name": "..." }`。
5. 计算 `sourceHash`：
   - `native`：工具目录内除 `node_modules`、`.DS_Store` 外的所有文件（清单、代码、资产）；
   - `web`/`download`：清单 + `assets/**`（远程制品不参与；其哈希在 `sha256`）。
   - 规范：相对路径升序；每个文件 `path + "\0" + size + "\0" + sha256(content)`；再对拼接结果取 SHA-256。
6. 计算 `inputDigest`：对所有条目取 `{ id, version, kind, sourceHash, trustLevel }`，按 `id` 升序 JSON 规范序列化后 SHA-256。
7. 按 `id` 升序输出；LF 换行；两空格缩进；不写时间戳。
8. 写入 `tools.manifest.json`、`src/generated/registry.ts`、`src/generated/search-index.json`、`src/generated/tool-loaders.tsx`、`src/generated/tool-handlers.ts`；复制资产。
9. `gen:check` 重新生成并 `git diff --exit-code`；任何漂移阻断合并。

### 7.5 注册表示例

```json
{
  "$schema": "https://vibetools-liard.vercel.app/schemas/tools-registry.schema.json",
  "schemaVersion": 2,
  "generatedBy": "scripts/generate-registry.mjs",
  "platformVersion": "1.0.0",
  "inputDigest": "9f2c1e7a5b3d4c6e8f0a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcd",
  "tools": [
    {
      "id": "hello-world",
      "version": "1.0.0",
      "kind": "native",
      "name": "Hello World",
      "description": "最小客户端工具示例，用于验证清单、注册表与 ToolHost 链路。",
      "category": "developer",
      "icon": { "type": "lucide", "name": "text-cursor-input" },
      "author": { "name": "VibeTools Core", "github": "vibetools" },
      "license": "MIT",
      "status": "stable",
      "route": "/tools/hello-world",
      "trust": {
        "level": "official",
        "reviewedAt": "2026-12-12",
        "reviewer": "vibetools-core"
      },
      "featured": true,
      "sourceHash": "a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0a1b2c3d4e5f6071a",
      "native": {
        "runtime": "client",
        "entry": "./src/HelloTool.tsx",
        "permissions": [],
        "capabilities": ["text/plain"],
        "budget": { "clientKb": 150, "assetKb": 10240 }
      }
    },
    {
      "id": "excalidraw",
      "version": "1.0.0",
      "kind": "web",
      "name": "Excalidraw",
      "description": "手绘风格白板，适合快速画架构图、流程图与草图。",
      "category": "design",
      "icon": {
        "type": "url",
        "url": "/generated/tools/excalidraw/icon.png"
      },
      "author": { "name": "Excalidraw", "url": "https://excalidraw.com" },
      "license": "MIT",
      "status": "stable",
      "route": "/tools/excalidraw",
      "trust": {
        "level": "verified",
        "reviewedAt": "2026-12-12",
        "reviewer": "curator-a"
      },
      "featured": false,
      "sourceHash": "b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0a1b2c3d4e5f607182b",
      "web": {
        "url": "https://excalidraw.com",
        "mode": "link",
        "embedAllowed": false,
        "launchPath": "/go/excalidraw"
      }
    },
    {
      "id": "pdf-squeezer",
      "version": "1.0.0",
      "kind": "download",
      "name": "PDF Squeezer",
      "description": "跨平台 PDF 压缩桌面工具，支持批量处理与体积对比。",
      "category": "pdf",
      "icon": {
        "type": "url",
        "url": "/generated/tools/pdf-squeezer/icon.png"
      },
      "author": { "name": "PDF Squeezer Team", "url": "https://example.com" },
      "license": "Proprietary",
      "status": "stable",
      "route": "/tools/pdf-squeezer",
      "trust": {
        "level": "community",
        "reviewedAt": "2026-12-12",
        "reviewer": "curator-b"
      },
      "featured": false,
      "sourceHash": "c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0a1b2c3d4e5f60718293c",
      "download": {
        "platforms": [
          {
            "os": "windows",
            "arch": "x64",
            "format": "exe",
            "url": "https://downloads.example.com/pdf-squeezer/1.0.0/PDFSqueezer-1.0.0-x64.exe",
            "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
            "sizeBytes": 10485760,
            "artifactVersion": "1.0.0",
            "channel": "stable"
          },
          {
            "os": "macos",
            "arch": "arm64",
            "format": "dmg",
            "url": "https://downloads.example.com/pdf-squeezer/1.0.0/PDFSqueezer-1.0.0-arm64.dmg",
            "sha256": "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789",
            "sizeBytes": 12582912,
            "artifactVersion": "1.0.0",
            "channel": "stable",
            "signature": {
              "type": "apple-notarized",
              "signer": "PDF Squeezer Team"
            }
          }
        ]
      }
    }
  ]
}
```

> 示例中的 `sourceHash`、`inputDigest`、`sha256` 为格式占位，不是真实哈希；实际值由生成器计算。

---

## 8. 加载、启动与渲染

### 8.1 路由与页面

| 路由 | 作用 | 数据来源 | 备注 |
|---|---|---|---|
| `/` | 首页：精选、分类、搜索入口 | 注册表 | 静态生成 |
| `/tools` | 目录列表 + 筛选（q/kind/category/tag/sort，同步 URL） | 注册表 + 搜索索引 | 静态生成 |
| `/tools/[id]` | 详情页；`native` 直接渲染，`web`/`download` 展示启动/下载区 | 注册表 | `generateStaticParams` + `dynamicParams=false` |
| `/go/[id]` | `web` 外链确认页 | 注册表 | 只接受 `kind=web`；其余 404 |
| `/standards` | 收录与信任标准（三级信任、审查、下载/嵌入政策） | 静态内容 | 静态生成；头部/页脚入口 |
| `/sitemap.xml` | 站点地图 | 注册表 | 构建期生成；包含全部工具路由 |
| `/robots.txt` | 抓取规则 | 静态 | 构建期生成；声明 sitemap |
| `/categories` | 分类索引 | 注册表 | 静态生成；8 个固定分类 |
| `/categories/[slug]` | 分类页 | 注册表 | 8 个固定分类；非法 slug 404 |
| `/api/t/[id]` | `native` `api` 代理 | 生成的 handler map | 只接受 `kind=native` 且 `runtime=api` |

通用详情页结构（按顺序）：

1. 图标、名称、`kind` 徽标、`trust` 徽标、版本、分类、标签。
2. 一句话描述 + 截图/预览画廊。
3. 主操作区：`native` 工具宿主；`web` 启动按钮 / iframe；`download` 平台选择与下载按钮。
4. 元信息：发布者、许可证、主页/仓库、更新时间（来自 `version` 与 `reviewedAt`，不写构建时间）。
5. 权限/风险说明：`native` 权限清单；`web` 外链提示；`download` 校验和、签名、信任等级与风险提示。
6. 「举报」入口。

### 8.2 `native` 加载与契约

#### 8.2.1 ToolHost 加载

```tsx
// src/adapters/native/ToolHost.tsx（示意）
import { getToolEntry } from "@/generated/tool-loaders";

export function ToolHost({ id, input }: { id: string; input?: HandoffPayload }) {
  const Loader = getToolEntry(id);
  if (!Loader) return <ToolMissing id={id} />;
  return (
    <ToolBoundary id={id}>
      <Suspense fallback={<ToolSkeleton />}>
        <Loader input={input} />
      </Suspense>
    </ToolBoundary>
  );
}
```

生成器为每个 `native` 工具产出 `next/dynamic` loader；`entry` 必须是 `"use client"` 模块。`wasm`/`api` 工具的 `entry` 仍是 UI 组件，计算分别下沉到 `worker` / `server`。

#### 8.2.2 `ToolProps`

```ts
export interface HandoffPayload {
  version: 1;
  fromToolId: string;
  mime: string;              // 提示用途，不授予文件权限
  data: string | ArrayBuffer;
  createdAt: string;         // ISO 8601
}

export interface ToolError {
  code: string;
  message: string;
  retryable?: boolean;
}

export interface ToolProps {
  tool: {
    id: string;
    version: string;
    name: string;
    runtime: "client" | "wasm" | "api";
  };
  input?: HandoffPayload;
  onResult?: (payload: HandoffPayload) => void;
  onError?: (error: ToolError) => void;
}
```

- `input` 来自 Bridge（`?from=...&handoffId=...`），可能为空。
- `onResult` 用于把结果交回 Bridge；禁止把用户输入写进 URL。
- 工具不得读取 `window.location` 自行解析参数；统一用平台注入的 `input`。
- `HandoffPayload`/`ToolError` 的完整序列化与校验规则见 `docs/04-Data-Contract.md`（Phase 2 冻结）。

#### 8.2.3 `WorkerTask`

```ts
export interface WorkerTask {
  input: ArrayBuffer | string;
  options?: Record<string, unknown>;
  signal: AbortSignal;
}

export interface WorkerResult {
  output: ArrayBuffer | string;
  meta?: Record<string, string | number | boolean>;
}
```

- `worker` 默认导出 `async (task: WorkerTask) => Promise<WorkerResult>`。
- 只允许结构化克隆的数据；禁止 DOM、React、`window`、`document`。
- 平台负责创建、超时、取消与终止 Worker；工具不得自行 `new Worker`。
- 超时默认 30 秒，上限 120 秒；取消时 `signal.aborted=true`，工具应尽快返回。
- 生成器为每个带 `worker` 的 native 工具生成 `src/generated/tool-worker-loaders.ts`（`id → 懒加载 worker 模块`）；工具 UI 通过平台提供的 `runWorkerTask(toolId, input, options?, { timeoutMs, signal })` 调用，不直接创建 Worker。

#### 8.2.4 `ToolHandler`（`api`）

```ts
export interface ToolContext {
  toolId: string;
  env: Readonly<Record<string, string>>;
  fetch: (input: string | URL, init?: RequestInit) => Promise<Response>;
  signal: AbortSignal;
}

export type ToolHandler = (req: Request, ctx: ToolContext) => Promise<Response>;
```

- `server` 默认导出 `ToolHandler`；不是函数 → 500（`MF053` 在构建期已拦截，运行期兜底）。
- 只允许 `GET`/`POST`；其他方法返回 405 + `Allow`。
- `ctx.fetch` 只允许命中 `network.origins`；重定向跨域按新域名再次校验；禁止内网/元数据地址。
- 密钥只通过 `TOOL_<ID>_*` 环境变量注入；不得返回给客户端，不得写日志。
- 响应必须 `Cache-Control: no-store`；平台统一包裹错误 JSON。

#### 8.2.5 运行期错误

| 错误码 | 触发 |
|---|---|
| `TOOL_LOAD_FAILED` | 入口 chunk 加载失败 |
| `TOOL_RENDER_ERROR` | 组件渲染抛错（ErrorBoundary） |
| `PERMISSION_DENIED` | 未声明权限却调用宿主能力 |
| `WORKER_TIMEOUT` / `WORKER_ABORTED` | 超时/取消 |
| `HANDLER_METHOD_NOT_ALLOWED` | 非 GET/POST |
| `HANDLER_ORIGIN_DENIED` | 出站域名未命中白名单 |
| `HANDLER_TIMEOUT` | 服务端超时 |
| `TOOL_UNKNOWN` | 兜底 |

错误只记录错误码、`toolId`、耗时；禁止记录用户输入/输出。

### 8.3 `web` 启动与嵌入

#### 8.3.1 `link`（默认）

```text
详情页「打开网站」→ /go/<id> → 展示域名/完整 URL/信任等级/风险提示
→ 用户点击「继续访问」→ 新标签打开 web.url
```

- `/go/<id>` 是真实页面，不是 302；不自动跳转。
- 页面标题与文案明确「即将离开 VibeTools」；展示目标域名（punycode 原样）。
- 链接：`target="_blank" rel="noopener noreferrer"`；禁止 `window.opener`。
- 记录 `external_exit`（仅 id、域名、信任等级，不含用户身份）。
- 未确认不加载目标站资源（不预取、不 prefetch、不 DNS 预解析）。

#### 8.3.2 `embed`（白名单）

- 仅当注册表 `web.embedAllowed=true` 时渲染 iframe；否则构建已失败。
- iframe 属性：

```html
<iframe
  src="{web.url}"
  title="{name}"
  sandbox="allow-scripts allow-forms allow-popups allow-downloads"
  referrerpolicy="no-referrer"
  loading="lazy"
></iframe>
```

- 若 allowlist `sameOrigin=true`，才追加 `allow-same-origin`；默认不加。
- 页面 CSP：`frame-src` 精确包含目标主机；`frame-ancestors 'none'` 保持平台自身不可被嵌。
- 始终展示「在新标签打开」；iframe `onError`/超时 8 秒未加载 → 显示兜底卡片，记录 `embed_blocked`。
- 不向 iframe 注入脚本、不传 token、不代登录；v1 不做 `postMessage` 桥。
- 禁止在 iframe 上方覆盖诱导点击层；禁止隐藏目标域名。

### 8.4 `download` 展示与选择

#### 8.4.1 平台识别

| UA 线索 | 推荐 |
|---|---|
| `Windows` | `os=windows`，`arch=x64`（除非 UA 明确 ARM64） |
| `Macintosh` / `Mac OS X` | `os=macos`，Apple Silicon 优先 `arm64`，否则 `x64` |
| `Linux` / `X11` | `os=linux`，`arch=x64` |
| 无法识别 | 不预选，展示全部平台 |

识别只是**推荐**，用户可手动切换；不得根据 UA 隐藏其他平台。

#### 8.4.2 下载确认弹窗

弹窗必须展示：

- 工具名、`version`、`artifactVersion`、`channel`；
- 平台/架构/格式、文件大小（人类可读 + 字节数）；
- 完整目标域名与文件名；
- `sha256`（可复制）；
- 签名状态（无签名时明确写「未提供签名」）；
- 信任等级与风险提示（`community` 必须显示「未验证，请自行判断」）；
- 「取消」与「继续下载」两个按钮；默认焦点在「取消」。

确认后使用普通 `window.open`/`<a>` 直达外部 URL；**禁止**：

- 自动开始下载、预取、`fetch` 拉流、Service Worker 代理；
- 用 `<a download>` 隐藏文件名/域名；
- 拼接用户输入生成 URL；
- 对 `community` 制品隐藏警告。

### 8.5 SEO 与结构化数据

| 形态 | schema.org 类型 | 关键字段 |
|---|---|---|
| `native` | `SoftwareApplication` | `name`、`description`、`applicationCategory`、`operatingSystem: "Web"`、`offers`（免费） |
| `web` | `WebApplication` | `name`、`description`、`url`、`applicationCategory`、`offers` |
| `download` | `SoftwareApplication` | `name`、`description`、`applicationCategory`、`operatingSystem`（按制品汇总）、`softwareVersion`、`downloadUrl`（仅推荐制品）、`fileSize` |

- 每个工具页 `canonical` 指向 `/tools/<id>`；`/go/<id>` 不索引（`noindex`）。
- `sitemap.xml` 由构建期生成，包含首页、`/standards` 与全部 `tool.route`；`robots.txt` 声明 sitemap 地址。
- 工具页输出 JSON-LD：`native`/`download` 用 `SoftwareApplication`，`web` 用 `WebApplication`；`download` 可带 `softwareVersion`。
- `download` 的 `downloadUrl` 只放一个推荐制品；其余平台在页面内展示，避免结构化数据歧义。
- OG 图由生成器产出：图标 + 名称 + 分类 + 信任徽标；不动态渲染用户输入。

### 8.6 信任、权限与风险展示

- 信任徽标：`official`「官方」、`verified`「已验证」、`community`「社区（未验证）」。
- `native`：展示权限清单与「数据在本地/服务端处理」说明；`api` 必须写明数据会离开浏览器。
- `web`：展示「外部网站，VibeTools 不控制其内容」；`embed` 额外展示「沙箱嵌入」。
- `download`：展示「平台不托管、不执行该程序」；`community` 展示强警告；签名缺失明确标注。
- 举报入口对三种形态都可用；恶意样本举报优先处理。

---

## 9. 语义校验规则

Schema 管结构，本节管**跨字段、文件系统、策略与引用**。错误码稳定；新增规则只能追加，不复用。

### 9.1 错误（构建失败）

| 错误码 | 规则 |
|---|---|
| `MF001` | `manifestVersion` 必须为 `1` |
| `MF002` | `id` 不匹配 `^[a-z0-9]+(?:-[a-z0-9]+)*$`，或长度不在 3–40 |
| `MF003` | `version` 不是合法 SemVer |
| `MF004` | 出现未知字段，或出现平台保留字段（`trust`/`featured`/`embedAllowed`/`apiBase`/`route`/`launchPath`） |
| `MF005` | 文本含控制字符（`\u0000-\u001F`）或首尾空白 |
| `MF006` | `name`/`description` 含 HTML 标签或换行 |
| `MF007` | `category` 不在 8 类枚举 |
| `MF008` | `icon` 既不是合法 Lucide 名，也不是合法本地资产路径 |
| `MF020` | `entry`/`worker`/`server`/`icon`/`preview`/`screenshots` 指向的文件不存在 |
| `MF021` | 路径包含 `..`、绝对路径、盘符、反斜杠，或逃出工具目录 |
| `MF031` | `tags` 数量/长度/字符不合法，或标签重复 |
| `MF032` | `author.name` 缺失/为空，或 `author.url` 非 https |
| `MF033` | `license` 非法；`native` 缺 `license` |
| `MF034` | `homepage`/`repository` 非 https、含凭据/IP/短链 |
| `MF035` | `engines` 不是合法 semver range |
| `MF036` | `engines` 与当前 `platformVersion` 不兼容 |
| `MF040` | `permissions` 含未知权限、超过 8 个或重复 |
| `MF041` | 声明 `network` 权限但缺 `network.origins`，或 `network` 存在但未声明 `network` 权限 |
| `MF042` | `client`/`wasm` 声明 `network` 或 `network.origins`（仅 `api` 允许） |
| `MF043` | `capabilities` 含未知 MIME、超过 10 个或重复 |
| `MF050` | `runtime` 非法或与 `kind` 不匹配 |
| `MF051` | `entry` 不是 `.tsx`、缺少 `"use client"`，或路径非法 |
| `MF052` | `wasm` 缺 `worker`，或 `worker` 不是 `.ts`/路径非法 |
| `MF053` | `api` 缺 `server`，或 `server` 不是 `.ts`/路径非法 |
| `MF070` | `status=deprecated` 但缺 `deprecated`，或字段非法 |
| `MF071` | `status=stable|beta` 却带 `deprecated` |
| `MF080` | 构建产物超过 `budget.clientKb`/`budget.assetKb` |
| `MF081` | `clientKb>400` 或 `assetKb>20480` |
| `MF100` | `kind` 与形态字段混用（如 `web` 带 `runtime`、`native` 带 `web`） |
| `MF101` | `web.url` 非 https、含用户信息/IP/localhost/空白/反斜杠，或长度超限 |
| `MF102` | `web.mode=embed` 但主机未命中 `embed-allowlist.json` |
| `MF107` | `web.url`/`download.*.url` 命中已知短链域名 |
| `MF110` | `download.platforms` 的 `os+arch+format` 重复 |
| `MF111` | `format` 与 `os` 不匹配（如 `dmg` + `windows`） |
| `MF112` | `download.platforms` 缺 `sha256`/`sizeBytes` |
| `MF113` | `sha256` 不是 64 位小写十六进制 |
| `MF114` | `download` 的 GitHub URL 不是 `/releases/download/<tag>/` 资产直链（含 `latest` 或 `releases/tag/` 页面） |
| `MF120` | `trust.json` 引用了不存在的 `id`，或等级/字段非法 |
| `MF121` | `featured.json` 引用不存在/已弃用的 `id`，或超过 12 个 |
| `MF130` | 同一 `id` 同时出现在 `tools/` 与 `catalog/`，或重复目录 |
| `MF131` | 目录名与 `id` 不一致 |
| `MF132` | 同一 `id` 的 `version` 回退，或版本被复用 |

### 9.2 警告（不阻断，但进入 PR 检查）

| 警告码 | 规则 |
|---|---|
| `W001` | `web`/`download` 未提供 `screenshots` |
| `W002` | 未提供 `preview` |
| `W006` | `api` 声明 `budget`（不生效） |
| `W007` | `i18n.locales` 含未知 locale |
| `W110` | `arch=universal` 但 `os` 不是 `macos` |
| `W120` | `download` 的 `community` 制品无 `signature` |
| `W121` | `homepage` 与 `web.url` 主域名不一致 |
| `W130` | `download` 未覆盖三大 OS（提示用户可能找不到对应版本） |
| `W131` | `download` 的 `url` 看似页面而非文件直链 |
| `W140` | `web.url` 与 `repository`/`homepage` 均无关联，来源存疑 |

### 9.3 校验顺序

1. JSON 可解析（UTF-8，无 BOM）。
2. Schema（第 6 节）。
3. 文件系统（MF020/MF021）。
4. 形态与运行时条件（MF050–MF053/MF100）。
5. URL/短链/白名单（MF101/MF102/MF107）。
6. 制品（MF110–MF114）。
7. 跨条目唯一性与版本（MF130–MF132）。
8. 策展引用（MF120/MF121）。
9. 预算（构建后 MF080/MF081）。

任何一步失败即终止；错误信息必须包含 `id`、文件相对路径、字段路径、错误码，便于作者修复。

---

## 10. 版本与兼容

### 10.1 三层版本

| 版本 | 归属 | 规则 |
|---|---|---|
| `manifestVersion` | 契约 | 破坏性变更才升；新增 `kind` 属于扩展，不升 |
| `schemaVersion`（注册表） | 生成物 | 结构变化升；本次为 `2` |
| `version`（工具） | 每个条目 | SemVer；同一 `id` 只能单调递增 |
| `artifactVersion` | 每个下载制品 | SemVer；可与条目版本不同 |

### 10.2 工具版本递增规则

| 形态 | 变更 | 版本 |
|---|---|---|
| `native` | 修 bug、样式、文案 | PATCH |
| `native` | 新增功能、UI 行为变化 | MINOR |
| `native` | 破坏性行为、删除能力、权限扩大 | MAJOR |
| `native` | 仅改 `tags`/`screenshots`/`homepage` | PATCH |
| `web` | 同域名路径/参数微调 | MINOR |
| `web` | 更换目标服务/主域名、`link`↔`embed` | MAJOR |
| `web` | 展示字段 | PATCH |
| `download` | 新增平台/架构制品 | MINOR |
| `download` | 删除平台/架构、停止支持 | MAJOR |
| `download` | 同一制品更新 `artifactVersion`/URL/哈希 | PATCH |
| 任意 | 信任/精选变更（策展） | 不升工具版本 |

- 版本回退/复用 → `MF132`。
- `deprecated` 条目仍可补 PATCH 修复安全问题；不得借弃用绕过评审。
- `engines` 与平台主版本不兼容 → `MF036`；平台升级需提供迁移说明。

### 10.3 弃用与移除

- `status=deprecated` 至少保留 90 天；页面展示 `reason` 与 `replacement`。
- 恶意、侵权、钓鱼、失效且无法联系发布者 → 立即移除，不受 90 天限制。
- 移除后保留 `/tools/<id>` 410 说明页；注册表不再包含该条目。
- `id` 永不复用；重建必须用新 `id`。

---

## 11. 安全约束

### 11.1 URL 与网络

- 所有外部 URL 必须 `https://`；禁止 `http://`、`javascript:`、`data:`、`file:`、`blob:`。
- 禁止用户信息、IP 字面量、`localhost`、内网域名、短链。
- `web.url` 与 `download.*.url` 由作者提供，构建期做格式/短链/域名校验；可达性由定时任务巡检。
- `native` 的 `network.origins` 只允许精确 https 主机（可带端口），禁止通配符；运行时逐请求校验，重定向重新校验。
- 平台自身不得成为开放代理；`/api/t/<id>` 只转发到该工具声明的域名。

### 11.2 下载完整性

- 每个制品必须 `sha256` + `sizeBytes`；签名可选但影响信任等级。
- 平台不下载、不缓存、不代理二进制；只展示元数据与外部直链。
- GitHub Releases 是推荐托管：资产由授权协作者上传，URL 固定 tag，禁止 `releases/latest`；`artifactVersion` 与 tag 对齐，Release 说明中的 SHA-256 必须与清单一致。
- 二进制不提交进 git；平台不代传、不代签、不代发 Release。
- 用户确认弹窗必须展示校验和与目标域名；`community` 必须显示未验证警告。
- `verified`/`official` 的扫描记录、签名核验记录由维护者保存；具体流程见 `docs/03`。
- 收到恶意样本举报 → 立即下架；保留证据；必要时公告。

### 11.3 清单与文件系统

- 清单最大 64 KB；`assets/**` 单文件 ≤2 MB，图标 ≤512 KB；禁止符号链接。
- 路径必须位于工具目录内；禁止 `..`、绝对路径、盘符、反斜杠、URL 编码穿越。
- `catalog/` 禁止可执行代码（`.ts`/`.tsx`/`.js`/`.mjs`/`.wasm`/`.exe` 等）；只允许清单、Markdown、图片。
- `tools/` 禁止 `package.json`、锁文件、`node_modules`、构建产物。
- 禁止在清单或资产中放密钥、Token、个人数据。

### 11.4 嵌入与内容

- `embed` 仅白名单；iframe 必须 sandbox；默认不启用 `allow-same-origin`。
- 不在 iframe 上覆盖诱导层、不隐藏域名、不注入脚本、不代登录。
- 平台不渲染作者提供的 HTML；README 若展示，必须经 `sanitizeHtml` 且禁止脚本/外链自动加载。
- OG 图与详情页不得把用户输入拼进 HTML。

### 11.5 信任

- `trust`/`featured`/`embedAllowlist` 只来自策展文件；作者清单出现即 `MF004`。
- `official`/`verified` 必须有评审记录；`community` 不得展示为“已验证”。
- 信任降级必须写理由；评审记录与下架记录可审计。

---

## 12. 完整示例

以下四份清单均须通过第 6 节 Schema 与第 9 节语义校验；资产文件按路径存在。

### 12.1 `native`（client）· Hello World

```json
{
  "$schema": "https://vibetools-liard.vercel.app/schemas/tool-manifest.schema.json",
  "manifestVersion": 1,
  "id": "hello-world",
  "version": "1.0.0",
  "kind": "native",
  "name": "Hello World",
  "description": "最小客户端工具示例，用于验证清单、注册表与 ToolHost 链路。",
  "category": "developer",
  "icon": "text-cursor-input",
  "tags": ["demo", "client"],
  "preview": "./assets/preview.png",
  "screenshots": ["./assets/preview.png"],
  "author": { "name": "VibeTools Core", "github": "vibetools" },
  "license": "MIT",
  "homepage": "https://vibetools-liard.vercel.app/tools/hello-world",
  "repository": "https://github.com/vibetools/vibetools",
  "engines": "^1.0.0",
  "status": "stable",
  "runtime": "client",
  "entry": "./src/HelloTool.tsx",
  "permissions": [],
  "capabilities": ["text/plain"],
  "budget": { "clientKb": 150, "assetKb": 10240 }
}
```

### 12.2 `native`（wasm）· PDF to Word

```json
{
  "manifestVersion": 1,
  "id": "pdf-to-word",
  "version": "0.2.0",
  "kind": "native",
  "name": "PDF to Word",
  "description": "在本地把 PDF 文本层转换为 DOCX，支持扫描件提示与页面范围选择。",
  "category": "pdf",
  "icon": "file-type-2",
  "tags": ["pdf", "docx", "convert"],
  "preview": "./assets/preview.png",
  "screenshots": ["./assets/shot-1.png", "./assets/shot-2.png"],
  "author": { "name": "VibeTools Core", "github": "vibetools" },
  "license": "MIT",
  "homepage": "https://vibetools-liard.vercel.app/tools/pdf-to-word",
  "repository": "https://github.com/vibetools/vibetools",
  "engines": "^1.0.0",
  "status": "beta",
  "runtime": "wasm",
  "entry": "./src/PdfToWord.tsx",
  "worker": "./src/worker.ts",
  "permissions": ["file-read", "file-write"],
  "capabilities": ["application/pdf"],
  "budget": { "clientKb": 180, "assetKb": 15360 }
}
```

### 12.3 `web` · Excalidraw

```json
{
  "manifestVersion": 1,
  "id": "excalidraw",
  "version": "1.0.0",
  "kind": "web",
  "name": "Excalidraw",
  "description": "手绘风格白板，适合快速画架构图、流程图与草图。",
  "category": "design",
  "icon": "./assets/icon.png",
  "tags": ["whiteboard", "diagram"],
  "screenshots": ["./assets/shot-1.png"],
  "author": { "name": "Excalidraw", "url": "https://excalidraw.com" },
  "license": "MIT",
  "homepage": "https://excalidraw.com",
  "repository": "https://github.com/excalidraw/excalidraw",
  "status": "stable",
  "web": { "url": "https://excalidraw.com", "mode": "link" }
}
```

### 12.4 `download` · PDF Squeezer

```json
{
  "manifestVersion": 1,
  "id": "pdf-squeezer",
  "version": "1.0.0",
  "kind": "download",
  "name": "PDF Squeezer",
  "description": "跨平台 PDF 压缩桌面工具，支持批量处理与体积对比。",
  "category": "pdf",
  "icon": "./assets/icon.png",
  "tags": ["pdf", "compress"],
  "screenshots": ["./assets/shot-1.png"],
  "author": { "name": "PDF Squeezer Team", "url": "https://example.com" },
  "license": "Proprietary",
  "homepage": "https://example.com/pdf-squeezer",
  "status": "stable",
  "download": {
    "releaseNotesUrl": "https://example.com/pdf-squeezer/changelog",
    "platforms": [
      {
        "os": "windows",
        "arch": "x64",
        "format": "exe",
        "url": "https://downloads.example.com/pdf-squeezer/1.0.0/PDFSqueezer-1.0.0-x64.exe",
        "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
        "sizeBytes": 10485760,
        "artifactVersion": "1.0.0",
        "channel": "stable"
      },
      {
        "os": "macos",
        "arch": "arm64",
        "format": "dmg",
        "url": "https://downloads.example.com/pdf-squeezer/1.0.0/PDFSqueezer-1.0.0-arm64.dmg",
        "sha256": "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789",
        "sizeBytes": 12582912,
        "artifactVersion": "1.0.0",
        "channel": "stable",
        "signature": { "type": "apple-notarized", "signer": "PDF Squeezer Team" }
      }
    ]
  }
}
```

---

## 13. 常见错误

| 现象 | 根因 | 修复 |
|---|---|---|
| 构建报 `MF004` | 清单写了 `trust`/`featured`/`route`/`apiBase` | 删除；信任/精选/路由由平台生成 |
| `MF020`/`MF021` | 入口/资产不存在，或路径 `../` 逃出目录 | 修正路径；禁止绝对路径/反斜杠 |
| `MF050` | `native` 缺 `runtime`，或 `web` 带 `runtime` | 按 `kind` 只写对应分支字段 |
| `MF051` | `entry` 不是 `.tsx`，或组件缺 `"use client"` | 所有 `native` 的 `entry` 都是 UI 组件；`wasm`/`api` 的计算放到 `worker`/`server` |
| `MF052`/`MF053` | `wasm` 缺 `worker` / `api` 缺 `server` | 补 `.ts` 文件并默认导出对应函数 |
| `MF101` | `web.url` 是 `http://`、IP、`localhost`、含账号密码 | 换 https 正式域名；禁止短链 |
| `MF102` | `mode=embed` 但域名不在白名单 | 改回 `link`，或由维护者评审后加入 allowlist |
| `MF110`/`MF111` | 同一平台/架构/格式重复，或 `dmg` 配 Windows | 去重；格式与 OS 对齐 |
| `MF112`/`MF113` | 下载缺哈希/大小，或哈希非 64 位小写 | 发布者提供正确 SHA-256 与字节数 |
| `MF114` | GitHub 下载 URL 不是 release 资产直链（用了 `latest`/release 页面） | 改用 `/releases/download/<tag>/<file>`，并让 tag 与 `artifactVersion` 对齐 |
| `MF120`/`MF121` | 策展引用了不存在的 id | 先添加工具，再更新策展 |
| `MF130`/`MF131` | 同一 id 两处出现，或目录名≠id | 只保留一处；目录名等于 id |
| `MF132` | 版本回退/复用 | 递增版本；重建用新 id |
| 页面 404 | 注册表无该 id、`dynamicParams=false` | 重新生成注册表并提交 |
| `/go/<id>` 404 | 条目不是 `web` | 该路由只服务 `web` |
| iframe 白屏 | 目标站 `X-Frame-Options`/CSP 拒绝 | 用「在新标签打开」；不要强嵌 |
| 下载后哈希不符 | 远程文件被替换或清单过期 | 发布者更新制品与哈希；下架旧条目 |
| 信任徽标不显示 | 未写策展数据 | 维护者在 `trust.json` 中评审并授予 |
| `gen:check` 失败 | 改了清单未重新生成 | 运行 `pnpm gen` 并提交生成物 |

---

## 14. 变更记录

| 版本 | 日期 | 变更 |
|---|---|---|
| 0.1.0 | 2026-12-12 | 首版：仅 `native`，三种 runtime，注册表 `schemaVersion` 1 |
| 0.2.0 | 2026-12-12 | 破坏性扩展：`kind` 三形态；`web`/`download` 分支；`screenshots`、制品与完整性；策展数据与信任；注册表 `schemaVersion` 2；native 的 `entry` 统一为 `.tsx` UI，`worker`/`server` 承载计算；提交=GitHub 协作者 + PR，下载制品走 GitHub Releases/外链 |
| 0.2.1 | 2026-12-12 | 注册表 schema 补齐生成器实际字段：`native.worker`、`native.server`、`sourcePath`、`download.releaseNotesUrl`；与 `scripts/generate-registry.mjs` 对齐 |
| 0.2.2 | 2026-12-12 | 路由表补 `/standards`、`/sitemap.xml`、`/robots.txt`；SEO 约定补 sitemap/robots 与 JSON-LD 类型（`SoftwareApplication`/`WebApplication`） |
| 0.2.3 | 2026-12-12 | 补全 `/tools` 目录页、`/categories` 分类索引与 `/categories/[slug]` 分类页；筛选参数 q/kind/category/sort 同步 URL |
| 0.2.4 | 2026-12-12 | 目录新增标签筛选（`tag` 参数，详情页标签可点击回目录）；新增 `json-formatter`、`base64` 浏览器内工具示例 |


