'use client';
import { useEffect, useState } from 'react';

export function useResource(url, revision = 0) {
  const [result, setResult] = useState(null);
  const key = url + ':' + revision;
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load data.');
        if (active) setResult({ key, data });
      } catch (error) {
        if (active) setResult({ key, error: error.message });
      }
    }
    load();
    return () => { active = false; controller.abort(); };
  }, [key, url]);
  return result?.key === key ? result : { loading: true };
}
