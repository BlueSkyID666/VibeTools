'use client';

/**
 * wasm 运行时的主线程客户端（docs/02 §8.2.3）。
 *
 * 创建 Worker、限制超时、转发取消信号，并在结束时终止 Worker。
 * 工具 UI 通过 `runWorkerTask(toolId, input, options?)` 调用。
 */
import type { WorkerResult } from './tool-runtime';

export type WorkerErrorCode =
  | 'WORKER_TIMEOUT'
  | 'WORKER_ABORTED'
  | 'WORKER_TASK_FAILED'
  | 'WORKER_UNAVAILABLE'
  | 'TOOL_LOAD_FAILED';

export class WorkerRunError extends Error {
  readonly code: WorkerErrorCode;

  constructor(code: WorkerErrorCode, message: string) {
    super(message);
    this.name = 'WorkerRunError';
    this.code = code;
  }
}

export interface RunWorkerOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_TIMEOUT_MS = 120_000;

export function runWorkerTask(
  toolId: string,
  input: ArrayBuffer | string,
  options?: Record<string, unknown>,
  runOptions: RunWorkerOptions = {},
): Promise<WorkerResult> {
  if (typeof window === 'undefined') {
    return Promise.reject(
      new WorkerRunError('WORKER_UNAVAILABLE', 'Worker 只能在浏览器中运行'),
    );
  }

  const timeoutMs = Math.min(
    Math.max(runOptions.timeoutMs ?? DEFAULT_TIMEOUT_MS, 1_000),
    MAX_TIMEOUT_MS,
  );

  return new Promise<WorkerResult>((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('../workers/tool-worker.ts', import.meta.url), {
        type: 'module',
        name: `vibetools-${toolId}`,
      });
    } catch (error) {
      reject(
        new WorkerRunError(
          'WORKER_UNAVAILABLE',
          error instanceof Error ? error.message : '无法创建 Worker',
        ),
      );
      return;
    }

    let settled = false;
    const finish = (settle: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      runOptions.signal?.removeEventListener('abort', onAbort);
      worker.terminate();
      settle();
    };

    const timer = setTimeout(() => {
      finish(() =>
        reject(new WorkerRunError('WORKER_TIMEOUT', `${toolId} 超过 ${timeoutMs}ms 未返回`)),
      );
    }, timeoutMs);

    const onAbort = () => {
      finish(() => reject(new WorkerRunError('WORKER_ABORTED', `${toolId} 已取消`)));
    };
    runOptions.signal?.addEventListener('abort', onAbort, { once: true });
    if (runOptions.signal?.aborted) {
      onAbort();
      return;
    }

    worker.onmessage = (event: MessageEvent) => {
      const message = event.data as {
        type: 'result' | 'error';
        output?: ArrayBuffer | string;
        meta?: WorkerResult['meta'];
        code?: WorkerErrorCode;
        message?: string;
      };

      if (message.type === 'result' && message.output !== undefined) {
        const output = message.output;
        finish(() => resolve({ output, meta: message.meta }));
        return;
      }
      if (message.type === 'error') {
        finish(() =>
          reject(
            new WorkerRunError(
              message.code ?? 'WORKER_TASK_FAILED',
              message.message ?? 'Worker 任务失败',
            ),
          ),
        );
      }
    };

    worker.onerror = (event) => {
      finish(() =>
        reject(new WorkerRunError('TOOL_LOAD_FAILED', event.message || 'Worker 加载失败')),
      );
    };

    worker.postMessage({ type: 'run', requestId: 1, toolId, input, options });
  });
}
