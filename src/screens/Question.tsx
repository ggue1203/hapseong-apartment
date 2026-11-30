import { basicById, drugById } from '../data';
import { BasicQuestion, type BasicMode } from './BasicQuestion';
import { DrugQuestion } from './DrugQuestion';

/** 문항 키: "<ref>:<mode>" */
export const entryKey = (ref: string, mode: string) => `${ref}:${mode}`;
export const parseEntry = (key: string) => { const [ref, mode] = key.split(':'); return { ref, mode }; };

export function Question({ entry, seed, no, prompt, onDone }: { entry: string; seed: number; no?: number; prompt?: string; onDone: (ok: boolean) => void }) {
  const { ref, mode } = parseEntry(entry);
  const drug = drugById(ref);
  if (drug) return <DrugQuestion key={entry + seed} drug={drug} seed={seed} no={no} onDone={onDone} />;
  const basic = basicById(ref);
  if (basic) return <BasicQuestion key={entry + seed} basic={basic} mode={mode as BasicMode} prompt={prompt} seed={seed} no={no} onDone={onDone} />;
  return <p className="muted">문항을 찾을 수 없습니다: {entry}</p>;
}

export function entryLabel(entry: string): string {
  const { ref } = parseEntry(entry);
  const d = drugById(ref);
  if (d) return `${d.name} (${d.nameKo})`;
  const b = basicById(ref);
  return b ? b.answer : ref;
}
