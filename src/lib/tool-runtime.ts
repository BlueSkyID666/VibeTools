import type { RegistryTool } from './registry';

/**
 * 工具入口收到的平台注入 props（docs/02 §8.2.2）。
 * 当前只暴露清单快照；HandoffPayload 在 docs/04 冻结后扩展。
 */
export interface ToolProps {
  tool: RegistryTool;
}

/** wasm 运行时：平台托管的 Worker 任务输入（docs/02 §8.2.3）。 */
export interface WorkerTask {
  input: ArrayBuffer | string;
  options?: Record<string, unknown>;
  signal: AbortSignal;
}

/** wasm 运行时：Worker 任务输出，必须是结构化克隆可序列化的数据。 */
export interface WorkerResult {
  output: ArrayBuffer | string;
  meta?: Record<string, string | number | boolean>;
}

/** api 运行时：server handler 可用的宿主能力（docs/02 §8.2.4）。 */
export interface ToolContext {
  toolId: string;
  env: Readonly<Record<string, string>>;
  fetch: (input: string | URL, init?: RequestInit) => Promise<Response>;
  signal: AbortSignal;
}

export type ToolHandler = (req: Request, ctx: ToolContext) => Promise<Response>;
