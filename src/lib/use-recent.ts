'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'vibetools:recent';
const CHANGE_EVENT = 'vibetools:recent-change';
const MAX_ITEMS = 8;

function readRecent(): string[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function recordRecent(toolId: string): void {
  if (typeof window === 'undefined') return;

  const next = [toolId, ...readRecent().filter((id) => id !== toolId)].slice(0, MAX_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // 隐私模式或存储被禁用时静默跳过
  }
}

export function useRecent(): { ids: string[]; ready: boolean } {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setIds(readRecent());
    sync();
    setReady(true);
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { ids, ready };
}
