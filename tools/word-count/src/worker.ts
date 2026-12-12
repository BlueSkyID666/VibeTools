import type { WorkerResult, WorkerTask } from '@/lib/tool-runtime';

function decode(input: ArrayBuffer | string): string {
  return typeof input === 'string' ? input : new TextDecoder().decode(input);
}

/**
 * wasm 运行时的任务函数：默认导出，接收 WorkerTask，返回 WorkerResult。
 * 这里用纯 JS 计算演示契约；真实工具可在此实例化 .wasm 模块。
 */
export default async function countText(task: WorkerTask): Promise<WorkerResult> {
  if (task.signal.aborted) {
    throw Object.assign(new Error('任务已取消'), { code: 'WORKER_ABORTED' });
  }

  const text = decode(task.input);
  const characters = [...text].length;
  const cjk = (text.match(/[\u3400-\u9fff\uf900-\ufaff]/g) ?? []).length;
  const words = (text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? []).length;
  const uniqueWords = new Set(
    text.toLowerCase().match(/[a-z0-9]+(?:['’-][a-z0-9]+)*/g) ?? [],
  ).size;
  const lines = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;
  const readingMinutes = Math.max(
    characters > 0 ? 1 : 0,
    Math.ceil(cjk / 300 + words / 200),
  );

  if (task.signal.aborted) {
    throw Object.assign(new Error('任务已取消'), { code: 'WORKER_ABORTED' });
  }

  return {
    output: JSON.stringify({ characters, cjk, words, uniqueWords, lines, readingMinutes }),
    meta: { characters, words },
  };
}
