import { drugById } from '../data';
import { DrugQuestion } from './DrugQuestion';

/** 문항 키: "<ref>:<mode>" */
export const entryKey = (ref: string, mode: string) => `${ref}:${mode}`;
export const parseEntry = (key: string) => { const [ref, mode] = key.split(':'); return { ref, mode }; };

export function Question({ entry, seed, no, onDone }: { entry: string; seed: number; no?: number; onDone: (ok: boolean) => void }) {
  const { ref } = parseEntry(entry);
  const drug = drugById(ref);
  if (drug) return <DrugQuestion key={entry + seed} drug={drug} seed={seed} no={no} onDone={onDone} />;
  return <p className="muted">문항을 찾을 수 없습니다: {entry}</p>;
}

export function entryLabel(entry: string): string {
  const { ref } = parseEntry(entry);
  const d = drugById(ref);
  return d ? `${d.name} (${d.nameKo})` : ref;
}
