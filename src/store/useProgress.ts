import { useSyncExternalStore } from 'react';
import { load, save, record, todayStr, type Progress } from './progress';

let state: Progress = load();
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

export const progressStore = {
  get: () => state,
  set(p: Progress) { state = p; save(p); emit(); },
  record(ref: string, ok: boolean) { this.set(record(state, ref, ok, todayStr())); },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};

export function useProgress(): Progress {
  return useSyncExternalStore(progressStore.subscribe, progressStore.get, progressStore.get);
}
