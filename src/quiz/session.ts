export type Session = {
  queue: string[];
  done: { ref: string; ok: boolean }[];
  combo: number;
  best: number;
  total: number;
};

export const startSession = (refs: string[]): Session => ({ queue: refs.slice(), done: [], combo: 0, best: 0, total: refs.length });

export const current = (s: Session): string | undefined => s.queue[0];

const MAX_RETRY = 2;

/** 지금 문항에 답한다. 틀리면 3~5칸 뒤에 다시 넣는다(같은 문항은 최대 2번). */
export function answer(s: Session, ok: boolean, rnd: () => number): Session {
  const [ref, ...rest] = s.queue;
  if (ref === undefined) return s;
  const done = [...s.done, { ref, ok }];
  const combo = ok ? s.combo + 1 : 0;
  const queue = rest.slice();
  const retries = done.filter(d => d.ref === ref).length - 1;
  if (!ok && retries < MAX_RETRY) {
    const gap = 3 + Math.floor(rnd() * 3);
    queue.splice(Math.min(gap, queue.length), 0, ref);
  }
  return { ...s, queue, done, combo, best: Math.max(s.best, combo) };
}

/** 한 판 결과: 문항별 첫 시도 기준 */
export function summary(s: Session) {
  const first = new Map<string, boolean>();
  for (const d of s.done) if (!first.has(d.ref)) first.set(d.ref, d.ok);
  const wrong = [...first].filter(([, ok]) => !ok).map(([r]) => r);
  return { total: first.size, correct: first.size - wrong.length, wrong, best: s.best };
}
