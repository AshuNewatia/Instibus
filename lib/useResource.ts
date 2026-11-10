'use client';
import { useEffect, useState } from 'react';

interface ResourceResult<T> {
  data?: T;
  error?: string;
  loading?: boolean;
}

export function useResource<T>(url: string, revision = 0): ResourceResult<T> {
  const [result, setResult] = useState<(ResourceResult<T> & { key: string }) | null>(null);
  const key = url + ':' + revision;
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        const data: T & { error?: string } = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load data.');
        if (active) setResult({ key, data });
      } catch (error) {
        if (active) setResult({ key, error: error instanceof Error ? error.message : 'Could not load data.' });
      }
    }
    load();
    return () => { active = false; controller.abort(); };
  }, [key, url]);
  return result?.key === key ? result : { loading: true };
}
