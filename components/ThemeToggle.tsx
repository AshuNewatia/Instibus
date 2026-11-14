'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';

const storageKey = 'instibus-theme';
const changeEvent = 'instibus-theme-change';
let memoryChoice: string | null = null;

function readChoice() {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === 'dark' || saved === 'light' ? saved : memoryChoice;
  } catch { return memoryChoice; }
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  function syncSystem() {
    const choice = readChoice();
    document.documentElement.classList.toggle('dark', choice ? choice === 'dark' : media.matches);
    onChange();
  }
  function syncStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) {
      memoryChoice = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : null;
      syncSystem();
    }
  }
  window.addEventListener(changeEvent, onChange);
  window.addEventListener('storage', syncStorage);
  media.addEventListener('change', syncSystem);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener('storage', syncStorage);
    media.removeEventListener('change', syncSystem);
  };
}

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.classList.contains('dark'), () => false);
  function toggle() {
    const nextDark = !document.documentElement.classList.contains('dark');
    memoryChoice = nextDark ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', nextDark);
    try { localStorage.setItem(storageKey, memoryChoice); } catch { /* Theme still works when storage is unavailable. */ }
    window.dispatchEvent(new Event(changeEvent));
  }
  return <button type="button" className="theme-toggle" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
    {dark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
  </button>;
}
