export type Unit = 'empty' | 'lit' | 'moved' | 'unpaid';
export type ItemRecord = { streak: number; last: boolean; seen: number; wrong: number };
export type Progress = { items: Record<string, ItemRecord>; days: string[] };

const KEY = 'hapseong.progress.v1';

export const emptyProgress = (): Progress => ({ items: {}, days: [] });

export function record(p: Progress, ref: string, ok: boolean, today: string): Progress {
  const prev = p.items[ref] ?? { streak: 0, last: false, seen: 0, wrong: 0 };
  const next: ItemRecord = {
    streak: ok ? prev.streak + 1 : 0,
    last: ok,
    seen: prev.seen + 1,
    wrong: prev.wrong + (ok ? 0 : 1),
  };
  const days = p.days.includes(today) ? p.days : [...p.days, today].sort();
  return { items: { ...p.items, [ref]: next }, days };
}

export function unitState(r?: ItemRecord): Unit {
  if (!r || r.seen === 0) return 'empty';
  if (!r.last) return 'unpaid';
  return r.streak >= 2 ? 'moved' : 'lit';
}

function shiftDay(day: string, delta: number): string {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** 오늘(또는 어제)부터 거꾸로 이어진 공부 일수 */
export function dayStreak(days: string[], today: string): number {
  const set = new Set(days);
  let d = set.has(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (set.has(d)) { n++; d = shiftDay(d, -1); }
  return n;
}

export function todayStr(now = new Date()): string {
  const y = now.getFullYear(), m = String(now.getMonth() + 1).padStart(2, '0'), d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function exportJson(p: Progress): string {
  return JSON.stringify({ app: 'hapseong-apartment', version: 1, ...p });
}

export function importJson(s: string): Progress {
  const o = JSON.parse(s);
  if (!o || typeof o !== 'object' || typeof o.items !== 'object' || !Array.isArray(o.days)) throw new Error('기록 파일 형식이 아닙니다');
  return { items: o.items, days: o.days };
}

export function load(): Progress {
  try {
    const s = localStorage.getItem(KEY);
    return s ? importJson(s) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function save(p: Progress): void {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* 저장 못 해도 앱은 계속 */ }
}
