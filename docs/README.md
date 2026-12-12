# 📚 VibeTools 文档

> 面向使用者、工具作者与平台维护者的文档索引。

VibeTools 的文档按「先理解契约，再动手实现」组织。**清单（manifest）是唯一事实源**，注册表、路由与加载映射都由它生成；架构文档解释为什么这样设计，清单规范给出可执行的字段与校验规则。

## 🧭 阅读路径

| 你是 | 先读 | 再读 |
| --- | --- | --- |
| 🧑‍💻 第一次使用 | 根目录 [README](../README.md) 的快速开始 | [架构](01-Architecture.md) §1–§4 |
| 🧩 想提交工具 | [清单规范](02-Manifest-Spec.md) §1–§9 | [贡献指南](../CONTRIBUTING.md) |
| 🏗️ 参与平台实现 | [架构](01-Architecture.md) §6–§9、§12 | [清单规范](02-Manifest-Spec.md) §6–§8 |
| 🛡️ 做评审 / 策展 | [架构](01-Architecture.md) §10–§11 | [清单规范](02-Manifest-Spec.md) §7、§10 |

## 📖 文档列表

### 架构与规范

| 文档 | 内容 |
| --- | --- |
| 🏛️ [01 · 架构](01-Architecture.md) | 多形态目录、四平面、分层规则、构建管线、信任模型、安全、ADR 与路线图 |
| 📋 [02 · 清单与注册表规范](02-Manifest-Spec.md) | 字段语义、JSON Schema、注册表生成规则、语义错误码、三形态完整示例 |

### 参与与治理

| 文档 | 内容 |
| --- | --- |
| 🤝 [贡献指南](../CONTRIBUTING.md) | 环境、提交工具、生成物、评审与安全约定 |
| ⚖️ [Apache-2.0 许可证](../LICENSE) | 代码与内容的许可条款 |

## 🖼️ 界面

| 工具目录 | 外链确认 |
| --- | --- |
| ![工具目录](assets/screenshots/home.png) | ![外链确认](assets/screenshots/go-confirm.png) |

更多截图见根目录 [README](../README.md#-界面预览)。

## 📝 文档约定

- **规范性语言**：MUST / SHOULD / MAY 按 RFC 2119 解释；中文里的「必须 / 应该 / 可以」同义。
- **版本**：文档版本与仓库 `package.json` 的 `version` 独立演进；破坏性契约变更必须在 `docs/02` 变更记录中注明。
- **生成物**：`src/generated/registry.json` 与 `src/generated/tool-loaders.tsx` 是生成物，**不要手改**；改 `tools/` 或 `catalog/curation/` 后运行 `pnpm gen`。
- **示例**：文档中的 manifest 示例必须能通过 `docs/02` 的 JSON Schema 与语义规则；修改示例时请同步 `pnpm verify`。
- **截图**：界面截图放在 `docs/assets/screenshots/`，提交前压缩到合理体积，避免提交个人数据。

## 🔗 相关链接

- 仓库：<https://github.com/xiamou7777777/VibeTools>
- 问题与建议：<https://github.com/xiamou7777777/VibeTools/issues>
- 清单 Schema 速查：见 [02 · 清单规范](02-Manifest-Spec.md) §6
