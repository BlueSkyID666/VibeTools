/**
 * 平台托管的 Worker 入口（docs/02 §8.2.3）。
 *
 * 主线程只与这里通信；工具的实际任务函数通过生成的
 * `tool-worker-loaders` 懒加载，工具不得自行 new Worker。
 */
import { toolWorkerLoaders } from '@/generated/tool-worker-loaders';
import type { WorkerResult, WorkerTask } from '@/lib/tool-runtime';

type RunMessage = {
  type: 'run';
  requestId: number;
  toolId: string;
  input: ArrayBuffer | string;
  options?: Record<string, unknown>;
};

type AbortMessage = { type: 'abort'; requestId: number };
type RequestMessage = RunMessage | AbortMessage;

type ResponseMessage =
  | { type: 'result'; requestId: number; output: ArrayBuffer | string; meta?: WorkerResult['meta'] }
  | { type: 'error'; requestId: number; code: string; message: string };

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<RequestMessage>) => void) | null;
  postMessage: (message: ResponseMessage) => void;
};

const controllers = new Map<number, AbortController>();

function errorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code) return code;
  }
  return 'WORKER_TASK_FAILED';
}

async function runTask(message: RunMessage): Promise<void> {
  const { requestId, toolId } = message;
  const controller = new AbortController();
  controllers.set(requestId, controller);

  try {
    const load = toolWorkerLoaders[toolId];
    if (!load) {
      throw Object.assign(new Error(`未注册的 wasm 工具：${toolId}`), { code: 'TOOL_LOAD_FAILED' });
    }
    const module = await load();
    if (typeof module.default !== 'function') {
      throw Object.assign(new Error(`工具 ${toolId} 的 worker 缺少默认导出`), {
        code: 'TOOL_LOAD_FAILED',
      });
    }

    const task: WorkerTask = {
      input: message.input,
      options: message.options,
      signal: controller.signal,
    };
    const result = await module.default(task);
    if (controller.signal.aborted) return;

    scope.postMessage({ type: 'result', requestId, output: result.output, meta: result.meta });
  } catch (error) {
    const messageText = error instanceof Error ? error.message : String(error);
    scope.postMessage({
      type: 'error',
      requestId,
      code: errorCode(error),
      message: messageText,
    });
  } finally {
    controllers.delete(requestId);
  }
}

scope.onmessage = (event) => {
  const message = event.data;
  if (message.type === 'abort') {
    controllers.get(message.requestId)?.abort();
    return;
  }
  if (message.type === 'run') void runTask(message);
};
