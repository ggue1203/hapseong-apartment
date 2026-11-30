import { useEffect, useState } from 'react';

export type Tab = 'apartment' | 'practice' | 'exam' | 'browse' | 'settings';
export const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'apartment', label: '아파트', icon: '🏢' },
  { id: 'practice', label: '풀기', icon: '✏️' },
  { id: 'exam', label: '모의고사', icon: '📝' },
  { id: 'browse', label: '찾아보기', icon: '🔎' },
  { id: 'settings', label: '설정', icon: '⚙️' },
];

export type Route = { tab: Tab; params: URLSearchParams };

function parse(): Route {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, q] = h.split('?');
  const tab = (TABS.some(t => t.id === path) ? path : 'apartment') as Tab;
  return { tab, params: new URLSearchParams(q ?? '') };
}

export function go(tab: Tab, params?: Record<string, string>) {
  const q = params ? '?' + new URLSearchParams(params).toString() : '';
  location.hash = `#/${tab}${q}`;
}

export function useRoute(): Route {
  const [r, set] = useState(parse);
  useEffect(() => {
    const f = () => set(parse());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return r;
}
