import { shuffle } from '../lib/rng';

const key = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export type ChoicePoolItem = { text: string; near: boolean };
export type Choices = { options: string[]; answerIndex: number };

/**
 * 정답 1개 + 오답 n-1개. 오답은 pool에서 뽑되 가까운(near) 보기를 1개 이상 넣는다.
 * 정답과 같은 글(공백·대소문자 무시)이나 서로 같은 보기는 빼고 뽑는다.
 */
export function makeChoices(opts: { correct: string; pool: ChoicePoolItem[]; rnd: () => number; n?: number }): Choices {
  const n = opts.n ?? 4;
  const seen = new Set([key(opts.correct)]);
  const uniq: ChoicePoolItem[] = [];
  for (const p of shuffle(opts.pool, opts.rnd)) {
    const k = key(p.text);
    if (k && !seen.has(k)) { seen.add(k); uniq.push(p); }
  }
  const near = uniq.filter(p => p.near);
  const far = uniq.filter(p => !p.near);
  const picked = [...near.slice(0, 1), ...shuffle([...near.slice(1), ...far], opts.rnd)]
    .slice(0, n - 1)
    .map(p => p.text);
  const options = shuffle([opts.correct, ...picked], opts.rnd);
  return { options, answerIndex: options.indexOf(opts.correct) };
}
